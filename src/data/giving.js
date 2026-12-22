import snapshot from "./giving.json";

export const listing = "https://joyofgiving.alumni.iitm.ac.in/projects/cfi-student-projects";

// Editorial context is keyed to the exact campaign. A new listing still works
// before an editor adds a description or associates it with a workspace.
const context = {
  "team-anveshak": {
    path: "/teams/Anveshak",
    story: "After ten generations of rovers, Anveshak is refining the electronics and manufacturing processes that determine how its next vehicle performs on rough terrain.",
    purpose: "Make the rover’s electronics more reliable and refine how the team manufactures its parts.",
  },
  "team-agnirath-2026": {
    path: "/teams/Agnirath",
    story: "Our solar car travelled 1,191.6 km in South Africa and earned a podium at Sasol 2026. Now we’re asking how far the next car can travel on the same sunlight. Your support helps us build it and find out.",
    purpose: "Build on Aagneya’s podium in South Africa and take the next solar car further.",
  },
  "team-avishkar-hyperloop-2026": {
    path: "/teams/Avishkar",
    story: "Our pod can levitate. The next question is how well it can accelerate and brake in a near vacuum. With your support, we can put the whole system through its paces in the tube at IIT Madras.",
    purpose: "Test levitation, propulsion and braking in the near vacuum of a hyperloop tube.",
  },
  "team-raftar-2026": {
    path: "/teams/Raftar",
    story: "Our first electric race car finished on the Formula Bharat podium. Now we want to build one that can drive itself. Your support helps us bring the battery, powertrain and autonomous controls together in Chennai.",
    purpose: "Develop the battery, powertrain and controls for a driverless electric race car.",
  },
  "ai-club": {
    path: "/clubs/ai",
    story: "We can sketch a new model on a whiteboard in an afternoon. Training it takes computing time that students have to share. Your support lets us run more experiments and put our ideas to the test.",
    purpose: "Give students more computing time to train and compare machine learning models.",
  },
  "centre-for-innovation-cfi-2026": {
    purpose: "Give CFI flexibility to fund shared equipment, prototyping and student projects as needs arise.",
  },
  "global-hyperloop-competition": {
    purpose: "Bring student teams to the IIT Madras Discovery Campus to put their hyperloop designs to the test.",
  },
  "project-nexus-an-initiative-by-ibot-club": {
    path: "/clubs/ibot",
    story: "Project Nexus is iBot Club’s student-built humanoid robotics initiative. The team has developed a custom actuator and a simulation-to-real-robotics pipeline as it prepares for international competitions.",
    purpose: "Help iBot students develop and test the Nexus humanoid robot and prepare for international competitions.",
  },
};

export const campaigns = snapshot.projects.map(item => ({ ...item, ...context[item.slug], url: item.url || `${listing}/${item.slug}` }));
export const portalListing = "https://joyofgiving.alumni.iitm.ac.in/projects/all";
export const checked = new Date(snapshot.checkedAt);

export function supportPath(path) {
  const match = campaigns.find(item => item.path && item.path.toLowerCase() === path?.toLowerCase());
  return match ? "/donor-wall?project=" + match.slug : "/donor-wall";
}
