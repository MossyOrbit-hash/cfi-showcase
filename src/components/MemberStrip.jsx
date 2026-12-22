import { publicImage } from "../data/publicImage";
import "./MemberStrip.css";

const placeholder = "/uploads/people/person-placeholder.svg";

export default function MemberStrip({ title, heads = [] }) {
  if (!heads.length) return null;
  return (
    <div className="member-strip-wrap">
      {heads.length > 3 && <p className="member-strip-hint">Scroll to see every role <span aria-hidden="true">→</span></p>}
      <div className="member-strip-scroll" tabIndex={0} aria-label={`${title} member profiles, scroll horizontally to see everyone`}>
        <ul className="member-strip">
          {heads.map(head => (
            <li className="member-card" key={head.name}>
              <img
                src={publicImage(head.photo || placeholder)}
                alt={head.photo ? head.name : ""}
                aria-hidden={!head.photo}
                loading="lazy"
              />
              <span className="member-card-copy">
                <strong>{head.name}</strong>
                {head.role && <small>{head.role}</small>}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
