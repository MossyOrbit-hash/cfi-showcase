function FloorPanel({ onNavigate }) {
  const floors = [
    {
      number: "01",
      title: "GROUND FLOOR",
      description: "Six individual team spaces, Donor Wall and Wall of Fame.",
      path: "/ground-floor",
    },
    {
      number: "02",
      title: "FIRST FLOOR",
      description: "Envisage, Electronics Club, 3D Printing Club and Product Design Club.",
      path: "/first-floor",
    },
    {
      number: "03",
      title: "TERRACE",
      description: "Sahaay, AI Club, Mathematics Club, Cybersecurity Club, iBot Club, Horizon and Aero Club.",
      path: "/terrace",
    },
  ];

  return (
    <div className="ground-floor-content">
      <div className="ground-floor-eyebrow">CENTRE FOR INNOVATION</div>
      <h2>ELEVATOR</h2>
      <p className="ground-floor-subtitle">SELECT DESTINATION</p>
      <div className="ground-floor-destinations">
        {floors.map((floor) => (
          <button
            type="button"
            key={floor.number}
            className="ground-floor-destination"
            onClick={() => onNavigate(floor.path)}
          >
            <span className="destination-number">{floor.number}</span>
            <span className="destination-info">
              <strong>{floor.title}</strong>
              <small>{floor.description}</small>
            </span>
            <span className="destination-arrow">→</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default FloorPanel;
