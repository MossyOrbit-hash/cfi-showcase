import { teams } from "./workspaces";

const teamAchievements = [
  {
    id: "agnirath-2026",
    title: "India’s first international solar racing podium",
    team: "Agnirath",
    category: "Competition Teams",
    year: 2026,
    description: "Aagneya covered 1,191.6 km in South Africa, placing third in the Challenger class at the Sasol Solar Challenge. The team also won the Telemetry Excellence Award.",
    worldStage: true,
    source: "https://www.agnirath.in/gallery-1",
  },
  {
    id: "avishkar-ghc-2026",
    title: "First place for pod demonstration",
    team: "Avishkar",
    category: "Competition Teams",
    year: 2026,
    description: "Won first place for its pod demonstration at the Global Hyperloop Competition.",
    worldStage: true,
    source: "https://joyofgiving.alumni.iitm.ac.in/projects/cfi-student-projects/team-avishkar-hyperloop-2026",
  },
  {
    id: "agnirath-2025",
    title: "Aagneya at the World Solar Challenge",
    team: "Agnirath",
    category: "Competition Teams",
    year: 2025,
    description: "Aagneya, the team’s carbon-fibre solar car, covered over 600 km at the World Solar Challenge in Australia.",
    worldStage: true,
    source: "https://joyofgiving.alumni.iitm.ac.in/projects/cfi-student-projects/team-agnirath-2026",
  },
  {
    id: "chetak-spaceport-2023",
    title: "CHETAK-1 launched and recovered",
    team: "Abhyuday",
    category: "Competition Teams",
    year: 2023,
    description: "Successfully launched and recovered CHETAK-1 in the 10K COTS motor challenge at the Spaceport America Cup, reaching about 10,000 feet.",
    worldStage: true,
    source: "https://cfi.iitm.ac.in/competition-teams/team-abhyuday",
  },
  {
    id: "raftaar-formula-bharat-2023",
    title: "Third overall in Formula Bharat electric category",
    team: "Raftar",
    category: "Competition Teams",
    year: 2023,
    description: "RFR23, the team’s first electric Formula Student car, earned an overall podium at Formula Bharat.",
    worldStage: false,
    source: "https://cfi.iitm.ac.in/competition-teams/raftar-formula-racing",
  },
  {
    id: "avishkar-ehw-2022",
    title: "Global top five at European Hyperloop Week",
    team: "Avishkar",
    category: "Competition Teams",
    year: 2022,
    description: "Pod 5.0 placed among the top five in Electrical, Traction and Complete Pod categories at European Hyperloop Week.",
    worldStage: true,
    source: "https://cfi.iitm.ac.in/competition-teams/team-avishkar-hyperloop",
  },
  {
    id: "abhiyaan-igvc-2019",
    title: "Grand Lescoe Trophy and second overall at IGVC",
    team: "Abhiyaan",
    category: "Competition Teams",
    year: 2019,
    description: "Won the Grand Lescoe Trophy and placed second overall at the Intelligent Ground Vehicle Competition.",
    worldStage: true,
    source: "https://cfi.iitm.ac.in/competition-teams/team-abhiyaan",
  },
].map(item => ({ ...item, path: teams.find(team => team.title === item.team).path }));

export function buildAchievementList(clubs = []) {
  const clubAchievements = clubs.flatMap((club) => (club.achievements || []).map((entry, index) => {
    const description = typeof entry === "string" ? entry : entry.description;
    const year = (typeof entry === "object" && entry.year) || description.match(/\b(19|20)\d{2}\b/)?.[0];
    return {
      id: `${club.path.replace(/\W+/g, "-")}-achievement-${index + 1}`,
      path: club.path,
      title: typeof entry === "object" && entry.title ? entry.title : club.title,
      team: club.title,
      category: "Clubs",
      year: year ? Number(year) : null,
      description,
      source: club.website?.url,
      worldStage: typeof entry === "object" && entry.worldStage === true,
    };
  }));

  return [...teamAchievements, ...clubAchievements].sort((first, second) =>
    (second.year ?? 0) - (first.year ?? 0) || first.team.localeCompare(second.team),
  );
}
