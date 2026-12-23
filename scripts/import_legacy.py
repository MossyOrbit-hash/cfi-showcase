#!/usr/bin/env python3
"""Import reviewed logos and photographs from the legacy CFI website.

Run from the repository root:

    python3 scripts/import_legacy.py

The legacy site is a single-page app. This script fetches its home page with
requests, reads the bundle URL with BeautifulSoup, then downloads the reviewed
asset filenames listed below and optimises them into public/uploads/. The
curated names in the maps intentionally map to the legacy site's current
snapshot; review the output before committing.
"""

from __future__ import annotations

import base64
import io
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup
from PIL import Image

LEGACY = "https://cfi.iitm.ac.in/"
UA = {"User-Agent": "Mozilla/5.0 (CFI website asset migration)"}
ROOT = Path(__file__).resolve().parents[1]
LOGO_DIR = ROOT / "public" / "uploads" / "logos"
PHOTO_DIR = ROOT / "public" / "uploads" / "legacy"

LOGOS = {
    "3DPrintingLogo-7bdea91c.png": "3dp",
    "AeroWhiteLogo-4e166b56.png": "aero",
    "ElectronicsLogo-18a8ae32.png": "electronics",
    "HorizonWhiteLogo-1504cc32.png": "horizon",
    "iBOTWhiteLogo-767a0425.png": "ibot",
    "ProductDesignLogo-f4800357.png": "pdc",
    "ProgrammingLogo-51c95b52.png": "programming",
    "SahaayWhiteLogo-b5989e9b.png": "sahaay",
    "EnvisageLogo-02b39f0d.png": "envisage",
    "AiLogo-965528ca.png": "ai",
    "BiotechLogo-7491e94d.png": "biotech",
    "MathLogo-76476912.png": "math",
    "Cybersecurity-5f171d98.jpg": "cysec",
    "Abhiyaan-90806928.png": "abhiyaan",
    "Anveshak-caa3b23c.png": "anveshak",
    "Agnirath-456b8655.png": "agnirath",
    "Abhyuday-972d1002.png": "abhyuday",
    "Avishkar-37399435.png": "avishkar",
    "Raftar-b05e5903.png": "raftaar",
    "IGem-44575bd3.png": "igem",
}

# Startup logos and other embedded data:image assets are extracted from the
# bundle by variable name.
EMBEDDED_LOGOS = {
    "FX": "startup-ather",
    "zX": "startup-detect",
    "HX": "startup-tvasta",
}

DOWNLOADED_LOGOS = {
    "Hyperverge-914cdccf.png": "startup-hyperverge",
    "Aibono-6e1d23b4.png": "startup-aibono",
    "PiBeam-7466177c.png": "startup-pibeam",
    "LemaLabs-1241a34f.png": "startup-lemalabs",
    "GalaxeyeSpace-1b0c9311.png": "startup-galaxeye",
    "PlanysTech-19f3e520.png": "startup-planys",
}

