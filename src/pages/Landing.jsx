import { Link, useOutletContext } from "react-router-dom";
import { buildAchievementList } from "../data/achievements";
import { films } from "../data/films";
import { rooms, teams, tourPath } from "../data/workspaces";
import { snapshots } from "../data/snapshots";
import FeatureShow from "../components/FeatureShow";
import { partnershipEmail } from "../components/SiteFooter";
import "./Landing.css";

const highlights = ["agnirath-2026", "avishkar-ghc-2026", "chetak-spaceport-2023"];

function ChapterLink({ question, to, action }) {
  return <div className="home-chapter"><p>{question}</p><Link className="cfi-button" to={to}>{action} →</Link></div>;
}

export default function Landing() {
  const { clubs } = useOutletContext();
  const achievements = buildAchievementList(clubs);
  const floorStops = [rooms[0], ...rooms.filter(room => room.floor)];

  return <main className="cfi-home">
    <FeatureShow />
    <section className="home-section home-campus" id="inside-cfi">
      <p className="home-label">{clubs.length} clubs · {teams.length} competition teams</p>
      <h2>Inside CFI</h2>
      <p>Founded in 2008, CFI brings students from different disciplines together around shared equipment and ambitious projects. A club can introduce a skill in one semester and help a competition team put it to work the next.</p>
      <p>Some projects go on to become companies. The CFI community includes the founders of GalaxEye and Tvasta, which took student work into satellite imaging and construction technology.</p>
      <div className="home-floors">
        {floorStops.map((room, index) => <Link key={room.title} to={tourPath(room.floor)}>
          <img src={index === 0 ? import.meta.env.BASE_URL + "uploads/legacy/cfi-building.webp" : room.image} alt="" loading="lazy" /><span><strong>{room.floor || "Ground floor"}</strong><small>{["Competition teams", "Design and fabrication", "Robotics, computing and more"][index]}</small><span className="cfi-text-link">Tour this floor →</span></span>
        </Link>)}
      </div>
    </section>

    <section className="home-section home-results">
      <h2>On the world stage</h2>
      <div className="home-milestones">
        {highlights.map(id => {
          const item = achievements.find(result => result.id === id);
          return <Link key={id} to={item.path}>
            <small>{item.team} · {item.year}</small><strong>{item.title}</strong><p>{item.description}</p>
            <span className="cfi-text-link">Meet the team →</span>
          </Link>;
        })}
      </div>
      <ChapterLink question="What else have IIT Madras teams achieved?" to="/wall-of-fame" action="Visit the Wall of Fame" />
    </section>

    <section className="home-section home-build">
      <div>
        <h2>What goes into a working prototype?</h2>
        <p>Watch a driverless shuttle navigate campus, follow a sounding rocket during flight, or hear the Anveshak team describe its planetary rover. The films show the tests and decisions behind the results.</p>
        <ChapterLink question="Want to see the projects in motion?" to="/media#project-films" action="Browse the project films" />
      </div>
      <figure className="home-project-film">
        <video src={films[2].video} poster={films[2].poster} controls preload="none" playsInline aria-label={films[2].name} />
        <figcaption>{films[2].name}</figcaption>
      </figure>
    </section>

    <section className="home-section home-events">
      <h2>When CFI opens its doors</h2>
      <p>In March 2026, CFI Open House grew into Delta Expo. At IIT Madras’s KV Ground, visitors could watch student teams demonstrate their prototypes, meet founders from Nirmaan and ask how an idea makes its way from a club project to a company.</p>
      <div className="home-snapshots">
        {snapshots.slice(0, 2).map(photo => <figure key={photo.caption}><img src={photo.image} alt={photo.alt} loading="lazy" /><figcaption>{photo.caption} · IIT Madras</figcaption></figure>)}
      </div>
      <ChapterLink question="When can you meet the teams and see their work?" to="/events" action="Explore events and programmes" />
    </section>

    <section className="home-section home-support">
      <div><h2>What could we build together?</h2>
        <p>Funding can pay for the next fabrication run, field trial or competition entry. If you have equipment, technical expertise or a problem you want to tackle with a team, bring us a proposal.</p></div>
      <div className="home-actions">
        <Link className="cfi-button primary" to="/donor-wall">Explore funding opportunities →</Link>
        <a className="cfi-button" href={partnershipEmail}>Discuss a partnership ↗</a>
      </div>
    </section>
  </main>;
}
