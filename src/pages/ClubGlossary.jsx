import { rooms } from "../data/workspaces";
import WorkspaceLinks from "../components/WorkspaceLinks";
import { publicImage } from "../data/publicImage";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ExperienceImageSlot from "../components/ExperienceImageSlot";
import BrandLogo from "../components/BrandLogo";
import "./teams/AbhiyaanGlossary.css";

const coreTabs = ["What We Do", "Achievements", "Notable Projects", "Contact"];

function ClubGlossary({ club, clubs, onClose }) {
  const navigate = useNavigate();
  const placeholder = rooms.find(room => room.floor === club.floor)?.image;
  const [activeTab, setActiveTab] = useState("What We Do");
  const tabs = [...coreTabs, ...(club.related?.length ? ["Related spaces"] : []), ...(club.customSections?.length ? ["More"] : [])];

  const renderList = (items = [], emptyMessage = "Details will be added here.") => items.length ? (
    <ul>{items.map((item, index) => <li key={`${index}-${typeof item === "string" ? item : item.title}`}>{typeof item === "string" ? item : item.description}</li>)}</ul>
  ) : <p>{emptyMessage}</p>;

  const renderCard = (heading, content, className = "") => (
    <article className={`ab-info-card ${className}`.trim()} key={heading}>
      <h3>{heading}</h3>
      {content}
    </article>
  );

  const renderProjects = () => club.projects?.length
    ? renderList(club.projects)
    : <p>Project details will be added here.</p>;

  const renderContact = () => (
    <div className="club-contact-details">
      {club.contactEmail && <a href={`mailto:${club.contactEmail}`}><small>EMAIL</small><strong>{club.contactEmail}</strong></a>}
      {club.website && <a className="website-visit-button" href={club.website.url} target="_blank" rel="noreferrer"><span>Visit {club.title}</span><span aria-hidden="true">↗</span></a>}
      {!club.contactEmail && !club.website && <p>Contact information will be added here.</p>}
    </div>
  );

  const renderTab = () => {
    switch (activeTab) {
      case "What We Do":
        return <>
          {renderCard("ORIGIN", <>{club.founded && <p className="club-founded">ESTABLISHED {club.founded}</p>}<h2>{club.category}</h2><p>{club.intro}</p></>)}
          {renderCard("WHAT WE DO", renderList(club.focus, "Club focus areas will be added here."))}
          {club.activities?.length > 0 && renderCard("FLAGSHIP ACTIVITIES", renderList(club.activities || [], "Flagship activity details will be added here."))}
        </>;
      case "Achievements":
        return <>
          {renderCard("ACHIEVEMENTS", club.achievements?.length || club.competitions?.length ? renderList([...(club.achievements || []), ...(club.competitions || [])]) : <p>Club achievements will be added here.</p>)}
          {renderCard("ACHIEVEMENT IMAGE", <ExperienceImageSlot placeholder={placeholder} title={`${club.title} achievements`} image={club.achievementImage} />, "experience-image-card")}
        </>;
      case "Notable Projects":
        return <>
          {renderCard("NOTABLE PROJECTS", renderProjects(), "ab-projects-card")}
          {renderCard("PROJECT IMAGE", <ExperienceImageSlot placeholder={placeholder} title={`${club.title} projects`} image={club.projectImage} />, "experience-image-card")}
        </>;
      case "Contact":
        return <>
          {renderCard("CONTACT THE CLUB", renderContact())}
          {renderCard("GROUP PHOTO", <ExperienceImageSlot placeholder={placeholder} title={`Meet ${club.title}`} image={club.groupPhoto} />, "experience-image-card")}
        </>;
      case "Related spaces":
        return renderCard("KEEP EXPLORING", <div className="club-related-links">{club.related.map((path) => {
          const related = clubs.find((item) => item.path === path);
          const title = related?.title || ({ "/donor-wall": "Support projects", "/wall-of-fame": "Wall of Fame", "/media": "CFI Media", "/events": "Events" }[path] || path);
          return <Link key={path} to={path}><span>{title}</span><span aria-hidden="true">↗</span></Link>;
        })}</div>);
      case "More":
        return (club.customSections || []).map((section) => renderCard(
          section.title || `MORE ABOUT ${club.title.toUpperCase()}`,
          <>
            <p>{section.body}</p>
            {section.image && <img className="club-custom-section-image" src={publicImage(section.image)} alt={section.title || `${club.title} image`} />}
          </>,
        ));
      default:
        return renderCard("WHAT WE DO", renderList(club.focus, "Club focus areas will be added here."));
    }
  };

  return (
    <section
      className="ab-glossary club-glossary"
      role="region"
      aria-label={`${club.title} glossary`}
      style={{ "--team-accent": club.accent || "#e65332", "--team-accent-text": "#17150a" }}
    >
      <div className="ab-glossary-body">
        <div className="ab-team-detail">
          <div className="ab-team-hero">
            <div className="ab-team-title">
              <BrandLogo name={club.title} image={club.logoImage} variant="heading" />
              <div><h1>{club.title}</h1><p>{club.category.toUpperCase()}</p></div>
            </div>
            <p className="ab-team-description">{club.description}</p>
          </div>

          <nav className="ab-team-tabs" aria-label="Club information">
            {tabs.map((tab) => (
              <button key={tab} type="button" className={activeTab === tab ? "active" : ""} aria-pressed={activeTab === tab} onClick={() => setActiveTab(tab)}>{tab}</button>
            ))}
          </nav>

          <div className="ab-team-content" key={activeTab}>{renderTab()}</div>
          <WorkspaceLinks space={club} />
        </div>

        <aside className="ab-team-sidebar">
          <h2>CFI CLUBS</h2>
          <div className="ab-team-list">
            {clubs.map((item) => (
              <button
                key={item.path}
                type="button"
                className={`ab-team-option${item.path === club.path ? " selected" : ""}`}
                aria-current={item.path === club.path ? "page" : undefined}
                onClick={() => item.path !== club.path && navigate(item.path)}
              >
                <BrandLogo name={item.title} image={item.logoImage} />
                <span className="ab-team-option-text"><strong>{item.title}</strong><small>{item.category}</small></span>
              </button>
            ))}
          </div>
          <button type="button" className="ab-glossary-close club-glossary-close" onClick={onClose}>VIEW CLUB SPACE <span>↗</span></button>
        </aside>
      </div>
    </section>
  );
}

export default ClubGlossary;
