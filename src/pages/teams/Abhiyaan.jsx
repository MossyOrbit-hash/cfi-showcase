
import { useNavigate } from "react-router-dom";
import TransitionScreen from "../../components/TransitionScreen";
import "./Abhiyaan.css";
import Hotspot from "../../components/Hotspot";
import boltAsset from "../../assets/bolt.png"; // Replace with your actual filename
import { useEffect, useState } from "react";
import AbhiyaanGlossary from "./AbhiyaanGlossary";
import FloorLocationCard from "../../components/FloorLocationCard";
import { useGlossaryState } from "../../context/useGlossaryState";
import boltVideo from "../../assets/videos/bolt-demo.mp4";

import abhiyaanWorkspace from "../../assets/abhiyaan-workspace.png";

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


{/* BOLT interactive marker */}
<Hotspot
  asset={boltAsset}
  label="BOLT"
  className="abhiyaan-bolt-hotspot"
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
      aria-label="Close BOLT details"
    >
      x
    </button>

    <div className="bolt-eyebrow">
      AUTONOMOUS CAMPUS BUGGY
    </div>

    <h2>BOLT<span>.</span></h2>

    <div className="bolt-video-container">
      <video
        preload="none"
        src={boltVideo} // Replace with your actual video file path
        muted
        controls
        playsInline
      />
    </div>

    <p className="bolt-description">
      BOLT is Abhiyaan's autonomous campus buggy, built to
      explore autonomous mobility through real-world testing.
      It provides a platform for developing and validating
      perception, mapping, navigation and control systems.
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
          <AbhiyaanGlossary currentTeam="Abhiyaan"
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
    {!glossaryOpen && !boltOpen && <FloorLocationCard name="Abhiyaan" floor="Ground floor" subtitle="Autonomous systems and mobility" accent="#f3d51e" className="floor-location-card--team" />}
    </>
  );
}

export default Abhiyaan;
