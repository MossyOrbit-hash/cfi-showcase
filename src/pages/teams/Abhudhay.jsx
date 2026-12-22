
import { useNavigate } from "react-router-dom";
import TransitionScreen from "../../components/TransitionScreen";
import "./Abhiyaan.css";
import Hotspot from "../../components/Hotspot";
import boltAsset from "../../assets/bolt.png"; // Replace with your actual filename
import { useEffect, useState } from "react";
import AbhiyaanGlossary from "./AbhiyaanGlossary";
import FloorLocationCard from "../../components/FloorLocationCard";
import { useGlossaryState } from "../../context/useGlossaryState";
import boltVideo from "../../assets/videos/chetak-demo.mp4";

import abhiyaanWorkspace from "../../assets/abhyuday-workspace.png";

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
  label="Chetak"
  style={{
    left: "47.5%",
    top: "45%",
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
      aria-label="Close BOLT details"
    >
      x
    </button>

    <div className="bolt-eyebrow">
      PROPULSION ROCKET
    </div>

    <h2>CHETAK<span>.</span></h2>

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
     Chetak is Abhuyudhay first ever rocket to be launched successfully and ever since then Chetak 2.0 and its sucessors have been taking over the place.
      Their remarkable journey in space exploration includes securing 16th rank globally in terms of flight performance among 150+ teams in the prestigious SpacePort America Cup.
      Standing as the first IIT to perform tremendously in this esteemed competition they are pioneering the growth of rocketry in India and beyond.
    </p>

    <div className="bolt-features">
      <span>01 / FLIGHT DYNAMICS AND CONTROL</span>
      <span>02 / PROPULSION</span>
      <span>03 / AIRFRAME AND RECOVERY</span>
    </div>

</div>
  </div>
)}


        {/* Persistent CFI branding */}
       

               {/* Add workspace hotspots here */}

               {glossaryOpen && (
          <AbhiyaanGlossary currentTeam="Abhyuday"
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
    {!glossaryOpen && !boltOpen && <FloorLocationCard name="Abhyuday" floor="Ground floor" subtitle="Rocket propulsion and flight dynamics" accent="#e65332" className="floor-location-card--team" />}
    </>
  );
}

export default Abhiyaan;
