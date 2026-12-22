import { publicImage } from "../data/publicImage";
import clubPlaceholder from "../assets/clubs-workspace-placeholder.png";

export default function ExperienceImageSlot({ title, image, alt, placeholder = clubPlaceholder }) {
  return (
    <figure className="experience-image-slot">
      <img src={publicImage(image) || placeholder} loading="lazy" alt={image ? alt || title : ""} />
      <figcaption>{title}{!image && <small>Placeholder photo</small>}</figcaption>
    </figure>
  );
}
