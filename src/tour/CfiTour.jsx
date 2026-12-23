import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FLOORS, STOPS, stopIndex } from "./stops.js";
import "./CfiTour.css";
import { openPart, reloadForNewVersion } from "./openPart";

const View = lazy(openPart(() => import("./View.jsx")));
const stills = Object.fromEntries(
  Object.entries(import.meta.glob("../assets/tour-stills/*.webp", { eager: true, query: "?url&no-inline", import: "default" }))
    .map(([path, url]) => [path.match(/([^/]+)\.webp$/)[1], url]),
);

function canDraw() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

/** Data saver on: ask before loading the 3D view. */
const sparing = () => Boolean(navigator.connection?.saveData);

function useMedia(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const change = () => setMatches(list.matches);
    change();
    list.addEventListener("change", change);
    return () => list.removeEventListener("change", change);
  }, [query]);
  return matches;
}

class Guard extends Component {
  state = { broken: false };

  static getDerivedStateFromError() { return { broken: true }; }

  componentDidCatch(error) { this.props.onFail(error); }

  render() { return this.state.broken ? null : this.props.children; }
}

const Arrow = ({ back }) => (
  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
    <path d={back ? "M12.5 4 6.5 10l6 6" : "m7.5 4 6 6-6 6"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function StopList({ current, onChoose, onClose, small }) {
  const box = useRef(null);

  useEffect(() => {
    box.current.querySelector("[aria-current]")?.focus();
  }, []);

  return (
    <nav className="tour-list" aria-label="All stops" ref={box} onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}>
      <div className="tour-list-head">
        <h2>All stops</h2>
        <button type="button" className="tour-button" onClick={onClose}>Close</button>
      </div>
      <div className="tour-list-body">
        {FLOORS.map((floor) => (
          <section key={floor} aria-label={floor}>
            <h3>{floor}</h3>
            <ul>
              {STOPS.map((stop, i) => stop.floor === floor && (
                <li key={stop.id}>
                  <button type="button" aria-current={i === current ? "location" : undefined} onClick={() => { onChoose(i); if (small) onClose(); }}>
                    {stop.name}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  );
}

export default function CfiTour() {
  const [params, setParams] = useSearchParams();
  const at = stopIndex(params.get("stop") ?? params.get("room"));
  const stop = STOPS[at];
  const still = useMedia("(prefers-reduced-motion: reduce)");
  const small = useMedia("(max-width: 760px)");
  const [mode, setMode] = useState(() => (!canDraw() ? "none" : sparing() ? "ask" : "loading"));
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState(null);
  const [listOpen, setListOpen] = useState(false);
  const [short, setShort] = useState(false);
  const [cover, setCover] = useState([0, 0]);
  const panel = useRef(null);
  const listButton = useRef(null);
  const view = useRef(null);

  const choose = useCallback((i) => {
    const next = STOPS[Math.max(0, Math.min(STOPS.length - 1, i))];
    setParams((old) => {
      const now = new URLSearchParams(old);
      now.delete("room");
      now.set("stop", next.id);
      return now;
    }, { replace: true, preventScrollReset: true });
  }, [setParams]);
  const chooseId = useCallback((id) => choose(stopIndex(id)), [choose]);
  const jump = (i) => {
    view.current?.jumpTo(STOPS[i].id);
    choose(i);
  };

  // the browser tab says where one is
  useEffect(() => {
    const before = document.title;
    return () => { document.title = before; };
  }, []);
  useEffect(() => { document.title = `${stop.name} · 3D tour · Centre for Innovation · IIT Madras`; }, [stop]);

  // left and right go from stop to stop, as on the rest of the site
  useEffect(() => {
    const onKey = (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.(".tour-view, input, textarea, select")) return;
      if (event.key === "ArrowRight" && at < STOPS.length - 1) choose(at + 1);
      else if (event.key === "ArrowLeft" && at > 0) choose(at - 1);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [at, choose]);

  // the panel covers the lower part of the view on a phone and its lower left on a computer, so the view makes room for it
  useEffect(() => {
    const box = panel.current;
    const measure = () => {
      const { width, height } = box.getBoundingClientRect();
      const next = small ? [0, Math.round(height / 2)] : [Math.round(width * 0.3), Math.round(height * 0.08)];
      setCover((old) => (old[0] === next[0] && old[1] === next[1] ? old : next));
    };
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    measure();
    return () => watch.disconnect();
  }, [small]);

  const onProgress = useCallback((done, total) => setProgress({ done, total }), []);
  const onReady = useCallback(() => setMode("live"), []);
  const onFail = useCallback((error) => {
    console.warn("3D tour:", error);
    if (/: 404$/.test(error?.message) && reloadForNewVersion()) return;
    setMode("failed");
  }, []);
  const load = () => {
    // a fresh page also helps when the browser remembers the failure
    if (mode === "failed" && navigator.onLine !== false) {
      window.location.replace(`${window.location.pathname}?stop=${stop.id}`);
      return;
    }
    setProgress(null);
    setAttempt((n) => n + 1);
    setMode("loading");
  };
  const closeList = () => {
    setListOpen(false);
    listButton.current?.focus();
  };

  const percent = progress?.total ? Math.min(100, Math.round((progress.done / progress.total) * 100)) : 0;
  const withView = mode === "loading" || mode === "live";

  return (
    <div className="tour" data-mode={mode} data-stop={stop.id}>
      <img className="tour-still" src={stills[stop.id]} alt={withView ? "" : `Computer picture of ${stop.name}`} hidden={mode === "live"} draggable="false" />
      {withView && (
        <Guard key={attempt} onFail={onFail}>
          <Suspense fallback={null}>
            <View ref={view} stop={stop.id} stops={STOPS} still={still} cover={cover} onProgress={onProgress} onReady={onReady} onFail={onFail} onChoose={chooseId} />
          </Suspense>
        </Guard>
      )}

      <header className="tour-top">
        <Link className="tour-button" to="/"><Arrow back />Centre for Innovation</Link>
        <button type="button" className="tour-button" ref={listButton} aria-expanded={listOpen} onClick={() => setListOpen((open) => !open)}>All stops</button>
      </header>
      {listOpen && <StopList current={at} onChoose={jump} onClose={closeList} small={small} />}

      <section className="tour-panel" aria-label="This stop" ref={panel}>
        <div className="tour-panel-head">
          <div>
            <p className="tour-where">{stop.floor}, stop {at + 1} of {STOPS.length}</p>
            <h1>{stop.name}</h1>
          </div>
          {small && <button type="button" className="tour-button" aria-expanded={!short} aria-controls="tour-text" onClick={() => setShort((s) => !s)}>{short ? "More" : "Less"}</button>}
        </div>
        <div id="tour-text" className="tour-text" hidden={small && short}>
          <p>{stop.text}</p>
          <ul className="tour-links">
            {stop.links.map((link) => <li key={link.to}><Link to={link.to}>{link.label}</Link></li>)}
          </ul>
        </div>
        {mode === "loading" && (
          <div className="tour-loading">
            <p id="tour-loading">Loading the 3D view, {percent}%</p>
            <progress max="100" value={percent} aria-labelledby="tour-loading" />
          </div>
        )}
        {mode === "none" && <p className="tour-note">This browser cannot show the 3D view, so the tour uses still pictures.</p>}
        {(mode === "failed" || mode === "ask") && (
          <div className="tour-note">
            <p>{mode === "ask" ? "Your browser saves data, so the tour shows still pictures. The 3D view is about 15 MB." : "The 3D view did not load, so the tour shows still pictures."}</p>
            <button type="button" className="tour-button" onClick={load}>{mode === "ask" ? "Load the 3D view" : "Try again"}</button>
          </div>
        )}
        <div className="tour-steps">
          <button type="button" className="tour-button" disabled={at === 0} onClick={() => choose(at - 1)}><Arrow back />Previous</button>
          <button type="button" className="tour-button tour-next" disabled={at === STOPS.length - 1} onClick={() => choose(at + 1)}>
            <span>{at < STOPS.length - 1 ? <><span className={STOPS[at + 1].name.length > 16 ? "tour-spoken" : undefined}>Next: </span>{STOPS[at + 1].name}</> : "Last stop"}</span><Arrow />
          </button>
        </div>
      </section>
      <p className="tour-spoken" role="status">{mode === "live" ? `${stop.name}. ${stop.text}` : ""}</p>
    </div>
  );
}
