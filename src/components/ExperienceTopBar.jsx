import { Link } from "react-router-dom";
import "./ExperienceTopBar.css";

function ExperienceTopBar({ area, glossaryOpen, onToggle, onHome, accent = "#e65332" }) {
  const label = area === "team" ? "TEAM" : "CLUB";

  return (
    <header className="experience-topbar" style={{ "--experience-accent": accent }}>
      <Link
        className="experience-topbar-brand"
        to="/"
        aria-label="Return to Centre for Innovation home"
        onClick={onHome ? (event) => { event.preventDefault(); onHome(); } : undefined}
      >
        <span className="experience-topbar-mark">CΦ</span>
        <span className="experience-topbar-brand-copy">Centre for Innovation<small>IIT Madras</small></span>
      </Link>

      <div className="experience-topbar-hint" aria-label="Press E to toggle the glossary">
        <span>E</span><small>PRESS E TO TOGGLE {label} GLOSSARY</small>
      </div>

      <button className="experience-topbar-toggle" type="button" onClick={onToggle}>
        {glossaryOpen ? `VIEW ${label} SPACE` : `OPEN ${label} GLOSSARY`} <span aria-hidden="true">↗</span>
      </button>
    </header>
  );
}

export default ExperienceTopBar;
