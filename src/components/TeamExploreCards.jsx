import { useNavigate } from "react-router-dom";
import "./TeamExploreCards.css";

const teams = [
  { name: "Anveshak", type: "Space exploration", code: "01" },
  { name: "Avishkar", type: "Design & innovation", code: "02" },
  { name: "Raftar", type: "Motorsports engineering", code: "03" },
  { name: "Abhyuday", type: "Rocketry & spaceflight", code: "04" },
  { name: "Agnirath", type: "Automotive engineering", code: "05" },
  { name: "Abhiyaan", type: "Autonomous mobility", code: "06" },
];

export default function TeamExploreCards({ currentTeam }) {
  const navigate = useNavigate();

  return (
    <section className="team-explore-panel" aria-label="Explore CFI teams">
      <div className="team-explore-heading">
        <div>
          <span className="team-explore-eyebrow">CFI DIRECTORY / TEAMS</span>
          <h2>Explore the teams<span>.</span></h2>
          <p>Select a workspace to explore its projects and people.</p>
        </div>
        <span className="team-explore-count">{String(teams.length).padStart(2, "0")} TEAMS</span>
      </div>
      <div className="team-explore-grid">
        {teams.map((team) => (
          <button
            key={team.name}
            type="button"
            className={`team-explore-card${currentTeam === team.name ? " is-current" : ""}`}
            onClick={() => navigate(currentTeam === team.name ? "/" : `/teams/${team.name}`)}
            aria-current={currentTeam === team.name ? "page" : undefined}
          >
            <span className="team-explore-card-top">
              <span className="team-explore-code">{currentTeam === team.name ? "HOME" : team.code}</span>
              <span className="team-explore-arrow" aria-hidden="true">{currentTeam === team.name ? "⌂" : "↗"}</span>
            </span>
            <span className="team-explore-name">{currentTeam === team.name ? "Home" : team.name}</span>
            <span className="team-explore-type">{currentTeam === team.name ? "Return to CFI home" : team.type}</span>
            {currentTeam === team.name && <span className="team-explore-current">BACK TO CFI HOME</span>}
          </button>
        ))}
      </div>
      <div className="team-explore-footer"><span>PRESS E TO RETURN TO THE GLOSSARY</span><span> IIT MADRAS · CFI</span></div>
    </section>
  );
}
