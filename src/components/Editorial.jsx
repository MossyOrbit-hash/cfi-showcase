import { Link } from "react-router-dom";
import "./Editorial.css";

export function Filters({ label, options, value, onChange }) {
  return <nav className="story-filters" aria-label={label}>
    {options.map(option => <button key={option} type="button"
      aria-pressed={value === option} onClick={() => onChange(option)}>{option}</button>)}
  </nav>;
}

export function MeetLink({ path, children }) {
  return <Link className="cfi-text-link" to={path}>{children} →</Link>;
}

export function NextChapter({ title, to, action }) {
  return <footer className="next-chapter">
    <h2>{title}</h2><Link className="cfi-button" to={to}>{action} →</Link>
  </footer>;
}
