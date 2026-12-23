import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { publicImage } from "../data/publicImage";
import mediaItems from "../data/mediaItems";
import { snapshots } from "../data/snapshots";
import FeatureShow from "../components/FeatureShow";
import FilmShelf from "../components/FilmShelf";
import { Filters, MeetLink, NextChapter } from "../components/Editorial";
import "./MediaHub.css";

const filters = ["All stories", "Recent", "Events", "Projects", "Achievements"];
const stories = [...mediaItems].sort((a, b) => b.year - a.year);

export default function MediaHub() {
  const [active, setActive] = useState(filters[0]);
  const { hash } = useLocation();
  const navigate = useNavigate();
  const filter = hash ? filters[0] : active;
  const visible = stories.filter(item => filter === filters[0] || item.category === filter ||
    (filter === "Recent" && item.year >= new Date().getFullYear() - 2));

  useEffect(() => {
    if (!hash) return;
    const frame = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [hash]);

  return (
    <main className="editorial media-page">
      <FeatureShow media />
      <FilmShelf />
      <section className="archive">
        <header className="archive-heading">
          <h2>Stories from CFI</h2>
          <Filters label="Filter stories" options={filters} value={filter} onChange={option => {
            setActive(option);
            if (hash) navigate("/media", { replace: true });
          }} />
        </header>
        <div aria-live="polite">
          {visible.map(item => <article key={item.id} id={item.id} className="story-row">
            <div className="story-date"><time>{item.year}</time><small>{item.category}</small></div>
            <div>
              <h3>{item.title}</h3>
              <p>{item.summary}</p>
              {item.image && <img className="report-photo" loading="lazy" src={publicImage(item.image)} alt={item.alt} />}
              <div className="story-links">
                {item.path && <MeetLink path={item.path}>Meet the team</MeetLink>}
              </div>
            </div>
          </article>)}
          {!visible.length && <p>No stories in this selection yet.</p>}
        </div>
      </section>
      <section className="archive">
        <h2>CFI in photographs</h2>
        <div className="home-snapshots">{snapshots.map(photo => <figure key={photo.caption}>
          <img src={photo.image} alt={photo.alt} loading="lazy" /><figcaption>{photo.caption} · IIT Madras</figcaption>
        </figure>)}</div>
      </section>
      <NextChapter title="Where did the projects go next?" to="/wall-of-fame" action="Visit the Wall of Fame" />
    </main>
  );
}
