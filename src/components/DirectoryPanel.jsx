function DirectoryPanel({
    eyebrow,
    title,
    items,
    onBack,
    onNavigate,
    onSelect,
  }) {
    return (
      <div className="ground-floor-content">
        <div className="ground-floor-eyebrow">
          {eyebrow}
        </div>
  
        <h2>{title}</h2>
  
        <div className="ground-floor-destinations">
          {items.map((item) => (
            <button
              key={item.number}
              className="ground-floor-destination"
              onClick={() => onSelect ? onSelect(item) : onNavigate(item.path)}
            >
              <span className="destination-number">
                {item.number}
              </span>
  
              <span className="destination-info">
                <strong>{item.title}</strong>
                <small>{item.description}</small>
              </span>
  
              <span className="destination-arrow">
                →
              </span>
            </button>
          ))}
        </div>
  
        <button
          className="directory-back"
          onClick={onBack}
        >
          ← BACK
        </button>
      </div>
    );
  }
  
  export default DirectoryPanel;