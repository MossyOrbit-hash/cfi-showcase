import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { rooms, tourPath } from "../data/workspaces";
import "./HomeTourPreview.css";

const INTERVAL = 5200;

export default function HomeTourPreview() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const room = rooms[index];
  const running = playing && !reduced;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!running || rooms.length < 2) return undefined;
    const timer = window.setTimeout(() => setIndex(current => (current + 1) % rooms.length), INTERVAL);
    return () => window.clearTimeout(timer);
  }, [index, running]);

  function step(direction) {
    setIndex(current => (current + direction + rooms.length) % rooms.length);
  }

  return (
    <section className="home-tour" aria-label="Preview of CFI workspaces" aria-roledescription="carousel">
      <div className="home-tour-media" key={room.title} role="group" aria-roledescription="slide"
        aria-label={`${index + 1} of ${rooms.length}: ${room.title}`}>
        <img src={room.image} alt={room.alt} loading="eager" />
        <div className="home-tour-shade" />
      </div>
      <div className="home-tour-copy">
        <small>{room.floor || "Ground floor"} · {index + 1} / {rooms.length}</small>
        <strong>{room.floor ? room.heading : room.title}</strong>
        <p aria-live={running ? "off" : "polite"}>{room.intro}</p>
        <Link className="home-tour-enter" to={tourPath(room.title)}>Enter this space →</Link>
      </div>
      <div className="home-tour-controls">
        <div className="home-tour-buttons">
          <button type="button" onClick={() => step(-1)} aria-label="Previous workspace">←</button>
          <button type="button" onClick={() => step(1)} aria-label="Next workspace">→</button>
          {!reduced && (
            <button type="button" className="home-tour-play" onClick={() => setPlaying(value => !value)}
              aria-label={playing ? "Pause workspace preview" : "Play workspace preview"}>
              {playing ? "Pause" : "Play"}
            </button>
          )}
        </div>
        <div className="home-tour-dots">
          {rooms.map((item, position) => (
            <button key={item.title} type="button" aria-label={`Show ${item.title}`}
              aria-current={position === index ? "true" : undefined}
              onClick={() => setIndex(position)} />
          ))}
        </div>
      </div>
    </section>
  );
}
