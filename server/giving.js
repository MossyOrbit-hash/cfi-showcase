import { parse } from "parse5";
import { writeFile, rename } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const source = "https://joyofgiving.alumni.iitm.ac.in/projects/cfi-student-projects";
const supplementalSources = [
  {
    url: "https://joyofgiving.alumni.iitm.ac.in/projects/research-development",
    slugs: ["project-nexus-an-initiative-by-ibot-club"],
  },
];
const featuredSlugs = ["project-nexus-an-initiative-by-ibot-club"];
const excludedSlugs = new Set(["team-suas-aerial-robotics-team-2026"]);
const output = new URL("../src/data/giving.json", import.meta.url);

function* descendants(node) {
  for (const child of node.childNodes ?? []) {
    yield child;
    yield* descendants(child);
  }
}

function attr(node, key) {
  return node?.attrs?.find(({ name }) => name === key)?.value ?? "";
}

function amount(value) {
  if (!/^\d{1,12}(\.\d{1,4})?$/.test(value)) throw new Error("Invalid campaign amount");
  return Number(value);
}

// Only the listing's project cards are trusted. Never publish HTML or arbitrary links.
export function parseProjects(html) {
  const nodes = [...descendants(parse(html))];
  const cards = nodes.filter(node => attr(node, "class").split(/\s+/).includes("cardhover"));
  const seen = new Set();
  const projects = cards.map(card => {
    const content = [...descendants(card)];
    const heading = content.find(node => node.tagName === "h3");
    const title = heading?.childNodes.map(child => child.value).join("").trim();
    const link = content.find(node => node.tagName === "a" && attr(node, "href").startsWith("/projects/"));
    const slug = attr(link, "href").match(/^\/projects\/[a-z0-9-]+\/([a-z0-9-]+)\/?$/)?.[1];
    const range = content.find(node => attr(node, "type") === "range");
    const raised = amount(attr(range, "value"));
    const goal = amount(attr(range, "max"));
    if (!title || title.length > 150 || !slug || seen.has(slug) || !goal) throw new Error("Unexpected CFI project card");
    seen.add(slug);
    return { slug, title, raised, goal };
  });
  if (!projects.length || projects.length > 100 || !html.includes("</html>") ||
      nodes.some(node => attr(node, "rel") === "next" || attr(node, "class").split(/\s+/).includes("pagination"))) {
    throw new Error("Incomplete or paginated CFI listing");
  }
  return projects;
}

async function refresh() {
  async function readProjects(url) {
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(20000) });
    if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) throw new Error("Listing unavailable: " + url);
    let html = "";
    for await (const chunk of response.body.pipeThrough(new TextDecoderStream())) {
      html += chunk;
      if (html.length > 2000000) throw new Error("Oversized listing: " + url);
    }
    return parseProjects(html);
  }
  const projects = (await readProjects(source)).filter(item => !excludedSlugs.has(item.slug)).map(item => ({
    ...item,
    url: `${source}/${item.slug}`,
  }));
  for (const listing of supplementalSources) {
    const rows = await readProjects(listing.url);
    for (const slug of listing.slugs) {
      const item = rows.find(candidate => candidate.slug === slug);
      if (!item) throw new Error(`Expected active CFI campaign not found: ${slug}`);
      if (projects.some(candidate => candidate.slug === slug)) continue;
      projects.push({ ...item, url: `${listing.url}/${slug}` });
    }
  }
  projects.sort((a, b) => {
    const aRank = featuredSlugs.indexOf(a.slug);
    const bRank = featuredSlugs.indexOf(b.slug);
    return (aRank < 0 ? Infinity : aRank) - (bRank < 0 ? Infinity : bRank);
  });
  const snapshot = { checkedAt: new Date().toISOString(), projects };
  const temp = new URL("./giving.json.tmp", output);
  await writeFile(temp, JSON.stringify(snapshot, null, 2) + "\n");
  await rename(temp, output);
  console.log("Updated", projects.length, "CFI projects");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await refresh();
