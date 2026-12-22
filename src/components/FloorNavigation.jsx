import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useGlossaryState } from "../context/useGlossaryState";

const floorSequences = {
  ground: [
    "/donor-wall",
    "/teams/abhiyaan",
    "/teams/anveshak",
    "/teams/avishkar",
    "/teams/abhudhay",
    "/teams/agnirath",
    "/teams/raftaar",
    "/wall-of-fame",
  ],
  first: ["/clubs/envisage", "/clubs/electronics", "/clubs/3dp", "/clubs/pdc"],
  terrace: [
    "/clubs/sahaay",
    "/clubs/ai",
    "/clubs/math",
    "/clubs/cysec",
    "/clubs/ibot",
    "/clubs/horizon",
    "/clubs/aero",
  ],
};

const floorOrder = ["ground", "first", "terrace"];
const floorEntryPaths = {
  ground: "/teams/Abhiyaan",
  first: "/clubs/envisage",
  terrace: "/clubs/sahaay",
};

function getCurrentFloor(pathname) {
  const path = pathname.toLowerCase();

  if (
    path === "/donor-wall" ||
    path === "/wall-of-fame" ||
    path === "/media" ||
    path.startsWith("/teams/")
  ) return "ground";

  if (floorSequences.first.includes(path)) return "first";
  if (floorSequences.terrace.includes(path)) return "terrace";

  return null;
}

export default function FloorNavigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setGlossaryOpen } = useGlossaryState();
  const [dragPosition, setDragPosition] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const navRef = useRef(null);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const currentFloor = getCurrentFloor(location.pathname);
  const isHome = location.pathname === "/";
  const hasFloorFooter = location.pathname.startsWith("/teams/") || location.pathname.startsWith("/clubs/") || location.pathname === "/events";
  const sequence = currentFloor ? floorSequences[currentFloor] : [];
  const horizontalSequence = currentFloor === "ground"
    ? [sequence[0], "/media", "/", ...sequence.slice(1)]
    : sequence;
  const horizontalIndex = horizontalSequence.indexOf(location.pathname.toLowerCase());

  const goHorizontal = (direction) => {
    if (isHome) {
      navigate(direction < 0 ? "/media" : "/teams/Abhiyaan");
      return;
    }
    if (horizontalIndex < 0) return;
    const nextIndex = (horizontalIndex + direction + horizontalSequence.length) % horizontalSequence.length;
    navigate(horizontalSequence[nextIndex]);
  };

  const goVertical = (direction) => {
    if (isHome) {
      navigate(direction > 0 ? floorEntryPaths.first : floorEntryPaths.ground);
      return;
    }
    if (!currentFloor) return;
    const floorIndex = floorOrder.indexOf(currentFloor);
    const nextFloorIndex = (floorIndex + direction + floorOrder.length) % floorOrder.length;
    navigate(floorEntryPaths[floorOrder[nextFloorIndex]]);
  };

  const startDrag = (event) => {
    if (event.button !== 0 && event.pointerType !== "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      left: rect.left,
      top: rect.top,
      moved: false,
    };
  };

  useEffect(() => {
    const handlePointerMove = (event) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      const deltaX = event.clientX - drag.startX;
      const deltaY = event.clientY - drag.startY;
      if (!drag.moved && Math.hypot(deltaX, deltaY) < 5) return;

      drag.moved = true;
      event.preventDefault();
      const nav = navRef.current;
      if (!nav) return;
      const maxLeft = Math.max(0, window.innerWidth - nav.offsetWidth);
      const maxTop = Math.max(0, window.innerHeight - nav.offsetHeight);
      setDragPosition({
        left: Math.min(maxLeft, Math.max(0, drag.left + deltaX)),
        top: Math.min(maxTop, Math.max(0, drag.top + deltaY)),
      });
      setIsDragging(true);
    };

    const finishDrag = (event) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      if (drag.moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => { suppressClickRef.current = false; }, 0);
      }
      dragRef.current = null;
      setIsDragging(false);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: false });
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      switch (event.key) {
        case "ArrowLeft":
          if (isHome || horizontalIndex >= 0) {
            event.preventDefault();
            goHorizontal(-1);
          }
          break;
        case "ArrowRight":
          if (isHome || horizontalIndex >= 0) {
            event.preventDefault();
            goHorizontal(1);
          }
          break;
        case "ArrowUp":
          if (isHome || currentFloor) {
            event.preventDefault();
            goVertical(1);
          }
          break;
        case "ArrowDown":
          if (isHome || currentFloor) {
            event.preventDefault();
            goVertical(-1);
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [location.pathname, currentFloor, horizontalIndex, isHome]);

  return (
    <nav
      ref={navRef}
      className={`global-explore-controls${isDragging ? " is-dragging" : ""}${isMinimized ? " is-minimized" : ""}${hasFloorFooter ? " has-floor-footer" : ""}`}
      aria-label="Site navigation"
      onPointerDown={startDrag}
      onClickCapture={(event) => {
        if (suppressClickRef.current) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      style={dragPosition ? { left: `${dragPosition.left}px`, top: `${dragPosition.top}px`, right: "auto", bottom: "auto" } : undefined}
    >
      <button
        className="global-explore-minimize"
        type="button"
        onClick={() => setIsMinimized((minimized) => !minimized)}
        aria-label={isMinimized ? "Show navigation keypad" : "Minimize navigation keypad"}
        title={isMinimized ? "Show navigation keypad" : "Minimize navigation keypad"}
      >{isMinimized ? "⌃" : "−"}</button>
      {!isMinimized && <div className="global-explore-dpad">
          <button type="button" onClick={() => setGlossaryOpen((open) => !open)} aria-label="Toggle glossary" title="Toggle glossary">E</button>
          <button type="button" onClick={() => goVertical(1)} aria-label="Go up one level" disabled={!isHome && !currentFloor}>↑</button>
          <button type="button" onClick={() => goHorizontal(-1)} aria-label="Previous destination" disabled={!isHome && horizontalIndex < 0}>←</button>
          <button type="button" onClick={() => navigate("/")} aria-label="Return to home">⌂</button>
          <button type="button" onClick={() => goHorizontal(1)} aria-label="Next destination" disabled={!isHome && horizontalIndex < 0}>→</button>
          <button type="button" onClick={() => goVertical(-1)} aria-label="Go down one level" disabled={!isHome && !currentFloor}>↓</button>
        </div>}
    </nav>
  );
}
