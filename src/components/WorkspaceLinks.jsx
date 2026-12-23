import { Link } from "react-router-dom";
import { supportPath } from "../data/giving";
import { tourPath } from "../data/workspaces";

export default function WorkspaceLinks({ space }) {
  const support = supportPath(space.path);
  return (
    <footer className="ab-glossary-footer">
      <Link to={tourPath(space.floor || space.title)}>← {space.floor || "Ground floor"} tour</Link>
      <Link to={support}>{support.includes("?") ? "Support " + space.title : "Support projects"} →</Link>
    </footer>
  );
}
