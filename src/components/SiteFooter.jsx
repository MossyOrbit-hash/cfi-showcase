import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import "./SiteFooter.css";

export const cfiEmail = "cfi@smail.iitm.ac.in";
export const partnershipEmail = "mailto:" + cfiEmail + "?subject=CFI%20partnership%20proposal";

export default function SiteFooter() {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (hash !== "#contact") return;
    const frame = requestAnimationFrame(() => document.getElementById("contact")?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [hash, key]);
  return <footer className="cfi-footer" id="contact">
    <div><strong>Centre for Innovation</strong><p>Sudha and Shankar Innovation Hub<br/>IIT Madras, Chennai</p></div>
    <div><h2>Contact CFI</h2><a href={"mailto:" + cfiEmail}>{cfiEmail}</a><a href={partnershipEmail}>Propose a collaboration ↗</a></div>
    <div><h2>Follow CFI</h2><a href="https://www.instagram.com/cfi_iitm_/">Instagram ↗</a>
      <a href="https://www.linkedin.com/company/centre-for-innovation-cfi/">LinkedIn ↗</a></div>
    <div><h2>Visit</h2><Link to="/tour">Tour the centre</Link><Link to="/events">Events and programmes</Link><Link to="/alumni">Alumni community</Link></div>
  </footer>;
}
