
import { useNavigate } from "react-router-dom";
import TransitionScreen from "../../components/TransitionScreen";
import "./Abhiyaan.css";
import { useEffect, useState } from "react";
import AbhiyaanGlossary from "./AbhiyaanGlossary";
import FloorLocationCard from "../../components/FloorLocationCard";
import { useGlossaryState } from "../../context/useGlossaryState";
import abhiyaanWorkspace from "../../assets/abhiyaan-workspace.png";
function Abhiyaan() {
  const navigate = useNavigate();
  const [transition] = useState(null);
  const { glossaryOpen, setGlossaryOpen } = useGlossaryState();
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (document.querySelector("dialog[open]")) return;
      if (event.key?.toLowerCase() === "e" && !event.repeat) {
        setGlossaryOpen((open) => {
          const nextOpen = !open;
          return nextOpen;
        });
      }
      if (event.key === "Escape") {
        setGlossaryOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [setGlossaryOpen]);
  return (
    <>
    <main className="abhiyaan-environment">
      <img
        className="abhiyaan-background"
        src={abhiyaanWorkspace}
        alt=""
      />
      <div className="abhiyaan-overlay">
{glossaryOpen && (
          <AbhiyaanGlossary currentTeam="Agnirath"
          />
        )}
      </div>
      {transition && (
  <TransitionScreen
    destination="CFI"
    onComplete={() => navigate(transition.destination)}
  />
)}
    </main>
    {!glossaryOpen && <FloorLocationCard name="Agnirath" floor="Ground floor" subtitle="Solar vehicle engineering" accent="#7c9cff" className="floor-location-card--team" />}
    </>
  );
}
export default Abhiyaan;
