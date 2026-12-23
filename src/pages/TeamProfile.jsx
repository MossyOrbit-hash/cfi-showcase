import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";
import DirectoryLinks from "../components/DirectoryLinks";
import MemberStrip from "../components/MemberStrip";
import { films } from "../data/films";
import { publicImage } from "../data/publicImage";
import { supportPath } from "../data/giving";
import { projectPhoto } from "../data/projectPhotos";
import { profileFeatures } from "../data/profileFeatures";
import { profileStories } from "../data/profileStories";
import { directoryAnchor, groupHeads } from "../data/people";
import { clubPhoto, clubScene, tourPath } from "../data/workspaces";
import "./Landing.css";

function PhotoGallery({ images, title }) {
  const viewer = useRef(null);
  const [index, setIndex] = useState(0);
  const move = step => setIndex(i => (i + step + images.length) % images.length);
  return <section className="profile-section">
    <h2>Gallery</h2>
    <div className="profile-gallery">
      {images.map((image, i) => <button key={image} type="button" aria-haspopup="dialog"
        aria-label={`Enlarge ${title} photo ${i + 1}`} onClick={() => {
          setIndex(i);
          viewer.current.showModal();
        }}>
        <img src={publicImage(image)} alt="" loading="lazy" />
      </button>)}
    </div>
    <dialog className="profile-viewer" ref={viewer} aria-label={title + " gallery"}
      onClick={event => { if (event.target === viewer.current) viewer.current.close(); }}
      onKeyDown={event => {
        if (event.key === "ArrowRight") move(1);
        if (event.key === "ArrowLeft") move(-1);
      }}>
      <div>
        <span aria-live="polite">{title} · {index + 1} / {images.length}</span>
        {images.length > 1 && <>
          <button aria-label="Previous photo" onClick={() => move(-1)}>←</button>
          <button aria-label="Next photo" onClick={() => move(1)}>→</button>
        </>}
        <button aria-label="Close gallery" onClick={() => viewer.current.close()}>×</button>
      </div>
      <img src={publicImage(images[index])} alt={`${title} photo ${index + 1}`} loading="lazy" />
    </dialog>
  </section>;
}

function Project({ item }) {
  if (typeof item !== "string") return <><h3>{item.name}</h3>{item.description}</>;
  const parts = item.match(/^(.{2,58}?)(?: [—-] |: )(.+)$/);
  return parts ? <><h3>{parts[1]}</h3>{parts[2]}</> : item;
}

function ProfileSection({ title, entries = [], image, kind, pictures = [], className = "" }) {
  if (!entries.length && !image) return null;
  return (
    <section className={`profile-index ${kind} ${className}`}>
      <div>
        <h2>{title}</h2>
        {image && <img src={publicImage(image)} alt="" loading="lazy" />}
      </div>
      {!!entries.length && <ul>{entries.map((item, index) => (
        <li key={index}>
          {kind === "projects" && <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>}
          <div><Project item={item} /></div>
          {pictures[index] && <img alt="" loading="lazy" src={publicImage(pictures[index])} />}
        </li>
      ))}</ul>}
    </section>
  );
}