PHOTOS = {
    # Building and floor scenes
    "CFIPhoto-ecc8b7c6.png": "cfi-building",
    "Gallery5-18aef043.jpeg": "clubs-workspace",
    "AeroGallery4-4531fc22.jpg": "terrace-workspace",
    # Team Abhiyaan
    "Landing-5f89d324.jpg": "team-abhiyaan-group",
    "Gallery1-8cc5cf3e.jpg": "team-abhiyaan-1",
    "Gallery4-fa0a6945.png": "team-abhiyaan-2",
    "Gallery6-34fc0d13.jpg": "team-abhiyaan-3",
    "Gallery7-6e937678.jpg": "team-abhiyaan-4",
    # Team Anveshak
    "Gallery1-fc064b70.jpg": "team-anveshak-1",
    "Gallery2-5b8f56d1.jpg": "team-anveshak-2",
    "Gallery3-09772e92.jpg": "team-anveshak-3",
    "Gallery4-4b748ab1.jpg": "team-anveshak-4",
    "Gallery5-aa448625.jpg": "team-anveshak-5",
    "Gallery6-d5a461b8.jpg": "team-anveshak-6",
    # Team Abhyuday
    "Landing-1e0f364b.png": "team-abhyuday-group",
    "Gallery1-fd85e31e.png": "team-abhyuday-1",
    "Project1-1a2e236f.jpg": "team-abhyuday-project",
    "Achievement1-98323a2a.jpg": "team-abhyuday-achievement",
    # Team Avishkar
    "Landing-1e8e4c62.jpg": "team-avishkar-pod",
    "Project1-0a222095.jpg": "team-avishkar-pod5",
    "Project2-9975c0c3.jpg": "team-avishkar-track",
    "Achievements1b-d6571949.jpg": "team-avishkar-ehw",
    "Achievements2b-45eb6464.jpg": "team-avishkar-award",
    # Team Raftaar
    "Gallery3-0c5a540b.jpg": "team-raftaar-group",
    "Gallery1-8be14dae.jpg": "team-raftaar-1",
    "Gallery2-819bfa08.jpg": "team-raftaar-2",
    "Gallery5-c6c87f92.jpg": "team-raftaar-3",
    "Gallery6-50aeba54.jpg": "team-raftaar-4",
    "Landing-0f9a27ac.jpg": "team-raftaar-car",
    # Team Agnirath
    "Gallery1-67039213.jpg": "team-agnirath-group",
    "Gallery2-a2f4930e.jpeg": "team-agnirath-panel",
    "Project1-388089ac.jpeg": "team-agnirath-car",
    "Landing-4ef1063c.png": "team-agnirath-poster",
    # Team iGEM
    "Gallery1-aef1e69c.jpg": "team-igem-lab",
    "Gallery2-c6b1ed7a.jpg": "team-igem-lab2",
    "Project1_b-416ce9ca.png": "team-igem-rbs",
    "Project2-2c4a0b3c.png": "team-igem-previous",
    "Project3_a-757a9be6.png": "team-igem-language",
    # Electronics Club
    "Gallery3-5470e8ca.jpg": "club-electronics-pcb1",
    "Gallery4-9786943d.jpeg": "club-electronics-pcb2",
    "Gallery2-255039b1.jpg": "club-electronics-session",
    "Gallery6-34d5ea1f.jpeg": "club-electronics-board",
    # Aero Club
    "AeroGallery3-170cde69.jpeg": "club-aero-field",
    "AeroGallery5-b730aeb7.jpg": "club-aero-stage",
    "AeroGallery2-e61c4419.jpeg": "club-aero-build",
    "AeroGallery1-b49e0b9f.png": "club-aero-drone",
    "AeroAchievement1-68088d45.jpeg": "club-aero-gaia",
    # Horizon
    "Achievements2-2b0bbbd8.jpg": "club-horizon-astroweek",
    "Achievements3-090876b5.jpg": "club-horizon-antenna",
    "Achievements1-dbacbb37.png": "club-horizon-spaceport",
    "Achievements4-fd12258d.png": "club-horizon-interiit",
    "Achievements5-7b633bee.jpg": "club-horizon-quasars",
    # Sahaay
    "Achievements2-ca7dca2a.png": "club-sahaay-waste",
    "Achievements3-370b1780.png": "club-sahaay-sanitation",
    "Achievements1-e9551426.jpeg": "club-sahaay-chair",
    # Envisage
    "Achievements1a-d02dc559.jpg": "club-envisage-waterfall",
    "Achievements1b-bcd43f08.jpg": "club-envisage-instruments",
    "Achievements1c-c799c381.jpg": "club-envisage-mirror",
    # AI Club
    "Gallery1-15ca4d7f.png": "club-ai-session",
    "Gallery2-a5e1f951.png": "club-ai-session2",
    "Achievements1-f85d0f7b.png": "club-ai-interiit",
    "Achievements2-ed1871b7.png": "club-ai-convolve",
    # Mathematics Club
    "Gallery3-95632de9.png": "club-math-mathletics",
    "Gallery1-4bc42592.png": "club-math-orientation",
    "Gallery2-931f4f84.png": "club-math-contest",
    "Achievement1-a713f3ea.png": "club-math-strategy",
    # iBot Club
    "Gallery1-92d92755.jpeg": "club-ibot-group",
    "Gallery2-5e02139b.jpeg": "club-ibot-meet",
    "Gallery3-d6505789.jpeg": "club-ibot-group2",
    "Gallery5-d409e5a0.jpeg": "club-ibot-group3",
    "Gallery6-cd3b1699.jpeg": "club-ibot-group4",
}


