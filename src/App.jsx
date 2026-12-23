import "./App.css";
import { BrowserRouter, Routes, Route, Outlet, Navigate, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect, useState } from "react";

import Landing from "./pages/Landing";
import Events from "./pages/Events";
import MediaHub from "./pages/MediaHub";
import WallOfFame from "./pages/WallOfFame";
import People from "./pages/People";
import DonorWall from "./pages/DonorWall";
import Alumni from "./pages/Alumni";
import CompetitionTeams from "./pages/CompetitionTeams";
import DestinationPage from "./pages/DestinationPage";
import ClubPage from "./pages/ClubPage";
import destinations from "./data/destinations";
import committedClubs from "./data/clubs.json";

import TeamProfile from "./pages/TeamProfile";
import { openPart } from "./tour/openPart";
import { teams } from "./data/workspaces";
import teamProfiles from "./data/teamProfiles";

import SiteFooter from "./components/SiteFooter";
import Navbar from "./components/Navbar";

const CfiTour = lazy(openPart(() => import("./tour/CfiTour")));

function SiteLayout({ clubs }) {
  return (
    <>
      <Navbar clubs={clubs} />
      <Outlet context={{ clubs }} />
      <SiteFooter />
    </>
  );
}

function HomeRoute() {
  const { search } = useLocation();
  return new URLSearchParams(search).has("room")
    ? <Navigate to={"/tour" + search} replace />
    : <Landing />;
}

function App() {
  const [clubs, setClubs] = useState(committedClubs);
  useEffect(() => {
    if (!import.meta.env.DEV && (window.location.hostname.endsWith("github.io") || import.meta.env.BASE_URL !== "/")) return undefined;
    const loadClubs = () => fetch(`${import.meta.env.BASE_URL}api/clubs`)
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Club data unavailable")))
      .then((items) => { if (Array.isArray(items)) setClubs(items); })
      .catch(() => {});
    const handleClubUpdate = (event) => {
      if (Array.isArray(event.detail)) setClubs(event.detail);
      else loadClubs();
    };
    const handleStorage = (event) => {
      if (event.key === "cfi-clubs-updated-at") loadClubs();
    };
    loadClubs();
    window.addEventListener("cfi-clubs-updated", handleClubUpdate);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("cfi-clubs-updated", handleClubUpdate);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);
  const otherDestinations = destinations.filter((item) => !item.path.startsWith("/clubs/") && item.path !== "/donor-wall" && item.path !== "/media");

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/tour" element={
          <main className="tour-page">
            <Suspense fallback={<p role="status">Loading the 3D tour…</p>}>
              <CfiTour />
            </Suspense>
          </main>
        } />
        <Route element={<SiteLayout clubs={clubs} />}>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/events" element={<Events />} />
          <Route path="/media" element={<MediaHub />} />
          <Route path="/admin" element={<Navigate to="/" replace />} />
          <Route path="/achievements" element={<Navigate to="/wall-of-fame" replace />} />
          <Route path="/alumni" element={<Alumni />} />
          <Route path="/contact-us" element={<Navigate to="/#contact" replace />} />
          <Route path="/wall-of-fame" element={<WallOfFame clubs={clubs} />} />
          <Route path="/people" element={<People clubs={clubs} />} />
          <Route path="/donor-wall" element={<DonorWall />} />
          <Route path="/competition-teams" element={<CompetitionTeams />} />
          {otherDestinations.map((item) => (
            <Route
              key={item.path}
              path={item.path}
              element={<DestinationPage destination={item} destinations={destinations} />}
            />
          ))}
          {Object.entries({
            "/clubs/3d-printing-club": "/clubs/3dp",
            "/clubs/electronics-club": "/clubs/electronics",
            "/clubs/programming-club": "/clubs/programming",
            "/clubs/biotech-club": "/clubs/biotech",
            "/clubs/ai-club": "/clubs/ai",
            "/clubs/mathematics-club": "/clubs/math",
            "/clubs/aero-club": "/clubs/aero",
            "/competition-teams/igem": "/teams/iGEM",
            "/competition-teams/team-abhiyaan": "/teams/Abhiyaan",
            "/competition-teams/team-anveshak": "/teams/Anveshak",
            "/competition-teams/team-avishkar-hyperloop": "/teams/Avishkar",
            "/competition-teams/team-agnirath": "/teams/Agnirath",
            "/competition-teams/team-abhyuday": "/teams/Abhyuday",
            "/competition-teams/raftar-formula-racing": "/teams/Raftar",
            "/teams/Abhudhay": "/teams/Abhyuday",
            "/teams/Raftaar": "/teams/Raftar",
          }).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
          {clubs.map((item) => (
            <Route
              key={item.path}
              path={item.path}
              element={<ClubPage club={item} clubs={clubs} />}
            />
          ))}
          {teams.map(space => <Route key={space.path} path={space.path}
            element={<TeamProfile key={space.path} space={space}
              profile={teamProfiles.find(profile => profile.name === space.title)} />} />)}
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
