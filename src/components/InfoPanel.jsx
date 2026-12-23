function InfoPanel({ title, eyebrow, description, onEnter, onBack }) {
  return (
    <div className="ground-floor-content">
      <div className="ground-floor-eyebrow">{eyebrow}</div>
      <h2>{title}</h2>
      <p className="panel-description">{description}</p>
      {onEnter && (
        <button className="info-panel-enter" onClick={onEnter}>
          ENTER <span>→</span>
        </button>
      )}
      {onBack && (
        <button className="directory-back" onClick={onBack}>← BACK</button>
      )}
    </div>
  );
}

export default InfoPanel;
