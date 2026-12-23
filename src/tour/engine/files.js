// The tour's files: where they are, fetching them a few at a time, and turning pictures into textures.
import { LinearFilter, LinearMipmapLinearFilter, NearestFilter, NearestMipmapLinearFilter, NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture } from "three";
import index from "../../assets/tour/tour.json";
import places from "../../assets/tour/places.json";

export { index, places };

const urls = Object.fromEntries(
  Object.entries(import.meta.glob(["../../assets/tour/*.webp", "../../assets/tour/*.bin"], { eager: true, query: "?url&no-inline", import: "default" }))
    .map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1), url]),
);

const AT_ONCE = 10;
const queue = [];
let running = 0;

function next() {
  while (running < AT_ONCE && queue.length) {
    const { name, signal, onBytes, resolve, reject } = queue.shift();
    running++;
    get(name, signal, onBytes).then(resolve, reject).finally(() => { running--; next(); });
  }
}

async function get(name, signal, onBytes, again = true) {
  try {
    const answer = await fetch(urls[name], { signal });
    // the page looks for "404"; some servers answer with the start page instead when a file is gone
    if (!answer.ok || answer.headers.get("content-type")?.startsWith("text/html")) throw new Error(`${name}: ${answer.ok ? 404 : answer.status}`);
    if (!answer.body) return await answer.blob();
    // read piece by piece, so that the loading bar moves on slow lines as well
    const reader = answer.body.getReader(), pieces = [];
    for (let sum = 0; ;) {
      const { done, value } = await reader.read();
      if (done) return new Blob(pieces, { type: name.endsWith(".webp") ? "image/webp" : "" });
      pieces.push(value);
      onBytes?.(sum += value.length);
    }
  } catch (error) {
    if (!again || signal?.aborted) throw error;
    await new Promise((done) => setTimeout(done, 600));
    return get(name, signal, onBytes, false);
  }
}

/** onBytes(bytes so far) is called while the file arrives. */
export function fetchFile(name, signal, onBytes) {
  if (!urls[name]) return Promise.reject(new Error(`The tour has no file ${name}`));
  return new Promise((resolve, reject) => { queue.push({ name, signal, onBytes, resolve, reject }); next(); });
}

/** The site's rules allow data: addresses for pictures, not blob: ones. */
const asAddress = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

/** Decodes a picture away from the main thread. largest: wider pictures are made smaller, to save memory on phones. */
export async function decodePicture(blob, name, { flip = false, largest = Infinity } = {}) {
  if (typeof createImageBitmap === "function") {
    const smaller = (index.wide[name] ?? 0) > largest ? { resizeWidth: largest, resizeQuality: "high" } : {};
    try {
      return await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none", imageOrientation: flip ? "flipY" : "none", ...smaller });
    } catch { /* older Safari knows no options */ }
  }
  const image = new Image();
  image.src = urls[name] ?? await asAddress(blob);
  await image.decode();
  return image;
}

/** kind: srgb (colour), data (normal, roughness), cells (one value per texel, no blending) or plain (no smaller copies). */
export function makeTexture(picture, { kind = "srgb", size = null, flip = false, anisotropy = 4, name = "" } = {}) {
  const t = new Texture(picture);
  t.name = name;
  t.flipY = flip && !(typeof ImageBitmap === "function" && picture instanceof ImageBitmap);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = kind === "srgb" ? SRGBColorSpace : NoColorSpace;
  t.magFilter = kind === "cells" ? NearestFilter : LinearFilter;
  t.minFilter = { cells: NearestMipmapLinearFilter, plain: LinearFilter }[kind] ?? LinearMipmapLinearFilter;
  t.generateMipmaps = kind !== "plain";
  t.anisotropy = kind === "cells" || kind === "plain" ? 1 : anisotropy;
  if (size) t.repeat.set(1 / size[0], 1 / size[1]);
  t.needsUpdate = true;
  return t;
}
