import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { tourStops, tourPath } from "../data/workspaces";
import { supportPath } from "../data/giving";
import "./Workshop.css";

const AUTO_ADVANCE_MS = 3000;

export default function CfiEnvironment() {
  const [params, setParams] = useSearchParams();
  const { clubs } = useOutletContext();
  const start = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const running = playing && !reduced;
  const rooms = tourStops(clubs);
  const floors = [...new Set(rooms.map(stop => stop.floor || "Ground floor"))];
  const requested = params.get("room");
  const index = Math.max(0, rooms.findIndex(stop => stop.title === requested || stop.floor === requested));
  const room = rooms[index];
  const next = rooms[(index + 1) % rooms.length];
  const floor = room.floor || "Ground floor";
  const support = supportPath(room.path);

  function move(step) {
    const target = rooms[(index + step + rooms.length) % rooms.length];
    setParams(target === rooms[0] ? {} : { room: target.title }, { replace: true });
  }

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!running || rooms.length < 2) return undefined;
    const timer = window.setTimeout(() => {
      const target = rooms[(index + 1) % rooms.length];
      setParams(target === rooms[0] ? {} : { room: target.title }, { replace: true });
    }, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [index, running, rooms, setParams]);

  useEffect(() => {
    const keydown = event => {
      if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey ||
          document.querySelector("dialog[open]")) return;
      if (event.key === "ArrowLeft") move(-1);
      if (event.key === "ArrowRight") move(1);
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });

  return (
    <main className="workshop"
      onTouchStart={e => { start.current = e.touches.length === 1 ? e.touches[0] : null; }}
      onTouchEnd={e => {
        if (!start.current) return;
        const dx = e.changedTouches[0].clientX - start.current.clientX;
        const dy = e.changedTouches[0].clientY - start.current.clientY;
        if (Math.abs(dx) > Math.max(52, Math.abs(dy) * 2)) move(dx < 0 ? 1 : -1);
        start.current = null;
      }}>
      <div className="workshop-scene" key={room.title}>
        <img src={room.image} alt={room.alt} fetchPriority="high" />
      </div>
      {!reduced && (
        <button type="button" className="tour-play" onClick={() => setPlaying(value => !value)}
          aria-label={playing ? "Pause automatic tour" : "Play automatic tour"}>
          {playing ? "Pause" : "Play"}
        </button>
      )}
      <div className="workshop-caption">
        <nav className="floor-switch" aria-label="Tour floors">
          {floors.map(label => <Link key={label} to={tourPath(label)} replace
            aria-current={floor === label ? "location" : undefined}>{label}</Link>)}
        </nav>
        <section aria-live={running ? "off" : "polite"} aria-atomic="true">
          <h1>{room.title}</h1>
          <p>{room.intro}</p>
          <div className="home-actions tour-actions">
            {room.path && <Link className="cfi-button" to={room.path}>Meet {room.title} →</Link>}
            {support.includes("?") && <Link className="cfi-button" to={support}>Support {room.title} →</Link>}
          </div>
        </section>
      </div>
      <nav className="room-controls" aria-label="Tour the workspaces">
        <button type="button" onClick={() => move(-1)} aria-label="Previous workspace">←</button>
        <button type="button" className="next-room" onClick={() => move(1)} aria-label={`Next workspace, ${next.title}`}>
          <img src={next.image} alt="" fetchPriority="low" />
          <span><small>{!next.path ? "Next floor" : next.floor ? "Next club" : "Next team"}</small>{next.title}</span>
          <span className="room-arrow" aria-hidden="true">→</span>
        </button>
      </nav>
    </main>
  );
}
