import "./FloorLocationCard.css";

function FloorLocationCard({ name, floor = "Ground floor", subtitle, className = "", accent }) {
  return (
    <aside
      className={`floor-location-card ${className}`.trim()}
      aria-label={`${name}, ${floor}`}
      style={accent ? { "--location-accent": accent } : undefined}
    >
      <span className="floor-location-eyebrow">{floor}<small> · Centre for Innovation</small></span>
      <strong className="floor-location-name">{name}</strong>
      {subtitle && <span className="floor-location-subtitle">{subtitle}</span>}
    </aside>
  );
}

export default FloorLocationCard;
