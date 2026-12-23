import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { publicImage } from "../data/publicImage";
import { snapshots } from "../data/snapshots";
import "./FeatureShow.css";

const highlights = [
  ["sasol-team", "AgniRath", "India’s first international solar racing podium. Third in the Challenger class at South Africa’s 2026 Sasol Solar Challenge.", "Follow the race", "/media#agnirath-2026"],
  ["team-anveshak-6", "Anveshak", "A planetary rover crosses the desert during field testing.", "Explore the rover team", "/teams/Anveshak"],
  ["team-raftaar-4", "Raftar", "A podium finish for the team’s first electric car at Formula Bharat 2023.", "Meet Raftar", "/teams/Raftar"],
  ["team-avishkar-ehw", "Avishkar Hyperloop", "First place for pod demonstration at the 2026 Global Hyperloop Competition.", "See the results", "/wall-of-fame"],
  [snapshots[0].image, "Sahaay", "From the Most Innovations Award at Open House 2025 to Best Club at Delta Expo 2026.", "Meet Sahaay", "/clubs/sahaay"],
  [snapshots[1].image, "Open House 2025", "Nearly 1,000 students. Sixty innovations on display at IIT Madras.", "See the event", "/media#open-house-2025"],
  ["team-abhiyaan-2", "Abhiyaan", "BOLT takes the idea of a driverless shuttle onto campus roads.", "Watch the films", "/media#project-films"],
  ["club-aero-field", "Aero Club", "Students take their aircraft from the design table to the flying field.", "Meet Aero Club", "/clubs/aero"],
  ["club-horizon-antenna", "Horizon", "A student antenna project turns a patch of campus into a listening post for the sky.", "Explore Horizon", "/clubs/horizon"],
  ["club-envisage-waterfall", "Envisage", "At Shaastra, students turned falling water into a three-dimensional display.", "Explore the exhibits", "/clubs/envisage"],
  ["team-abhyuday-1", "Abhyuday", "CHETAK-1 climbed to nearly 10,000 feet at the Spaceport America Cup.", "Meet the rocket team", "/teams/Abhyuday"],
].map(([photo, name, description, action, to]) => ({
  photo: photo.includes("/") ? photo : publicImage("/uploads/legacy/" + photo + ".webp"),
  name, description, action, to,
}));

const homeHighlights = highlights.slice(0, 8);

export default function FeatureShow({ media = false }) {
  const features = media ? highlights : homeHighlights;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const slide = features[index];

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => { if (query.matches) setPlaying(false); };
    query.addEventListener("change", stop);
    return () => query.removeEventListener("change", stop);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      if (!document.hidden && !document.querySelector("dialog[open]")) {
        setIndex(current => (current + 1) % features.length);
      }
    }, 7500);
    return () => window.clearInterval(timer);
  }, [playing, features.length]);

  function step(amount) {
    setPlaying(false);
    setIndex(current => (current + amount + features.length) % features.length);
  }

  return <header className="feature-show" aria-roledescription="carousel" aria-label="CFI highlights">
    <img key={slide.photo} className="feature-photo" src={slide.photo} alt={index === 0 ? "AgniRath with Aagneya at the Sasol Solar Challenge in South Africa" : ""} fetchPriority="high" />
    {playing && <img hidden fetchPriority="low" alt="" src={features[(index + 1) % features.length].photo} />}
    <div className="feature-content">
      <div className="feature-heading">
        <span>Indian Institute of Technology Madras</span>
        <h1>{media ? "Media" : "Centre for Innovation"}</h1>
      </div>
      <div className="feature-caption" aria-live={playing ? "off" : "polite"}>
        <p><strong>{slide.name}</strong> {slide.description}</p>
        <Link to={slide.to} onFocus={() => setPlaying(false)}>{slide.action} →</Link>
      </div>
      <div className="feature-tools">
        <div className="feature-nav">
          {media ? <Link to="/media#project-films">Browse films ↓</Link> : <Link to="/tour">Take the virtual tour →</Link>}
        </div>
        <div className="feature-controls">
          <span>{index + 1} / {features.length}</span>
          <button type="button" aria-label="Previous highlight" onClick={() => step(-1)}>←</button>
          <button type="button" aria-label={playing ? "Pause highlights" : "Play highlights"} onClick={() => setPlaying(!playing)}>{playing ? "Ⅱ" : "▶"}</button>
          <button type="button" aria-label="Next highlight" onClick={() => step(1)}>→</button>
        </div>
      </div>
    </div>
  </header>;
}
