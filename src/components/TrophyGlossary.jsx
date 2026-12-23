import { useState } from "react";
import { buildAchievementList } from "../data/achievements";

function TrophyGlossary({ clubs = [], onClose, selectedTrophyId = "chetak-spaceport-2023" }) {
  const [selectedId, setSelectedId] = useState(selectedTrophyId);
  const [filter, setFilter] = useState("All");
  const achievements = buildAchievementList(clubs);
  const filteredAchievements = achievements.filter((item) => filter === "All" || item.category === filter);
  const selectedAchievement = filteredAchievements.find((item) => item.id === selectedId) || filteredAchievements[0] || achievements[0];

  const chooseFilter = (nextFilter) => {
    const nextAchievements = achievements.filter((item) => nextFilter === "All" || item.category === nextFilter);
    setFilter(nextFilter);
    if (!nextAchievements.some((item) => item.id === selectedId)) {
      setSelectedId(nextAchievements[0]?.id || "");
    }
  };

  return (
    <div className="trophy-glossary" aria-label="CFI achievements">
      <div className="trophy-glossary-topbar">
        <div className="trophy-glossary-heading">
          <button type="button" className="key-box trophy-close-key" onClick={onClose} aria-label="Close achievement glossary" title="Close glossary">E</button>
          <div><strong>CFI Achievements</strong><small>Highlights from teams and clubs</small></div>
        </div>
      </div>

      <nav className="trophy-filters" aria-label="Filter achievements">
        {["All", "Competition Teams", "Clubs"].map((item) => (
          <button key={item} type="button" className={filter === item ? "active" : ""} aria-pressed={filter === item} onClick={() => chooseFilter(item)}>
            <span aria-hidden="true">{item === "All" ? "✦" : item === "Clubs" ? "⌘" : "↗"}</span>
            {item === "All" ? "ALL ACHIEVEMENTS" : item.toUpperCase()}
          </button>
        ))}
      </nav>

      <aside className="trophy-list" aria-label="Achievement list">
        <div className="trophy-list-header">
          <h2>ACHIEVEMENTS</h2>
          <p>Sorted by year when available · {filteredAchievements.length} entries</p>
        </div>
        {filteredAchievements.map((achievement, index) => (
          <button type="button" key={achievement.id} className={selectedAchievement?.id === achievement.id ? "trophy-list-item selected" : "trophy-list-item"} aria-pressed={selectedAchievement?.id === achievement.id} onClick={() => setSelectedId(achievement.id)}>
            <span className="trophy-number">{String(index + 1).padStart(2, "0")}</span>
            <span className="trophy-list-info"><strong>{achievement.title}</strong><small>{achievement.team} · {achievement.year || "Year not listed"}</small></span>
          </button>
        ))}
        {!filteredAchievements.length && <p className="trophy-empty">No achievements have been added to this section yet.</p>}
      </aside>

      {selectedAchievement && <article className="selected-trophy-panel" aria-live="polite">
        <div className="selected-trophy-image"><span>{selectedAchievement.year || "CFI"}</span></div>
        <div className="selected-trophy-info">
          <h2>{selectedAchievement.title}</h2>
          <div className="selected-trophy-team">{selectedAchievement.team}</div>
          <p>{selectedAchievement.description}</p>
          <div className="selected-trophy-meta"><span>{selectedAchievement.year || "Year not listed"}</span><span>{selectedAchievement.category}</span></div>
          {selectedAchievement.source && <a className="selected-trophy-source" href={selectedAchievement.source} target="_blank" rel="noopener noreferrer">Visit official profile <span aria-hidden="true">↗</span></a>}
        </div>
      </article>}
    </div>
  );
}

export default TrophyGlossary;
