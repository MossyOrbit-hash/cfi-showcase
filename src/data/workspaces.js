import committedClubs from "./clubs.json";
import { publicImage } from "./publicImage";
const legacy = (name) => `${import.meta.env.BASE_URL}uploads/legacy/${name}`;

export const teams = [
  { title: "Anveshak", path: "/teams/Anveshak", category: "Mars rovers", image: legacy("team-anveshak-5.webp"),
    alt: "Anveshak’s rover on campus",
    intro: "Anveshak develops planetary rovers for international competitions, bringing mechanical design, embedded systems and autonomous navigation together." },
  { title: "Raftar", path: "/teams/Raftar", category: "Formula Student", image: legacy("team-raftaar-car.webp"),
    alt: "Raftar’s Formula Student car on track",
    intro: "Raftar’s first electric race car, RFR23, finished third overall in the electric category at Formula Bharat 2023." },
  { title: "Abhyuday", path: "/teams/Abhyuday", category: "Rocketry", image: legacy("team-abhyuday-1.webp"),
    alt: "Team Abhyuday gathered with their rocket",
    intro: "The team launched and recovered CHETAK-1 at the 2023 Spaceport America Cup, reaching about 10,000 feet." },
  { title: "Avishkar", path: "/teams/Avishkar", category: "Hyperloop", image: legacy("team-avishkar-pod5.webp"),
    alt: "Avishkar’s hyperloop pod",
    intro: "Avishkar’s Pod 5.0 placed in the top five for electrical systems, traction and the complete pod at European Hyperloop Week 2022." },
  { title: "Abhiyaan", path: "/teams/Abhiyaan", category: "Autonomous vehicles", image: legacy("team-abhiyaan-3.webp"),
    alt: "Abhiyaan’s autonomous vehicle on a test course",
    intro: "Abhiyaan builds autonomous vehicles, from a driverless campus shuttle to a rover that can drill and collect rock samples." },
  { title: "Agnirath", path: "/teams/Agnirath", category: "Solar vehicles", image: legacy("sasol-road.webp"),
    alt: "Aagneya racing on a South African road",
    intro: "Eight days, 1,191.6 km and a podium in South Africa. Meet the students behind Aagneya, the solar car that took third in the Challenger class at Sasol 2026." },
  { title: "iGEM", path: "/teams/iGEM", category: "Synthetic biology and science communication", image: legacy("team-igem-lab.webp"),
    alt: "A researcher working at a lab bench with the iGEM team",
    intro: "iGEM IIT Madras works in synthetic biology and science communication, representing the institute in the international iGEM competition." },
];

export const rooms = [
  ...teams.filter(team => team.image),
  { title: "First floor", floor: "First floor", heading: "Design & making", image: publicImage("/uploads/cfi/3dp-lab.webp"),
    alt: "Students working alongside the 3D printers at CFI",
    intro: "Our first-floor clubs design games, print custom parts and build circuit boards. Pick a club to see what’s on its bench." },
  { title: "Terrace", floor: "Terrace", heading: "Terrace clubs", image: publicImage("/uploads/cfi/terrace.webp"),
    alt: "Students working at shared tables in the CFI terrace space",
    intro: "Fly a seed-planting drone with Aero Club, build robots with iBot or spend an evening observing the sky with Horizon." },
];

export const floors = ["Ground floor", "First floor", "Terrace"];
export function tourPath(name) {
  return name && name !== "Ground floor" && name !== teams[0].title ? "/tour?room=" + encodeURIComponent(name) : "/tour";
}

// A club without a confirmed room still has a stop, without assigning it a physical floor.
const clubScenes = {
  envisage: "club-envisage-waterfall", electronics: "club-electronics-pcb2",
  ibot: "club-ibot-group3", horizon: "club-horizon-antenna", aero: "club-aero-build",
};
const plates = ["programming", "biotech"];
// An older API response may not include the club photos shipped with this build.
export function clubPhoto(club) {
  const group = club.groupPhoto;
  if (group && !group.startsWith("/uploads/legacy/")) return group;
  const bundled = committedClubs.find(item => item.path === club.path)?.groupPhoto;
  return bundled?.startsWith("/uploads/cfi/") ? bundled : null;
}

export function clubScene(club) {
  const slug = club.path.split("/").at(-1);
  const photo = clubPhoto(club);
  if (photo) return publicImage(photo);
  if (clubScenes[slug]) return legacy(clubScenes[slug] + ".webp");
  if (plates.includes(slug)) return import.meta.env.BASE_URL + "plates/" + slug + ".svg";
  return club.groupPhoto ? publicImage(club.groupPhoto) : legacy("cfi-building.webp");
}

export function tourStops(clubs) {
  const stops = clubs.map(club => ({
    title: club.title,
    path: club.path,
    floor: floors.includes(club.floor) && club.floor !== floors[0] ? club.floor : "More clubs",
    intro: club.intro || club.description,
    image: clubScene(club),
    alt: club.category,
  }));
  return [...rooms.filter(room => !room.floor),
    ...[...floors.slice(1), "More clubs"].flatMap(label => [
      ...rooms.filter(room => room.floor === label && label === "Terrace"),
      ...stops.filter(stop => stop.floor === label),
    ])];
}
