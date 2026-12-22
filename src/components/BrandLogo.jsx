import { publicImage } from "../data/publicImage";
import "./BrandLogo.css";

function BrandLogo({ name, image, variant = "compact" }) {
  const initials = name.split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
  return (
    <span className={`brand-logo-slot brand-logo-slot--${variant}`}>
      {image ? <img src={publicImage(image)} alt={`${name} logo`} /> : <span aria-hidden="true">{initials}</span>}
    </span>
  );
}

export default BrandLogo;
