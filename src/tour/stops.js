// The stops of the tour: what the panel says and where it links. Facts come from the team and club pages.
import clubs from "../data/clubs.json";
import { tourStopId } from "../data/workspaces";
import { supportPath } from "../data/giving";

function profileLinks(path, name, label = name) {
  const links = [{ to: path, label }];
  const funding = supportPath(path);
  if (funding.includes("?")) links.push({ to: funding, label: `Support ${name}` });
  return links;
}

const clubsOn = (floor) => clubs.filter((club) => club.floor === floor).map((club) => ({ to: club.path, label: club.title }));
const pages = (...ids) => ids.flatMap(id => {
  const club = clubs.find(item => item.path === `/clubs/${id}`);
  return club ? profileLinks(club.path, club.title) : [];
});
const team = (name) => profileLinks(`/teams/${name}`, name, `${name} team page`);

export const STOPS = [
  {
    id: "arrive", floor: "Outside", name: "Sudha & Shankar Innovation Hub",
    text: "The home of the Centre for Innovation at IIT Madras. The main entrance is on the right, the globe on the left.",
    links: [{ to: "/people", label: "Meet the teams and clubs" }],
  },
  {
    id: "entrance", floor: "Outside", name: "Main entrance",
    text: "Steps and a ramp lead up to the glass doors. Team Agnirath took its team photo on these front steps.",
    links: team("Agnirath"),
  },
  {
    id: "hall", floor: "Ground floor", name: "Testing hall",
    text: "The hall is open through all three storeys. Abhiyaan, Agnirath and Abhyuday work on the right, Avishkar and Raftar on the left, and Anveshak at the far end.",
    links: [{ to: "/donor-wall", label: "Donor Wall" }, { to: "/wall-of-fame", label: "Wall of Fame" }, { to: "/media", label: "Media" }],
  },
  {
    id: "igem", floor: "Ground floor", name: "iGEM",
    text: "The iGEM team has its table here, next to the CFI office. CFI’s Biotech Club began in 2023 as a vertical under iGEM.",
    links: [...team("iGEM"), ...pages("biotech")],
  },
  {
    id: "abhiyaan", floor: "Ground floor", name: "Abhiyaan",
    text: "Abhiyaan works here on vehicles that drive themselves. Virat is a ground robot that won awards at IGVC 2019, and Bolt is an autonomous campus buggy.",
    links: team("Abhiyaan"),
  },
  {
    id: "agnirath", floor: "Ground floor", name: "Agnirath",
    text: "Agnirath builds solar cars here. The team finished third at the Sasol Solar Challenge 2026 in South Africa with Aagneya, its second-generation car.",
    links: team("Agnirath"),
  },
  {
    id: "abhyuday", floor: "Ground floor", name: "Abhyuday",
    text: "Abhyuday builds sounding rockets here. Chetak-1 reached 9,528 ft at the 2023 Spaceport America Cup.",
    links: team("Abhyuday"),
  },
  {
    id: "avishkar", floor: "Ground floor", name: "Avishkar",
    text: "Avishkar builds hyperloop pods here and was fourth overall at European Hyperloop Week 2025. Around it stands the globe, a steel lattice closed with pale panels and bands of glass.",
    links: team("Avishkar"),
  },
  {
    id: "raftar", floor: "Ground floor", name: "Raftar",
    text: "Raftar builds Formula Student race cars here. The team was second overall in the electric category at Formula Bharat in 2024 and 2025. This is its 2026 car; nose cones of older ones hang on the wall.",
    links: team("Raftar"),
  },
  {
    id: "anveshak", floor: "Ground floor", name: "Anveshak",
    text: "Anveshak builds rovers for Martian exploration here. This is an earlier rover; the current one is called Jade.",
    links: team("Anveshak"),
  },
  {
    id: "gallery-first", floor: "First floor", name: "First-floor gallery",
    text: "The gallery runs along the testing hall. Electronics, Product Design, 3D Printing and Envisage share the long room behind the glass.",
    links: clubsOn("First floor"),
  },
  {
    id: "electronics", floor: "First floor", name: "Electronics Club",
    text: "The club makes its own ESP32-S3 boards with Wi-Fi and Bluetooth. Other projects are MAARG, an indoor audio guide, a haptic glove for virtual reality and a head-up display for helmets.",
    links: pages("electronics"),
  },
  {
    id: "product-design", floor: "First floor", name: "Product Design Club",
    text: "The Product Design Club starts with people and their problems, then sketches, builds and tests. First-year students design their first product in its Freshie Design Challenge.",
    links: pages("pdc"),
  },
  {
    id: "3d-printing", floor: "First floor", name: "3D Printing Club",
    text: "Home to CFI’s 3D printers, which IIT Madras students can commission. A few of them were built at the club’s own Summer Schools.",
    links: pages("3dp"),
  },
  {
    id: "envisage", floor: "First floor", name: "Envisage",
    text: "The techno-cultural show that opens Shaastra. Its projects include dance costumes with glowing wire that follows the music, and a display that draws pictures with spinning light.",
    links: pages("envisage"),
  },
  {
    id: "globe-first", floor: "First floor", name: "The globe, one floor up",
    text: "The desks of Nirmaan under the lattice, with the trees of the campus outside.",
    links: [],
  },
  {
    id: "terrace", floor: "Terrace", name: "Terrace",
    text: "Above the roof the globe stays open to the sky. The clubs up here share one workspace, and the Aero Club has a space of its own.",
    links: clubsOn("Terrace"),
  },
  {
    id: "clubs-terrace", floor: "Terrace", name: "Shared club workspace",
    text: "The AI Club, Cybersecurity Club, Mathematics Club, Horizon and Sahaay work side by side here, next to iBot Club.",
    links: pages("ai", "cysec", "math", "horizon", "sahaay"),
  },
  {
    id: "ibot", floor: "Terrace", name: "iBot Club",
    text: "iBot is the robotics club. Nexus is a two-legged robot with 13 degrees of freedom, Falcon is a drone that guides a robot on the ground, and the small robots of Vyuha find each other without GPS.",
    links: pages("ibot"),
  },
  {
    id: "aero", floor: "Terrace", name: "Aero Club",
    text: "The club builds and flies drones and model aircraft. Project GAIA is a drone with an arm that plants seeds in places that are hard to reach.",
    links: pages("aero"),
  },
];

export const FLOORS = ["Outside", "Ground floor", "First floor", "Terrace"];

/** The stop an address asks for. Unknown ones start at the beginning. */
export function stopIndex(name) {
  const id = tourStopId(name);
  const at = STOPS.findIndex((stop) => stop.id === id);
  return at < 0 ? 0 : at;
}
