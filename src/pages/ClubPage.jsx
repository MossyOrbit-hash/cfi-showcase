import TeamProfile from "./TeamProfile";
import { teams } from "../data/workspaces";

const relatedPages = [
  { path: "/media", title: "Media" },
  { path: "/events", title: "Events" },
  { path: "/donor-wall", title: "Support projects" },
  { path: "/wall-of-fame", title: "Wall of Fame" },
];

export default function ClubPage({ club, clubs }) {
  const related = [...clubs, ...teams, ...relatedPages].filter(item => club.related?.includes(item.path));
  return <TeamProfile profile={club} space={club} related={related} />;
}
