import { Link } from "react-router-dom";
import {
  alumniIntro,
  alumniStartups,
  connectEvents,
  connectIntro,
  contributeIntro,
  contributeWays,
  startupIntro,
} from "../data/alumni";
import { publicImage } from "../data/publicImage";
import { supportPath } from "../data/giving";
import "./Landing.css";
import "./Alumni.css";

export default function Alumni() {
  return (
    <main className="alumni">
      <header className="alumni-cover">
        <img src={publicImage("/uploads/legacy/cfi-building.webp")} alt="The Sudha and Shankar Innovation Hub at IIT Madras" />
        <div className="alumni-cover-copy">
          <small>Centre for Innovation &nbsp; / &nbsp; IIT Madras</small>
          <h1>Alumni</h1>
          <p>CFI began with the support of the batch of 1981. Alumni continue to fund teams, donate machines and mentor the projects that grow here.</p>
          <div className="alumni-cover-links">
            <a className="cfi-button" href="#startups">Alumni startups ↓</a>
            <Link className="cfi-button primary" to={supportPath("/")}>Support CFI →</Link>
          </div>
        </div>
      </header>

      <section className="alumni-section alumni-intro">
        <p className="alumni-label">The CFI community</p>
        <h2>From CFI to the world</h2>
        <p>{alumniIntro}</p>
      </section>

      <section className="alumni-section alumni-startups" id="startups">
        <p className="alumni-label">Alumni startups</p>
        <h2>Ideas that grew into companies</h2>
        <p className="alumni-width">{startupIntro}</p>
        <div className="alumni-startup-grid">
          {alumniStartups.map(startup => (
            <a
              key={startup.name}
              className={`alumni-startup-card${startup.tone === "dark" ? " is-dark" : ""}`}
              href={startup.link}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="alumni-startup-logo">
                <img src={publicImage(startup.logo)} alt={`${startup.name} logo`} loading="lazy" />
              </span>
              <strong>{startup.name}</strong>
              <small>Visit website ↗</small>
            </a>
          ))}
        </div>
      </section>

      <section className="alumni-section alumni-connect">
        <p className="alumni-label">Connect to CFI</p>
        <h2>Meet the next generation of builders</h2>
        <p className="alumni-width">{connectIntro}</p>
        <div className="alumni-event-list">
          {connectEvents.map((event, index) => (
            <article key={event.title}>
              <span className="alumni-number">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{event.title}</h3>
                <p>{event.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="alumni-section alumni-contribute">
        <p className="alumni-label">Contribute to CFI</p>
        <h2>Give time, expertise or support</h2>
        <p className="alumni-width">{contributeIntro}</p>
        <div className="alumni-contribute-grid">
          {contributeWays.map((way, index) => (
            <article key={way.title}>
              <span className="alumni-number">{String(index + 1).padStart(2, "0")}</span>
              <h3>{way.title}</h3>
              <p>{way.body}</p>
              {way.link && <a className="cfi-button" href={way.link.href} target="_blank" rel="noopener noreferrer">{way.link.label}</a>}
            </article>
          ))}
        </div>
        <div className="alumni-cta">
          <h2>Have a story or an idea to share?</h2>
          <p>Reach the CFI office to reconnect with a team, propose a project or support the next generation of student innovators.</p>
          <div className="home-actions">
            <a className="cfi-button primary" href={"mailto:cfi@smail.iitm.ac.in"}>Contact CFI</a>
            <Link className="cfi-button" to="/donor-wall">Explore funding opportunities →</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
