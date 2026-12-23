import { Link } from "react-router-dom";
import mediaItems from "../data/mediaItems";
import "./HeadlinesTicker.css";

function HeadlinesTicker() {
  return (
    <div className="headlines-ticker" aria-label="CFI headlines">
      <span className="headlines-ticker-label">CFI HEADLINES</span>
      <span className="headlines-ticker-sr-only">Published highlights: {mediaItems.map((item) => item.title).join(". ")}</span>
      <div className="headlines-ticker-window">
        <div className="headlines-ticker-track">
          {[0, 1].map((copy) => (
            <span className="headlines-ticker-group" key={copy} aria-hidden={copy === 1 ? "true" : undefined}>
              {mediaItems.map((item) => (
                <Link key={`${copy}-${item.id}`} to={`/media#${item.id}`} tabIndex={copy === 1 ? -1 : undefined}>
                  <span className="headlines-ticker-dot" />{item.title} · {item.year}
                </Link>
              ))}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default HeadlinesTicker;
