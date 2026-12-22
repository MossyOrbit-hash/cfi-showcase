function GroundFloorPanel({ onSelectTeam, onWallOfFame, onDonorWall }) {
  const teams = [
    { title: "ABHIYAAN", description: "Autonomous systems and mobility.", path: "/teams/Abhiyaan" },
    { title: "ANVESHAK", description: "Planetary exploration robotics.", path: "/teams/Anveshak" },
    { title: "AVISHKAR", description: "Hyperloop engineering.", path: "/teams/Avishkar" },
    { title: "ABHYUDAY", description: "Sounding rockets and spaceflight.", path: "/teams/Abhyuday" },
    { title: "AGNIRATH", description: "Solar vehicle engineering.", path: "/teams/Agnirath" },
    { title: "RAFTAR", description: "Formula Student motorsport.", path: "/teams/Raftar" },
  ];

  const destinations = [
    ...teams.map((team, index) => ({
      number: `0${index + 1}`,
      title: team.title,
      description: team.description,
      action: () => onSelectTeam(team),
    })),
    {
      number: "07",
      title: "DONOR WALL",
      description: "The people and organisations supporting CFI.",
      action: onDonorWall,
    },
    {
      number: "08",
      title: "WALL OF FAME",
      description: "Achievements, milestones and alumni.",
      action: onWallOfFame,
    },
  ];

  return (
    <div className="ground-floor-content">
      <div className="ground-floor-eyebrow">CENTRE FOR INNOVATION</div>
      <h2>GROUND FLOOR</h2>
      <p className="ground-floor-subtitle">CHOOSE A DESTINATION</p>
      <div className="ground-floor-destinations">
        {destinations.map((destination) => (
          <button
            type="button"
            key={destination.number}
            className="ground-floor-destination"
            onClick={destination.action}
          >
            <span className="destination-number">{destination.number}</span>
            <span className="destination-info">
              <strong>{destination.title}</strong>
              <small>{destination.description}</small>
            </span>
            <span className="destination-arrow">→</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default GroundFloorPanel;
