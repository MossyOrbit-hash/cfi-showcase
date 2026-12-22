import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import destinations from "../data/destinations";
import "./BuildingHelperMap.css";

const competitionTeams = [
  { title: "Abhiyaan", path: "/teams/Abhiyaan", short: "ABH" },
  { title: "Anveshak", path: "/teams/Anveshak", short: "ANV" },
  { title: "Avishkar", path: "/teams/Avishkar", short: "AVI" },
  { title: "Abhyuday", path: "/teams/Abhyuday", short: "ABY" },
  { title: "Agnirath", path: "/teams/Agnirath", short: "AGN" },
  { title: "Raftar", path: "/teams/Raftar", short: "RAF" },
];

const floors = [
  {
    id: "terrace",
    name: "Terrace",
    number: "02",
    places: destinations.filter((item) => item.floor === "Terrace").map((item) => ({ title: item.title, path: item.path, short: item.title.slice(0, 3).toUpperCase() })),
  },
  {
    id: "first",
    name: "First floor",
    number: "01",
    places: destinations.filter((item) => item.floor === "First floor").map((item) => ({ title: item.title, path: item.path, short: item.title.replace(" Club", "").slice(0, 3).toUpperCase() })),
  },
  {
    id: "ground",
    name: "Ground floor",
    number: "G",
    places: [
      { title: "CFI Home", path: "/", short: "HOME" },
      ...competitionTeams,
      { title: "Donor Wall", path: "/donor-wall", short: "DON" },
      { title: "Wall of Fame", path: "/wall-of-fame", short: "FAME" },
      { title: "Events", path: "/events", short: "EVT" },
      { title: "Media", path: "/media", short: "MED" },
    ],
  },
];

function floorForPath(pathname) {
  const current = pathname.toLowerCase();
  if (current.startsWith("/teams/") || current === "/donor-wall" || current === "/wall-of-fame") return "ground";
  const destination = destinations.find((item) => item.path.toLowerCase() === current);
  if (destination?.floor === "First floor") return "first";
  if (destination?.floor === "Terrace") return "terrace";
  return "ground";
}

function BuildingHelperMap({ clubs = [] }) {
  const location = useLocation();
  const activeFloorId = floorForPath(location.pathname);
  const [selectedFloorId, setSelectedFloorId] = useState(activeFloorId);
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => setSelectedFloorId(activeFloorId), [activeFloorId]);

  const floor = floors.find((item) => item.id === selectedFloorId) || floors[2];
  const livePlaces = floor.places.map((place) => {
    const club = clubs.find((item) => item.path.toLowerCase() === place.path.toLowerCase());
    return club ? { ...place, title: club.title, short: club.title.replace(/ Club$/i, "").slice(0, 4).toUpperCase() } : place;
  });
  const activePlace = livePlaces.find((item) => item.path.toLowerCase() === location.pathname.toLowerCase());
  const pinPositions = [
    [17, 24], [48, 18], [78, 26], [81, 66], [53, 77], [21, 70], [11, 48], [49, 48], [68, 49], [33, 47], [73, 84],
  ];

  if (!isOpen) {
    return (
      <button type="button" className="building-map-dock" onClick={() => setIsOpen(true)} aria-label="Open CFI building map">
        <span className="building-map-dock-icon" aria-hidden="true"><i /><i /><i /></span>
        <span>MAP</span>
      </button>
    );
  }

  return (
    <aside className="building-helper-map" aria-label="CFI building map">
      <header className="building-map-header">
        <span className="building-map-heading"><small>CFI / WAYFINDING</small><strong>Building map</strong></span>
        <button type="button" onClick={() => setIsOpen(false)} aria-label="Minimize building map">−</button>
      </header>
      <nav className="building-map-floors" aria-label="Choose a floor">
        {floors.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`${selectedFloorId === item.id ? "selected" : ""}${activeFloorId === item.id ? " current-floor" : ""}`}
            onClick={() => setSelectedFloorId(item.id)}
            aria-pressed={selectedFloorId === item.id}
          >
            <small>{item.number}</small>{item.name}
          </button>
        ))}
      </nav>
      <div className="building-map-plan" aria-label={`${floor.name} map`}>
        <span className="building-map-compass" aria-hidden="true">N<span>↑</span></span>
        <span className="building-map-corridor building-map-corridor--horizontal" aria-hidden="true" />
        <span className="building-map-corridor building-map-corridor--vertical" aria-hidden="true" />
        {livePlaces.map((place, index) => {
          const [x, y] = pinPositions[index % pinPositions.length];
          const active = place.path.toLowerCase() === location.pathname.toLowerCase();
          return (
            <Link
              key={place.path}
              className={`building-map-pin${active ? " active" : ""}`}
              style={{ left: `${x}%`, top: `${y}%` }}
              to={place.path}
              aria-label={`Go to ${place.title}`}
              title={place.title}
            >
              <span>{place.short}</span>
            </Link>
          );
        })}
        <span className="building-map-plan-label">{floor.name.toUpperCase()}</span>
      </div>
      <div className="building-map-location">
        <span className="building-map-location-dot" />
        <span>{activePlace ? `YOU ARE HERE · ${activePlace.title}` : `EXPLORE · ${floor.name.toUpperCase()}`}</span>
      </div>
      <div className="building-map-destinations" aria-label={`${floor.name} destinations`}>
        {livePlaces.map((place) => (
          <Link key={place.path} to={place.path} className={place.path.toLowerCase() === location.pathname.toLowerCase() ? "active" : ""}>
            {place.title}
          </Link>
        ))}
      </div>
    </aside>
  );
}

export default BuildingHelperMap;