def fetch_text(url: str) -> str:
    response = requests.get(url, headers=UA, timeout=45)
    response.raise_for_status()
    return response.text


def discover_assets() -> tuple[dict[str, str], str]:
    html = fetch_text(LEGACY)
    soup = BeautifulSoup(html, "html.parser")
    script = next(
        element
        for element in soup.find_all("script", src=True)
        if "/assets/index-" in element["src"]
    )
    bundle_url = urljoin(LEGACY, script["src"])
    bundle = fetch_text(bundle_url)
    assets = {
        Path(match).name: urljoin(LEGACY, match)
        for match in re.findall(r"""["'](/assets/[^"']+)["']""", bundle)
    }
    return assets, bundle


def fetch_bytes(url: str) -> bytes:
    response = requests.get(url, headers=UA, timeout=45)
    response.raise_for_status()
    return response.content


def embedded_bytes(bundle: str, variable: str) -> bytes:
    pattern = r"""(?<![\w$])""" + re.escape(variable) + r"""\s*=\s*["'](data:image/[^"']+)["']"""
    match = re.search(pattern, bundle)
    if not match:
        raise RuntimeError(f"Could not find embedded image for {variable}")
    payload = match.group(1).split(",", 1)[1]
    return base64.b64decode(payload)


def save_logo(data: bytes, name: str) -> None:
    image = Image.open(io.BytesIO(data))
    if image.mode not in ("RGBA", "LA"):
        image = image.convert("RGBA")
    image.thumbnail((480, 480), Image.Resampling.LANCZOS)
    target = LOGO_DIR / f"{name}.png"
    image.save(target, "PNG", optimize=True)
    print(f"logo {target.relative_to(ROOT)} ({image.width}x{image.height})", flush=True)


def save_photo(data: bytes, name: str) -> None:
    image = Image.open(io.BytesIO(data))
    if image.mode == "P":
        image = image.convert("RGBA")
    if image.mode == "RGBA":
        background = Image.new("RGB", image.size, (22, 21, 16))
        background.paste(image, mask=image.getchannel("A"))
        image = background
    else:
        image = image.convert("RGB")
    image.thumbnail((1800, 1800), Image.Resampling.LANCZOS)
    target = PHOTO_DIR / f"{name}.webp"
    image.save(target, "WEBP", quality=80, method=6)
    print(f"photo {target.relative_to(ROOT)} ({image.width}x{image.height})", flush=True)


def main() -> None:
    LOGO_DIR.mkdir(parents=True, exist_ok=True)
    PHOTO_DIR.mkdir(parents=True, exist_ok=True)
    assets, bundle = discover_assets()

    for variable, output in EMBEDDED_LOGOS.items():
        target = LOGO_DIR / f"{output}.png"
        if not target.exists():
            save_logo(embedded_bytes(bundle, variable), output)

    logo_jobs = [
        (filename, output)
        for filename, output in {**LOGOS, **DOWNLOADED_LOGOS}.items()
        if not (LOGO_DIR / f"{output}.png").exists()
        or (LOGO_DIR / f"{output}.png").stat().st_size == 0
    ]
    photo_jobs = [
        (filename, output)
        for filename, output in PHOTOS.items()
        if not (PHOTO_DIR / f"{output}.webp").exists()
        or (PHOTO_DIR / f"{output}.webp").stat().st_size == 0
    ]

    with ThreadPoolExecutor(max_workers=8) as pool:
        logo_downloads = [(pool.submit(fetch_bytes, assets[filename]), output) for filename, output in logo_jobs]
        photo_downloads = [(pool.submit(fetch_bytes, assets[filename]), output) for filename, output in photo_jobs]
        for future, output in logo_downloads:
            save_logo(future.result(), output)
        for future, output in photo_downloads:
            save_photo(future.result(), output)

    print(
        f"Imported {len(LOGOS) + len(DOWNLOADED_LOGOS) + len(EMBEDDED_LOGOS)} logos "
        f"and {len(PHOTOS)} photos.",
        flush=True,
    )


if __name__ == "__main__":
    main()
