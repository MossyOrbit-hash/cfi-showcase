import { teams as workspaces } from "../../data/workspaces";
import WorkspaceLinks from "../../components/WorkspaceLinks";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import ExperienceImageSlot from "../../components/ExperienceImageSlot";
import BrandLogo from "../../components/BrandLogo";
import "./AbhiyaanGlossary.css";

import teams from "../../data/teamProfiles";

const TEAM_CONFIG = {
  Abhiyaan: {
    accent: "#f3d51e",
    accentText: "#17150a",
    selected: "Abhiyaan",
    order: [
      "Abhiyaan",
      "Anveshak",
      "Agnirath",
      "Abhyuday",
      "Avishkar",
      "Raftar",
    ],
  },

  Anveshak: {
    accent: "#f07824",
    accentText: "#211207",
    selected: "Anveshak",
    order: [
      "Anveshak",
      "Abhiyaan",
      "Avishkar",
      "Abhyuday",
      "Raftar",
      "Agnirath",
    ],
  },

  Abhyuday: {
    accent: "#e65332",
    accentText: "#ffffff",
    selected: "Abhyuday",
    order: [
      "Abhyuday",
      "Avishkar",
      "Anveshak",
      "Abhiyaan",
      "Raftar",
      "Agnirath",
    ],
  },

  Avishkar: {
    accent: "#00a88f",
    accentText: "#041713",
    selected: "Avishkar",
    order: [
      "Avishkar",
      "Abhyuday",
      "Anveshak",
      "Abhiyaan",
      "Raftar",
      "Agnirath",
    ],
  },

  Raftar: {
    accent: "#83bd55",
    accentText: "#10190a",
    selected: "Raftar",
    order: [
      "Raftar",
      "Anveshak",
      "Abhiyaan",
      "Avishkar",
      "Abhyuday",
      "Agnirath",
    ],
  },

  Agnirath: {
    accent: "#7c9cff",
    accentText: "#101629",
    selected: "Agnirath",
    order: [
      "Agnirath",
      "Abhiyaan",
      "Anveshak",
      "Avishkar",
      "Abhyuday",
      "Raftar",
    ],
  },
};

const tabs = [
  "What We Do",
  "Achievements",
  "Notable Projects",
  "Contact",
];

const TEAM_ROUTES = {
  Abhiyaan: "/teams/Abhiyaan",
  Anveshak: "/teams/Anveshak",
  Agnirath: "/teams/Agnirath",
  Abhyuday: "/teams/Abhyuday",
  Avishkar: "/teams/Avishkar",
  Raftar: "/teams/Raftar",
};

