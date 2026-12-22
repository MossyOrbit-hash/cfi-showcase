import { Link } from "react-router-dom";
import events from "../data/events";
import mediaItems from "../data/mediaItems";
import { NextChapter } from "../components/Editorial";
import { snapshots } from "../data/snapshots";
import "./Events.css";

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kolkata",
});

function EventRow({ event, past }) {
  return <article className="story-row">
    <div className="story-date">
      <time dateTime={event.startAt}>{dateFormat.format(new Date(event.startAt))} IST</time>
      <small>{event.type}</small>
    </div>
    <div>
      <h3>{event.title}</h3>
      <p>{event.location}</p>
      <p>{event.description}</p>
      {!past && event.registrationUrl && <a href={event.registrationUrl} target="_blank" rel="noreferrer">Event details ↗</a>}
    </div>
  </article>;
}

export default function Events() {
  const now = new Date();
  const sorted = [...events].sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
  const upcoming = sorted.filter(event => Date.parse(event.endAt || event.startAt) >= now);
  const past = sorted.filter(event => Date.parse(event.endAt || event.startAt) < now).reverse();
  const recaps = mediaItems.filter(item => item.category === "Events").sort((a,b) => b.year - a.year);
  return (
    <main className="editorial events-view">
      <header className="editorial-cover">
        <img src={snapshots[0].image} alt={snapshots[0].alt} />
        <div>
          <small>Centre for Innovation &nbsp; / &nbsp; IIT Madras</small>
          <h1>Events at CFI</h1>
          <p>See what IIT Madras students are building at Delta Expo, club sessions and project demonstrations.</p>
          <Link to="/tour">Tour the Centre for Innovation →</Link>
        </div>
      </header>
      <section className="archive">
        <div className="events-calendar">
          <h2>Upcoming events</h2>
          {!upcoming.length && <p>There are no confirmed dates yet. We’ll post new dates here.</p>}
        </div>
        {upcoming.map(event => <EventRow event={event} key={event.id} />)}
        <h2 id="programmes">Programmes</h2>
        <article className="story-row programme-row">
          <div className="story-date"><small>Summer school</small></div>
          <div>
            <h3>CFI Summer School</h3>
            <p>Learn a technical skill through sessions led by CFI clubs.</p>
            <a href="https://cfi.iitm.ac.in/summer-school">Browse Summer School sessions ↗</a>
          </div>
        </article>
        <article className="story-row programme-row">
          <div className="story-date"><small>Student innovation</small></div>
          <div>
            <h3>Student Innovation Program</h3>
            <p>Explore earlier project tracks and club opportunities in the programme archive.</p>
            <a href="https://cfi.iitm.ac.in/discourse/">Open the Student Innovation Program archive ↗</a>
          </div>
        </article>
        <h2>Past events</h2>
        {past.map(event => <EventRow event={event} key={event.id} past />)}
        {recaps.map(item => <article key={item.id} className="story-row">
          <time>{item.year}</time>
          <div><h3>{item.eventName || item.title}</h3><p>{item.summary}</p>
            <Link to={"/media#" + item.id}>Explore in Media →</Link>
          </div>
        </article>)}
      </section>
      <NextChapter title="See the projects between events." to="/media" action="Watch student films" />
    </main>
  );
}
