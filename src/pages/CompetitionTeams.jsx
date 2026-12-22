import { Navigate } from "react-router-dom";

// Keep older links working while the former team directory is now individual destinations.
function CompetitionTeams() {
  return <Navigate to="/teams/Abhiyaan" replace />;
}

export default CompetitionTeams;
