
import { useNavigate } from "react-router-dom";
import TransitionScreen from "../../components/TransitionScreen";
import "./Abhiyaan.css";
import Hotspot from "../../components/Hotspot";
import JadeAsset from "../../assets/bolt.png"; // Replace with your actual filename
import { useEffect, useState } from "react";
import AbhiyaanGlossary from "./AbhiyaanGlossary";
import FloorLocationCard from "../../components/FloorLocationCard";
import { useGlossaryState } from "../../context/useGlossaryState";
import IsaacVideo from "../../assets/videos/jade-demo.mp4";

import abhiyaanWorkspace from "../../assets/anveshak-workspace.png";

function Abhiyaan() {
  const navigate = useNavigate();
  const [transition] = useState(null);
  const [boltOpen, setBoltOpen] = useState(false);
  const { glossaryOpen, setGlossaryOpen } = useGlossaryState();

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (document.querySelector("dialog[open]")) return;
      if (event.key?.toLowerCase() === "e" && !event.repeat) {
        setGlossaryOpen((open) => {
          const nextOpen = !open;
  
          if (nextOpen) {
            setBoltOpen(false);
          }
  
          return nextOpen;
        });
      }
  
      if (event.key === "Escape") {
        setGlossaryOpen(false);
        setBoltOpen(false);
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


{/* Jade interactive marker */}
<Hotspot
  asset={JadeAsset}
  label="Jade"
  style={{
    left: "48.5%",
    top: "89%",
    width: "0%",
  }}
  onClick={() => setBoltOpen(true)}
/>

{/* BOLT information popup */}
{boltOpen && (
  <div 
    className="bolt-popup-backdrop"
    onClick={() => setBoltOpen(false)}
    >
    <div
      className="bolt-popup"
     onClick = {(event) => event.stopPropagation()}
     >
    <button
      className="bolt-close"
      onClick={() => setBoltOpen(false)}
      aria-label="Close Jade details"
    >
      x
    </button>

    <div className="bolt-eyebrow">
      AUTONOMOUS SPACE EXPLORATION ROVER
    </div>

    <h2>Jade<span>.</span></h2>

    <div className="bolt-video-container">
      <video
        preload="none"
        src={IsaacVideo} // Replace with your actual video file path
        muted
        controls
        playsInline
      />
    </div>

    <p className="bolt-description">
      Jade is Anveshak's Exploration Rover used to collect soil samples and conduct experiments on the Martian surface.
       It is designed to navigate challenging terrains, withstand harsh environmental conditions, and operate autonomously for extended periods. 
       Equipped with advanced sensors and scientific instruments, Jade can analyze soil composition, detect signs of water,
        and gather data crucial for understanding Mars' geology and potential habitability.
    </p>

    <div className="bolt-features">
      <span>01 / AUTONOMOUS NAVIGATION</span>
      <span>02 / PERCEPTION & MAPPING</span>
      <span>03 / REAL-WORLD TESTING</span>
    </div>

</div>
  </div>
)}


        {/* Persistent CFI branding */}
       

               {/* Add workspace hotspots here */}

               {glossaryOpen && (
          <AbhiyaanGlossary currentTeam="Anveshak"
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
    {!glossaryOpen && !boltOpen && <FloorLocationCard name="Anveshak" floor="Ground floor" subtitle="Martian exploration robotics" accent="#f07824" className="floor-location-card--team" />}
    </>
  );
}

export default Abhiyaan;