export default function TeamProfile({ profile, space, related = [] }) {
  const film = films.find(item => item.path === space.path);
  const support = supportPath(space.path);
  const tour = tourPath(space.title);
  const key = space.path.split("/").at(-1).toLowerCase();
  const story = profileStories[key];
  const feature = profileFeatures[key];
  const group = space.floor ? clubPhoto(profile) : profile.groupPhoto;
  const photo = feature?.photo
    ? (feature.photo.startsWith("/") ? feature.photo : "/uploads/legacy/" + feature.photo + ".webp")
    : group;
  const legacy = image => image?.startsWith("/uploads/legacy/");
  const pictures = (profile.projects || []).map(item => projectPhoto(key, item));
  const gallery = [...new Set([group || profile.groupPhoto, ...(profile.gallery || []),
    ...[profile.projectImage, profile.achievementImage].filter(legacy),
  ])].filter(image => image && (key === "aero" || (image !== photo && !pictures.includes(image))) && !/legacy\/(?:clubs-workspace|terrace-workspace|club-(?:ai|math|sahaay|cysec)-.*)\.webp$/.test(image));
  const illustration = !photo && space.floor && clubScene(space);
  const email = profile.contactEmail || profile.email;
  const members = groupHeads[space.title] || [];
  return (
    <main className="cfi-profile">
      <header className="profile-header">
        <div>
          <Link className="cfi-text-link" to={tour}>← CFI tour</Link>
          <p className="home-label">{space.floor ? "CFI club" : "CFI competition team"} · {space.category}</p>
          <h1>{space.title}</h1>
          <p>{profile.intro || profile.description}</p>
          <div className="home-actions">
            {support.includes("?") && <Link className="cfi-button primary" to={support}>Support {space.title} →</Link>}
            <a className="cfi-button" href={"mailto:" + (email || "cfi@smail.iitm.ac.in")}>{email ? "Contact " + space.title : "Contact CFI"}</a>
          </div>
        </div>
        <BrandLogo name={space.title} image={profile.logoImage} variant="heading" />
      </header>
      {story && <section className="profile-section profile-story">
        <div>
          <h2>{story[0]}</h2>
          <p>{feature?.lead || story[1]}</p>
        </div>
      </section>}
      {feature && <article className="profile-chapter">
        {illustration && <figure><img src={illustration} alt="" loading="lazy" /></figure>}
        {photo && <figure>
          <img src={publicImage(photo)} alt={feature.caption || space.title} loading="lazy" />
          {feature.caption && <figcaption>{feature.caption}</figcaption>}
        </figure>}
        <div>
          <h2>{feature.heading}</h2>
          <p>{feature.body}</p>
          <p>{feature.closing}</p>
        </div>
      </article>}
      <div className="profile-content">
        <ProfileSection kind="projects" className={profile.research?.length ? "ai-projects" : ""} title="Projects" entries={profile.projects} pictures={pictures} image={!legacy(profile.projectImage) && profile.projectImage} />
        {profile.research?.length ? <div className="profile-ai-outcomes">
          <ProfileSection kind="results" title="Achievements" entries={[...(profile.achievements || []), ...(profile.competitions || [])]} image={!legacy(profile.achievementImage) && profile.achievementImage} />
          <ProfileSection kind="research" title="Research" entries={profile.research} />
        </div> : <ProfileSection kind="results" title="Achievements" entries={[...(profile.achievements || []), ...(profile.competitions || [])]} image={!legacy(profile.achievementImage) && profile.achievementImage} />}
        <div className="profile-practice">
          <ProfileSection kind="fields" title="Areas of work" entries={profile.focus || profile.whatWeDo} />
          <ProfileSection kind="activities" title="Activities" entries={profile.activities} />
        </div>
        {film && <section className="profile-section"><h2>{film.name}</h2>
          <video src={film.video} poster={film.poster} controls playsInline preload="none" aria-label={film.name} />
        </section>}
        {gallery.length > 0 && <PhotoGallery key={space.path} title={space.title} images={gallery} />}
        {profile.customSections?.map((section, index) => <section className="profile-section" key={index}>
          <h2>{section.title}</h2><p>{section.body}</p>
          {section.image && <img src={publicImage(section.image)} alt={section.title} loading="lazy" />}
        </section>)}
        {related.length > 0 && <section className="profile-section">
          <h2>Explore related work</h2>
          <div className="home-actions">{related.map(item => <Link key={item.path} className="cfi-button" to={item.path}>{item.title} →</Link>)}</div>
        </section>}
        {members.length > 0 && <section className="profile-section profile-leadership">
          <h2>Current team leadership</h2>
          <div className="profile-leadership-row">
            <MemberStrip title={space.title} heads={members} />
            <DirectoryLinks
              email={email}
              website={profile.website}
              profileTo={`/people#${directoryAnchor(space.title)}`}
              label="Profile"
            />
          </div>
        </section>}
        <footer className="home-actions">
          <Link className="cfi-button" to="/wall-of-fame">Wall of Fame →</Link>
          <Link className="cfi-button primary" to={support}>Explore project funding →</Link>
        </footer>
      </div>
    </main>
  );
}
