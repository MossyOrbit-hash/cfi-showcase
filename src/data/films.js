import jade from "../assets/videos/jade-demo.mp4";
import chetak from "../assets/videos/chetak-demo.mp4";
import bolt from "../assets/videos/bolt-demo.mp4";
import openHouse from "../assets/videos/video_0.mp4";
import jadeStill from "../assets/posters/jade.webp";
import chetakStill from "../assets/posters/chetak.webp";
import boltStill from "../assets/posters/bolt.webp";
import openStill from "../assets/posters/open.webp";

export const films = [
  { team: "Anveshak", path: "/teams/Anveshak", name: "Jade, a planetary rover", duration: "5:05", video: jade, poster: jadeStill,
    summary: "Anveshak brings mechanics, electronics and software together in one all-terrain rover." },
  { team: "Abhyuday", path: "/teams/Abhyuday", name: "The flight of CHETAK", duration: "1:13", video: chetak, poster: chetakStill,
    summary: "Follow Abhyuday’s sounding rocket through its flight." },
  { team: "Abhiyaan", path: "/teams/Abhiyaan", name: "BOLT, the driverless shuttle", duration: "0:25", video: bolt, poster: boltStill,
    summary: "Abhiyaan explores what it takes for a shuttle to find its own way around campus." },
  { team: "CFI", path: "/events", name: "Open House 2022", duration: "1:29", video: openHouse, poster: openStill,
    summary: "A look back at the demonstrations and people behind Open House 2022." },
];