function AbhiyaanGlossary({
  currentTeam = "Abhiyaan",
}) {
  const navigate = useNavigate();

  const teamKey = currentTeam;
  const config = TEAM_CONFIG[teamKey] ?? TEAM_CONFIG.Abhiyaan;

  const [selectedName] = useState(
    config.selected
  );

  const [activeTab, setActiveTab] = useState("What We Do");

  const team =
    teams.find((item) => item.name === selectedName) ??
    teams[0];

  const space = workspaces.find(item => item.title === team.name);
  const orderedTeams = config.order
    .map((name) => teams.find((item) => item.name === name))
    .filter(Boolean);

  const renderList = (items = [], emptyMessage = "Details will be added here.") => {
    if (!items.length) {
      return <p>{emptyMessage}</p>;
    }

    return (
      <ul>
        {items.map((item, index) => (
          <li key={`${index}-${item}`}>{item}</li>
        ))}
      </ul>
    );
  };

  const renderProjects = () => {
    if (!team.projects.length) {
      return <p>Project information coming soon.</p>;
    }

    return team.projects.map((project) => (
      <div className="ab-project" key={project.name}>
        <strong>{project.name}</strong>
        <p>{project.description}</p>
      </div>
    ));
  };

  const renderCard = (heading, content, className = "") => (
    <article
      className={`ab-info-card ${className}`.trim()}
      key={heading}
    >
      <h3>{heading}</h3>
      {content}
    </article>
  );

  const renderContact = () => (
    team.contactEmail || team.email || team.website ? (
      <div className="club-contact-details">
        {(team.contactEmail || team.email) && <a href={`mailto:${team.contactEmail || team.email}`}><small>EMAIL</small><strong>{team.contactEmail || team.email}</strong></a>}
        {team.website && <a className="website-visit-button" href={team.website.url || team.website} target="_blank" rel="noreferrer"><span>Visit {team.name}</span><span aria-hidden="true">↗</span></a>}
      </div>
    ) : <p>Contact information will be added here.</p>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case "What We Do":
        return (
          <>
            {renderCard("INCEPTION", <><h2>{team.inception}</h2><p>{team.description}</p></>)}
            {renderCard("WHAT WE DO", renderList(team.whatWeDo))}
            {team.activities?.length > 0 && renderCard("FLAGSHIP ACTIVITIES", renderList(team.activities || [], "Flagship activity details will be added here."))}
          </>
        );

      case "Achievements":
        return <>
          {renderCard("ACHIEVEMENTS", renderList([...team.achievements, ...team.competitions]))}
          {renderCard("ACHIEVEMENT IMAGE", <ExperienceImageSlot title={`${team.name} achievements`} image={team.achievementImage} placeholder={space.image} />, "experience-image-card")}
        </>;

      case "Notable Projects":
        return <>
          {renderCard("NOTABLE PROJECTS", renderProjects(), "ab-projects-card")}
          {renderCard("PROJECT IMAGE", <ExperienceImageSlot title={`${team.name} projects`} image={team.projectImage} placeholder={space.image} />, "experience-image-card")}
        </>;

      case "Contact":
        return <>
          {renderCard("CONTACT THE TEAM", renderContact())}
          {renderCard("GROUP PHOTO", <ExperienceImageSlot title={`Meet ${team.name}`} image={team.groupPhoto} placeholder={space.image} />, "experience-image-card")}
        </>;

      default:
        return renderCard("WHAT WE DO", renderList(team.whatWeDo));
    }
  };

  const openTeam = (name) => {
    const route = TEAM_ROUTES[name];

    if (!route) return;

    // Switch directly to the destination team page.
    navigate(route);
  };

  return createPortal(
    <section
      className="ab-glossary"
      role="region"
      aria-label="Team glossary"
      style={{
        "--team-accent": config.accent,
        "--team-accent-text": config.accentText,
      }}
    >
      <div className="ab-glossary-body">
        <main className="ab-team-detail">
          <div className="ab-team-hero">
            <div className="ab-team-title">
              <BrandLogo name={team.name} image={team.logoImage} variant="heading" />

              <div>
                <h1>{team.name}</h1>
                <p>{team.subtitle.toUpperCase()}</p>
              </div>
            </div>

            <p className="ab-team-description">
              {team.description}
            </p>
          </div>

          <nav
            className="ab-team-tabs"
            aria-label="Team information"
          >
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                className={
                  activeTab === tab ? "active" : ""
                }
                aria-pressed={activeTab === tab}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </nav>

          <div className="ab-team-content" key={activeTab}>
            {renderTabContent()}
          </div>

          <WorkspaceLinks space={space} />
        </main>

        <aside className="ab-team-sidebar">
          <h2> COMPETITION TEAMS</h2>

          <div className="ab-team-list">
            {orderedTeams.map((item) => (
              <button
                key={item.name}
                type="button"
                className={`ab-team-option ${
                  selectedName === item.name
                    ? "selected"
                    : ""
                }`}
                aria-current={
                  selectedName === item.name
                    ? "page"
                    : undefined
                }
                onClick={() => openTeam(item.name)}
              >
                <BrandLogo name={item.name} image={item.logoImage} />

                <span className="ab-team-option-text">
                  <strong>{item.name}</strong>
                  <small>{item.subtitle}</small>
                </span>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>,
    document.body,
  );
}

export default AbhiyaanGlossary;
