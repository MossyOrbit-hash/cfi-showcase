import teamProfiles from "./teamProfiles";
import { clubScene, teams } from "./workspaces";

function websiteLabel(url) {
  return url ? url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") : null;
}

export function directoryAnchor(title) {
  return `directory-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

// Add one or more heads for each CFI group, keyed by its title.
// Each head: { name: "Full name", photo: "/uploads/people/filename.webp", role: "Head" }
// `role` is optional and defaults to "Head".
export const groupHeads = {
  "Centre for Innovation": [],
  Abhiyaan: [],
  Anveshak: [],
  Agnirath: [
    { name: "Pranav Adhityaa", photo: "/uploads/people/agnirath-pranav.webp", role: "Team Director" },
    { name: "Siddarth Katdare", photo: "/uploads/people/agnirath-siddharth.webp", role: "Team Manager" },
    { name: "Anirudh", photo: "/uploads/people/agnirath-anirudh.webp", role: "Team Head (Business)" },
    { name: "Sai Siddharth", photo: "/uploads/people/agnirath-sai-siddharth.webp", role: "Team Head (Mechanical)" },
    { name: "Dinesh", photo: "/uploads/people/agnirath-dinesh.webp", role: "Team Head (Electrical)" },
    { name: "Ahmad Bilal", photo: "/uploads/people/agnirath-ahmad-bilal.webp", role: "Team Head (Mechanical)" },
    { name: "Varun", photo: "/uploads/people/agnirath-varun.webp", role: "Team Head (Mechanical)" },
  ],
  Abhyuday: [
    { name: "Antony Kappithanparambil Sabu", photo: "/uploads/people/abhyuday-antony.webp", role: "Team Head" },
    { name: "Lagisetty Sai Praneeth", photo: "/uploads/people/abhyuday-lagisetty.webp", role: "Team Head" },
    { name: "Manish Saravanakumar", photo: "/uploads/people/abhyuday-manish.webp", role: "Team Head" },
  ],
  Avishkar: [],
  Raftar: [
    { name: "Mohammed Reza", role: "Team Captain" },
    { name: "Adithya Muthukumaran", role: "Deputy Captain" },
    { name: "Arjun Bhosale", role: "Chassis Lead" },
    { name: "Raghothaman Thiyagarajan", role: "Powertrain Lead" },
  ],
  iGEM: [],
  Envisage: [],
  "Electronics Club": [
    { name: "M. V. S. Pavan Kumar", photo: "/uploads/people/electronics-pavan.webp", role: "Club Head" },
  ],
  "3D Printing Club": [],
  "Product Design Club": [],
  Sahaay: [],
  "AI Club": [
    { name: "Pakshal Nagda", photo: "/uploads/people/ai-club-pakshal.jpg", role: "Club Head" },
    { name: "Vaishali Rambabu", photo: "/uploads/people/ai-club-vaishali.jpeg", role: "Club Head" },
    { name: "Smitali Bhandari", photo: "/uploads/people/ai-club-smitali.jpeg", role: "Club Head" },
  ],
  "Mathematics Club": [],
  "Cybersecurity Club": [
    { name: "Arun Radhakrishnan", role: "Club Head" },
    { name: "Swaminath Shiju", role: "Club Head" },
  ],
  "iBot Club": [
    { name: "Sachin P", photo: "/uploads/people/ibot-sachin.webp", role: "Club Head" },
    { name: "Sriram Venkata Krishna", photo: "/uploads/people/ibot-sriram.webp", role: "Club Head" },
    { name: "Chikoti Shiva Parthiv", photo: "/uploads/people/ibot-parthiv.webp", role: "Club Head" },
  ],
  Horizon: [],
  "Aero Club": [
    { name: "Akhand", photo: "/uploads/people/aero-akhand.webp", role: "Club Head" },
  ],
  "Programming Club": [
    { name: "Madhav AK", photo: "/uploads/people/programming-madhav.webp", role: "Club Head" },
    { name: "Anvesh", photo: "/uploads/people/programming-anvesh.webp", role: "Club Head" },
  ],
  "Biotech Club": [],
};

export const cfiHead = {
  title: "Centre for Innovation",
  role: "CFI Head",
  category: "Indian Institute of Technology Madras",
  image: "/uploads/legacy/cfi-building.webp",
  path: "/",
  website: { label: "cfi.iitm.ac.in", url: "https://cfi.iitm.ac.in" },
  email: "cfi@smail.iitm.ac.in",
  heads: groupHeads["Centre for Innovation"],
};

export function buildTeamHeads() {
  return teamProfiles.map(profile => {
    const space = teams.find(team => team.title === profile.name);
    return {
      title: profile.name,
      role: "Competition Team",
      category: space?.category || profile.subtitle,
      image: profile.groupPhoto || space?.image,
      path: space?.path,
      website: profile.website ? { label: websiteLabel(profile.website), url: profile.website } : null,
      email: profile.contactEmail,
      heads: groupHeads[profile.name] || [],
    };
  });
}

export function buildClubHeads(clubs) {
  return clubs.map(club => {
    const url = typeof club.website === "string" ? club.website : club.website?.url;
    return {
      title: club.title,
      role: "Club",
      category: club.category,
      image: clubScene(club),
      path: club.path,
      website: url ? { label: (typeof club.website === "object" && club.website?.label) || websiteLabel(url), url } : null,
      email: club.contactEmail,
      heads: groupHeads[club.title] || [],
    };
  });
}
