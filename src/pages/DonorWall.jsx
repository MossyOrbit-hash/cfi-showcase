import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { campaigns, listing, portalListing, checked } from "../data/giving";
import { teams } from "../data/workspaces";
import clubs from "../data/clubs.json";
import { partnershipEmail } from "../components/SiteFooter";
import { publicImage } from "../data/publicImage";
import "./DonorWall.css";

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0 });

export default function DonorWall() {
  const [fresh] = useState(() => Date.now() - checked.getTime() < 7 * 86400000);
  const [params] = useSearchParams();
  const selected = campaigns.find(project => project.slug === params.get("project"));
  const space = teams.find(team => team.path === selected?.path) || clubs.find(club => club.path === selected?.path);
  const spaceImage = space?.image || space?.groupPhoto;
  const projects = selected ? [selected, ...campaigns.filter(project => project !== selected)] : campaigns;
  return (
    <main className="giving">
      <header>
        <div>
          <small>IIT Madras &nbsp; / &nbsp; Joy of Giving</small>
          <h1>{selected?.story ? "Support " + (space?.title || selected.title) : "Support student projects"}</h1>
          <p>{selected?.story || "Help IIT Madras teams turn ambitious engineering into systems they can test and compete with internationally. Project funding covers fabrication, field trials and the equipment that lets students take their projects further."}</p>
          {selected ? <a href={selected.url}>View this project on Joy of Giving ↗</a>
            : <a href={listing}>Visit IIT Madras Joy of Giving ↗</a>}
        </div>
        <img src={publicImage(spaceImage || (selected?.path === "/clubs/ai" ? "/uploads/cfi/ai-team.webp" : "/uploads/legacy/clubs-workspace.webp"))} alt={space?.alt || "Students at CFI"} />
      </header>
      <section aria-labelledby="giving-projects">
        <div className="giving-heading">
          <h2 id="giving-projects">What we’re building next</h2>
        </div>
        <p>{fresh ? "Choose a project to see its plans and donate through IIT Madras Joy of Giving." :
          "See current funding and project plans on IIT Madras Joy of Giving."}</p>
        <ul>
          {projects.map(({slug, title, raised, goal, purpose, url}) => (
            <li key={slug} className={selected?.slug === slug ? "chosen-project" : ""}>
              <a href={url || `${listing}/${slug}`}>
                <div><h3>{title}</h3>{purpose && <p>{purpose}</p>}</div>
                {fresh && <div className="giving-amount">
                  <div><strong>{rupees.format(raised)} raised</strong><span>Goal {rupees.format(goal)}</span></div>
                  <progress max={goal} value={Math.min(raised, goal)} aria-label={`${title} funding`} />
                </div>}
                <span className="project-link">View &amp; give <span aria-hidden="true">↗</span></span>
              </a>
            </li>
          ))}
        </ul>
        {selected && <a className="giving-return" href={portalListing}>All projects on Joy of Giving ↗</a>}
        <a className="giving-return" href={partnershipEmail}>Discuss a partnership ↗</a>
        <Link className="giving-return" to="/tour">Tour the Centre for Innovation →</Link>
      </section>
    </main>
  );
}
