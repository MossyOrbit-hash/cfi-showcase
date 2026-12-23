// Match by project name so reordering entries in the editor keeps the right photograph.
const photos = {
  ai: {
    "Viveka 2.0": "ai-club/projects/viveka-2",
    "triton::cu": "ai-club/projects/triton-cu",
    KathAI: "ai-club/projects/kathai",
  },
  ibot: {
    "Project NEXUS": "projects/nexus",
    "Project FALCON": "projects/falcon",
    "Project Vyuha": "projects/vyuha",
    "Project CLIMB": "projects/climb",
    "Project REGENSIS": "cfi/ibot-regensis",
    "Project PRISM": "projects/prism",
  },
  electronics: { "ESP32-S3": "legacy/club-electronics-pcb1" },
  horizon: { Astroweek: "legacy/club-horizon-astroweek" },
  aero: { "Project Micas": "aero/35074", "Project Ikshan": "aero/35073", "Project Arka": "aero/35072", "Project GAIA": "legacy/club-aero-gaia" },
  agnirath: { Aagneya: "legacy/sasol-road" },
  raftaar: { RFR23: "legacy/team-raftaar-car" },
  abhiyaan: { BOLT: "legacy/team-abhiyaan-1" },
};

export function projectPhoto(key, project) {
  const title = typeof project === "string" ? project : project.name;
  const match = Object.entries(photos[key] || {}).find(([name]) => title?.startsWith(name));
  return match && "/uploads/" + match[1] + ".webp";
}
