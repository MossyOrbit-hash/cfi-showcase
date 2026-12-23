import { Link } from "react-router-dom";
import "./DirectoryLinks.css";

export default function DirectoryLinks({ email, website, profileTo, label = "Profile" }) {
  const websiteUrl = typeof website === "string" ? website : website?.url;
  const links = [
    email && { label: "Mail", href: `mailto:${email}` },
    websiteUrl && { label: "Website", href: websiteUrl, external: true },
  ].filter(Boolean);

  return (
    <nav className="directory-links" aria-label="Contact and profile links">
      {links.map(link => (
        <a key={link.label} className="directory-link" href={link.href}
          {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {link.label}{link.external && <span aria-hidden="true"> ↗</span>}
        </a>
      ))}
      {profileTo && <Link className="directory-link" to={profileTo}>{label}</Link>}
    </nav>
  );
}
