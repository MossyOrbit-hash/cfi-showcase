import { useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { supportPath } from "../data/giving";
import { teams } from "../data/workspaces";
import "./Navbar.css";

const pages = [
  ["/", "Home"],
  ["/tour", "Tour"],
  ["/people", "Meet CFI"],
  ["/wall-of-fame", "Wall of Fame"],
  ["/events", "Events"],
  ["/media", "Media"],
  ["/alumni", "Alumni"],
];

export default function Navbar({ clubs }) {
  const { pathname, search } = useLocation();
  const header = useRef(null);
  const stop = pathname === "/tour" && teams.find(team => team.title === new URLSearchParams(search).get("room"));
  function close() {
    header.current?.querySelectorAll("details[open]").forEach(menu => { menu.open = false; });
  }
  useEffect(() => {
    close();
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname, search]);

  useEffect(() => {
    function dismiss(event) {
      if (!header.current?.contains(event.target)) close();
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);

  const pageLinks = pages.map(([to, label]) => <NavLink to={to} key={to} end onClick={close}>{label}</NavLink>);

  function dropdown(label, entries) {
    return <details className="cfi-menu" onToggle={event => {
      if (!event.currentTarget.open) return;
      header.current.querySelectorAll(".cfi-menu[open]").forEach(menu => {
        if (menu !== event.currentTarget) menu.open = false;
      });
    }}>
      <summary aria-label={label}>{label === "Competition Teams" ? <>
        <span className="full-team-label">Competition Teams</span><span className="short-team-label">Teams</span>
      </> : label} <span aria-hidden="true">⌄</span></summary>
      <div className="cfi-menu-items">
        {entries.map(item => <NavLink key={item.path} to={item.path} onClick={close}>
          {item.title}<small>{item.category}</small>
        </NavLink>)}
      </div>
    </details>;
  }

  return <header ref={header} className={`cfi-header${pathname === "/tour" ? " over-scene" : ""}`} onKeyDown={event => {
    if (event.key !== "Escape") return;
    const menu = event.target.closest("details[open]") || header.current.querySelector("details[open]");
    close();
    menu?.querySelector("summary").focus();
  }}>
    <Link to="/" className="cfi-sign" aria-label="Centre for Innovation home" onClick={close}>
      <img src={import.meta.env.BASE_URL + "favicon.svg"} alt="" width="54" height="36" /><span>IIT Madras</span>
    </Link>
    <nav aria-label="Main" className="cfi-main-links">{pageLinks}</nav>
    <div className="cfi-actions">
      {dropdown("Clubs", clubs)}
      {dropdown("Competition Teams", teams)}
      <details className="cfi-more cfi-menu" onToggle={event => {
        if (!event.currentTarget.open) return;
        header.current.querySelectorAll(".cfi-menu[open]").forEach(menu => {
          if (menu !== event.currentTarget) menu.open = false;
        });
      }}><summary>More <span aria-hidden="true">⌄</span></summary>
        <div className="cfi-menu-items">{pageLinks}<Link to="/#contact" onClick={close}>Contact</Link></div>
      </details>
      <NavLink className="giving-link" to={supportPath(stop?.path || pathname)} onClick={close}>Support projects</NavLink>
    </div>
  </header>;
}
