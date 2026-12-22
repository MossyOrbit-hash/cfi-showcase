import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { films } from "../data/films";
import { supportPath } from "../data/giving";

export default function FilmShelf() {
  const [film, setFilm] = useState(null);
  const shelf = useRef(null);
  const dialog = useRef(null);

  function scroll(direction) {
    const row = shelf.current;
    row.scrollBy({ left: direction * (row.firstElementChild.offsetWidth + 20) });
  }

  return <section id="project-films" className="archive film-shelf">
    <div className="archive-heading">
      <h2>Student films</h2>
      <div>
        <button onClick={() => scroll(-1)} aria-label="Scroll films left">←</button>
        <button onClick={() => scroll(1)} aria-label="Scroll films right">→</button>
      </div>
    </div>
    <div ref={shelf} className="film-strip">
      {films.map(item => <button key={item.path} aria-haspopup="dialog" onClick={() => {
        setFilm(item);
        dialog.current.showModal();
      }}>
        <span className="film-still">
          <img src={item.poster} loading="lazy" alt="" />
          <span aria-hidden="true">▶</span>
          <time>{item.duration}</time>
        </span>
        <small>{item.team}</small>
        <strong>{item.name}</strong>
      </button>)}
    </div>
    <dialog className="film-player" ref={dialog} aria-labelledby="film-title"
      onClose={() => setFilm(null)} onClick={event => {
        if (event.target === dialog.current) dialog.current.close();
      }}>
      <div>
        <div className="player-heading">
          <h3 id="film-title">{film?.name}</h3>
          <button aria-label="Close film" onClick={() => dialog.current.close()}>×</button>
        </div>
        {film && <>
          <video src={film.video} controls autoPlay playsInline aria-label={film.name} />
          <p>{film.summary}</p>
          <div className="story-links">
            <Link to={film.path}>{film.team === "CFI" ? "Explore events" : "Meet " + film.team} →</Link>
            <Link to={supportPath(film.path)}>Support projects →</Link>
          </div>
        </>}
      </div>
    </dialog>
  </section>;
}
