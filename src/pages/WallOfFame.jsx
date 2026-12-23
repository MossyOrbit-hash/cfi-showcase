import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { buildAchievementList } from "../data/achievements";
import { supportPath } from "../data/giving";
import { publicImage } from "../data/publicImage";
import { Filters, MeetLink, NextChapter } from "../components/Editorial";
import "./WallOfFame.css";

const filters = ["All", "Competition Teams", "Clubs"];
const INTERVAL = 6500;

const featured = [
  {
    id: "avishkar-ghc-2026",
    image: "/uploads/legacy/team-avishkar-pod5.webp",
    alt: "Avishkar’s Hyperloop pod on display outside the workshop",
    action: "Meet Avishkar",
    support: "Support the next pod",
  },
  {
    id: "agnirath-2026",
    image: "/uploads/legacy/sasol-finish.webp",
    alt: "AgniRath at the Sasol Solar Challenge in South Africa",
    action: "Meet Agnirath",
    support: "Support the next solar car",
  },
  {
    id: "chetak-spaceport-2023",
    image: "/uploads/legacy/team-abhyuday-1.webp",
    alt: "Team Abhyuday with their rocket",
    action: "Meet Abhyuday",
    support: "Support student projects",
  },
  {
    id: "raftaar-formula-bharat-2023",
    image: "/uploads/legacy/team-raftaar-4.webp",
    alt: "Raftar’s Formula Student car driving between cones",
    action: "Meet Raftar",
    support: "Support the next race car",
  },
  {
    id: "avishkar-ehw-2022",
    image: "/uploads/legacy/team-avishkar-ehw.webp",
    alt: "Avishkar team members with their pod at European Hyperloop Week",
    action: "Meet Avishkar",
    support: "Support the next pod",
  },
  {
    id: "abhiyaan-igvc-2019",
    image: "/uploads/legacy/team-abhiyaan-1.webp",
    alt: "Abhiyaan’s autonomous vehicle with its IGVC trophies",
    action: "Meet Abhiyaan",
    support: "Support student projects",
  },
];

export default function WallOfFame({ clubs = [] }) {
  const [category, setCategory] = useState(filters[0]);
  const [year, setYear] = useState("All years");
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const achievements = buildAchievementList(clubs);
  const filtered = achievements.filter(item => category === "All" || category === item.category);
  const slides = featured
    .map(item => ({ ...item, achievement: achievements.find(entry => entry.id === item.id) }))
    .filter(item => item.achievement);
  const slide = slides[active % slides.length];
  const running = !paused && !reduced && slides.length > 1;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setTimeout(() => setActive(current => (current + 1) % slides.length), INTERVAL);
    return () => window.clearTimeout(timer);
  }, [active, running, slides.length]);

  function step(direction) {
    setActive(current => (current + direction + slides.length) % slides.length);
  }

  const groups = new Map();
  for (const item of filtered) {
    const label = String(item.year || "Other milestones");
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(item);
  }

  return (
    <main className="editorial honours">
      <header className="editorial-cover wof-cover">
        {slides.map((item, position) => (
          <img
            key={item.id}
            src={publicImage(item.image)}
            alt={position === active % slides.length ? item.alt : ""}
            className={position === active % slides.length ? "is-active" : ""}
            aria-hidden={position === active % slides.length ? undefined : "true"}
          />
        ))}
        {slide && (
          <div className="wof-cover-copy">
            <small>Centre for Innovation &nbsp; / &nbsp; IIT Madras &nbsp; · &nbsp; {slide.achievement.team} &nbsp; · &nbsp; {slide.achievement.year}</small>
            <h1>Wall of Fame</h1>
            <p className="wof-feature-title" aria-live={running ? "off" : "polite"}>{slide.achievement.title}</p>
            <p>{slide.achievement.description}</p>
            <div className="story-links">
              <MeetLink path={slide.achievement.path}>{slide.action}</MeetLink>
              <Link to={supportPath(slide.achievement.path)}>{slide.support} →</Link>
            </div>
            <div className="wof-controls">
              <div className="wof-buttons">
                <button type="button" onClick={() => step(-1)} aria-label="Previous featured achievement">←</button>
                <button type="button" onClick={() => step(1)} aria-label="Next featured achievement">→</button>
                {!reduced && (
                  <button type="button" className="wof-play" onClick={() => setPaused(value => !value)}
                    aria-label={paused ? "Play featured achievements" : "Pause featured achievements"}>
                    {paused ? "Play" : "Pause"}
                  </button>
                )}
              </div>
              <div className="wof-dots" aria-label="Featured achievements">
                {slides.map((item, position) => (
                  <button key={item.id} type="button"
                    aria-label={`Show ${item.achievement.team}: ${item.achievement.title}`}
                    aria-current={position === active % slides.length ? "true" : undefined}
                    onClick={() => setActive(position)} />
                ))}
              </div>
            </div>
          </div>
        )}
      </header>
      <section className="archive" aria-label="Achievements by year">
        <div className="archive-heading">
          <Filters label="Filter achievements" options={filters} value={category}
            onChange={option => { setCategory(option); setYear("All years"); }} />
          <select aria-label="Filter by year" value={year} onChange={event => setYear(event.target.value)}>
            <option>All years</option>
            {[...groups.keys()].map(label => <option key={label}>{label}</option>)}
          </select>
        </div>
        <div aria-live="polite">
          {[...groups].map(([label, items]) => (year === "All years" || year === label) &&
            <section className="honour-year" key={label}>
              <h2>{label}</h2>
              <div>
                {items.map(item => <article key={item.id}>
                  <div>
                    <h3><MeetLink path={item.path}>{item.team}</MeetLink></h3>
                  </div>
                  <p>{item.description}</p>
                </article>)}
              </div>
            </section>)}
          {!filtered.length && <p>No entries for this selection yet.</p>}
        </div>
      </section>
      <NextChapter title="What could the next team build?" to="/donor-wall" action="Support student projects" />
    </main>
  );
}
