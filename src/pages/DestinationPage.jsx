import { Link } from "react-router-dom";
import FloorLocationCard from "../components/FloorLocationCard";
import "./DestinationPage.css";

const routeLabels = {
  "/teams/Abhiyaan": { title: "Abhiyaan", eyebrow: "Ground floor" },
  "/wall-of-fame": { title: "Wall of Fame", eyebrow: "Ground floor" },
  "/events": { title: "Events", eyebrow: "Across CFI" },
};

function DestinationPage({ destination, destinations }) {
  const relatedPlaces = destination.related
    .map((path) => {
      const club = destinations.find((item) => item.path === path);
      return club || (routeLabels[path] ? { path, ...routeLabels[path] } : null);
    })
    .filter(Boolean);

  return (
    <>
    <main className="destination-page">
      <div className="destination-page-inner">
        <header className="destination-header">
          <Link className="destination-brand" to="/" aria-label="Centre for Innovation home">
            <span className="destination-brand-mark">CΦ</span>
            <span>Centre for Innovation<small>IIT Madras</small></span>
          </Link>
          <div className="destination-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">CFI</Link><span aria-hidden="true">/</span><span>{destination.floor}</span>
          </div>
        </header>

        <section className="destination-hero" aria-labelledby="destination-title">
          <div className="destination-copy">
            <p className="destination-kicker"><span /> {destination.floor} · CFI SPACE</p>
            <h1 id="destination-title">{destination.title}</h1>
            <p className="destination-category">{destination.category}</p>
            <p className="destination-description">{destination.intro}</p>
            <div className="destination-actions">
              <a className="destination-primary-action" href="#explore-more">Explore this space <span aria-hidden="true">↓</span></a>
              <Link className="destination-text-action" to="/">Back to the CFI map <span aria-hidden="true">↗</span></Link>
            </div>
          </div>

          <div className="destination-art" aria-hidden="true">
            <div className="destination-art-grid" />
            <div className="destination-art-orbit destination-art-orbit-one" />
            <div className="destination-art-orbit destination-art-orbit-two" />
            <span className="destination-art-symbol">{destination.symbol}</span>
            <span className="destination-art-caption">{destination.title}<small>IDEAS IN MOTION</small></span>
            <span className="destination-art-index">CFI / {destination.floor.toUpperCase()}</span>
          </div>
        </section>

        <section className="destination-focus" aria-labelledby="destination-focus-title">
          <div className="destination-section-heading">
            <p className="destination-section-kicker">A PLACE TO START</p>
            <h2 id="destination-focus-title">What you’ll find here</h2>
          </div>
          <p className="destination-focus-intro">Explore the ideas and areas that shape {destination.title}.</p>
          <div className="destination-focus-grid">
            {destination.focus.map((item, index) => (
              <article className="destination-focus-card" key={item}>
                <span className="destination-focus-number">0{index + 1}</span>
                <h3>{item}</h3>
                <span className="destination-focus-arrow" aria-hidden="true">↗</span>
              </article>
            ))}
          </div>
        </section>

        <section className="destination-related" id="explore-more" aria-labelledby="destination-related-title">
          <div className="destination-related-heading">
            <div>
              <p className="destination-section-kicker">KEEP EXPLORING</p>
              <h2 id="destination-related-title">More from CFI</h2>
            </div>
            <Link to="/" className="destination-all-spaces">View the CFI map <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="destination-related-grid">
            {relatedPlaces.map((place, index) => (
              <Link className="destination-related-card" to={place.path} key={place.path}>
                <span className="destination-related-index">0{index + 1} / {place.floor || place.eyebrow}</span>
                <strong>{place.title}</strong>
                <span className="destination-related-arrow" aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        </section>

        <footer className="destination-footer">
          <span>Centre for Innovation · IIT Madras</span>
          <Link to="/">Return to CFI <span aria-hidden="true">↗</span></Link>
        </footer>
      </div>
    </main>
    {destination.path !== "/donor-wall" && <FloorLocationCard name={destination.title} floor={destination.floor} subtitle={destination.category} accent={destination.title === "Donor Wall" ? "#d8b878" : undefined} />}
    </>
  );
}

export default DestinationPage;
