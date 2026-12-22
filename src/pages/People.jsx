import { publicImage } from "../data/publicImage";
import { buildClubHeads, buildTeamHeads, cfiHead, directoryAnchor } from "../data/people";
import DirectoryLinks from "../components/DirectoryLinks";
import MemberStrip from "../components/MemberStrip";
import { NextChapter } from "../components/Editorial";
import "./People.css";

function GroupCard({ group }) {
  const heads = group.heads || [];
  return (
    <article className="people-card" id={directoryAnchor(group.title)}>
      <div className="people-card-body">
        <header className="people-group-heading">
          <div>
            {group.role && <small>{group.role}</small>}
            <h3>{group.title}</h3>
            {group.category && <p>{group.category}</p>}
          </div>
          <span className="people-count" aria-label={`${heads.length} listed ${heads.length === 1 ? "person" : "people"}`}>
            {String(heads.length).padStart(2, "0")}
          </span>
        </header>
        {heads.length > 0 ? (
          <MemberStrip title={group.title} heads={heads} />
        ) : (
          <p className="people-empty">Profiles are being added.</p>
        )}
        {(group.email || group.website?.url || group.path && group.path !== "/") && (
          <div className="people-links">
            <DirectoryLinks email={group.email} website={group.website} profileTo={group.path !== "/" ? group.path : undefined} />
          </div>
        )}
      </div>
    </article>
  );
}

export default function People({ clubs = [] }) {
  const teamHeads = buildTeamHeads();
  const clubHeads = buildClubHeads(clubs);
  return (
    <main className="editorial people-view">
      <header className="editorial-cover people-cover">
        <img src={publicImage("/uploads/legacy/cfi-building.webp")} alt="The Sudha and Shankar Innovation Hub at IIT Madras" />
        <div>
          <small>Centre for Innovation &nbsp; / &nbsp; IIT Madras</small>
          <h1>CFI Directory</h1>
          <p>Meet the people behind CFI’s teams and clubs, and explore the roles that bring their work together.</p>
        </div>
      </header>

      <section className="archive people-section" aria-labelledby="cfi-head">
        <p className="people-label">Leadership</p>
        <h2 id="cfi-head">CFI Head</h2>
        <div className="people-grid people-grid-single">
          <GroupCard group={cfiHead} />
        </div>
      </section>

      <section className="archive people-section" aria-labelledby="team-heads">
        <p className="people-label">Competition Teams</p>
        <h2 id="team-heads">Team directory</h2>
        <div className="people-grid">
          {teamHeads.map(group => <GroupCard key={group.title} group={group} />)}
        </div>
      </section>

      <section className="archive people-section" aria-labelledby="club-heads">
        <p className="people-label">Clubs</p>
        <h2 id="club-heads">Club directory</h2>
        <div className="people-grid">
          {clubHeads.map(group => <GroupCard key={group.title} group={group} />)}
        </div>
      </section>

      <NextChapter title="Find your place at CFI." to="/tour" action="Take the virtual tour" />
    </main>
  );
}
