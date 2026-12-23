import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RENDERER, Tour } from "./engine/tour.js";
import { PLACES_TO_STAND } from "./engine/walk.js";

const phone = () => window.matchMedia("(pointer: coarse)").matches || Math.min(window.innerWidth, window.innerHeight) < 600;

/** Lives inside the canvas: starts the tour's engine and hands it every frame. */
function Engine({ stop, still, cover, engine, strolled, onProgress, onReady, onFail, onFrame }) {
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const start = useRef(stop);

  useEffect(() => {
    camera.manual = true; // its shape is set by the walker
    const tour = new Tour({ gl, camera, invalidate, stop: start.current, phone: phone() });
    engine.current = tour;
    tour.start(onProgress).then(() => { if (!tour.gone) onReady(); }, (error) => { if (!tour.gone) onFail(error); });
    return () => {
      engine.current = null;
      tour.dispose();
    };
  }, [gl, camera, invalidate, engine, onProgress, onReady, onFail]);

  useEffect(() => {
    const lost = () => onFail(new Error("The graphics card stopped drawing"));
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => gl.domElement.removeEventListener("webglcontextlost", lost);
  }, [gl, onFail]);

  useEffect(() => {
    engine.current?.walker.frame(size.width, size.height, cover);
    invalidate();
  }, [size, cover, engine, invalidate]);

  useEffect(() => {
    // the visitor has walked here already, so only the text beside the picture had to follow
    if (strolled.current === stop) return;
    strolled.current = null;
    engine.current?.goTo(stop, still).catch(onFail);
  }, [stop, still, engine, strolled, onFail]);

  // drawing is ours: only when something moves
  useFrame((_, dt) => {
    const tour = engine.current;
    if (!tour?.ready) return;
    const more = tour.frame(dt);
    onFrame(tour, size);
    if (more) invalidate();
  }, 1);
  return null;
}

/** Keys by their place on the keyboard, so that it is the same block of four on every layout. */
const WALK = { KeyW: ["ahead", 1], KeyS: ["ahead", -1], KeyD: ["right", 1], KeyA: ["right", -1] };
const LOOK = { ArrowLeft: ["turn", -1], ArrowRight: ["turn", 1], ArrowUp: ["tilt", 1], ArrowDown: ["tilt", -1] };

/** Walks, looks and jumps for as long as keys are held. */
function useKeys(box, live, engine, steer, jump) {
  useEffect(() => {
    if (!live) return undefined;
    const held = new Set();
    let run = false;
    let jumped = false;
    const send = () => {
      const drive = { ahead: 0, right: 0, turn: 0, tilt: 0, run };
      for (const code of held) {
        const [way, by] = WALK[code] ?? LOOK[code];
        drive[way] += by;
      }
      steer(drive);
    };
    const release = () => {
      if (jumped) jump(false);
      jumped = false;
      if (!held.size && !run) return;
      held.clear();
      run = false;
      send();
    };
    const down = (event) => {
      // while a system shortcut is pressed, letting go of a letter is not reported
      if (event.ctrlKey || event.metaKey || event.altKey) {
        release();
        return;
      }
      if (event.target.closest?.("input, textarea, select, .tour-list")) return;
      if (event.code === "Space") {
        if (event.target.closest?.("button, a")) return; // there it presses the button
        event.preventDefault();
        jumped = true;
        if (!event.repeat) jump(true);
        return;
      }
      const looks = LOOK[event.code] && (event.target === box.current || engine.current?.walker.free);
      if (WALK[event.code] || looks) {
        event.preventDefault(); // the arrow keys also change stops, see CfiTour
        // whoever walks has left the button pressed last, otherwise the space bar would press it again
        if (WALK[event.code] && event.target.closest?.(".tour button, .tour a")) box.current.focus({ preventScroll: true });
        held.add(event.code);
      } else if (event.key !== "Shift") return;
      run = event.shiftKey;
      send();
    };
    const up = (event) => {
      if (event.code === "Space" && jumped) {
        event.preventDefault();
        jumped = false;
        jump(false);
        return;
      }
      const changed = held.delete(event.code);
      if (!changed && event.key !== "Shift") return;
      run = event.shiftKey;
      send();
    };
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up, true);
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
      release();
    };
  }, [box, live, engine, steer, jump]);
}

const FLOOR = { outside: "Outside", ground: "Ground floor", first: "First floor", terrace: "Terrace" };

/** For the thumb, on screens without a keyboard. */
function Stick({ steer }) {
  const knob = useRef(null);
  const finger = useRef(null);
  const move = (event) => {
    if (finger.current !== event.pointerId) return;
    const { left, top, width } = event.currentTarget.getBoundingClientRect();
    const reach = width / 2 - 22;
    let x = (event.clientX - left - width / 2) / reach;
    let y = (event.clientY - top - width / 2) / reach;
    const far = Math.hypot(x, y);
    if (far > 1) [x, y] = [x / far, y / far];
    knob.current.style.transform = `translate(${x * reach}px, ${y * reach}px)`;
    steer(far < 0.15 ? { ahead: 0, right: 0, run: false } : { ahead: -y, right: x, run: false });
  };
  const release = (event) => {
    if (finger.current !== event.pointerId) return;
    finger.current = null;
    knob.current.style.transform = "";
    steer({ ahead: 0, right: 0 });
  };
  return (
    <div
      className="tour-stick" aria-hidden="true"
      onPointerDown={(event) => {
        event.stopPropagation(); // the other thumb may look around at the same time
        if (finger.current !== null) return;
        finger.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        move(event);
      }}
      onPointerMove={move} onPointerUp={release} onPointerCancel={release}
    >
      <span ref={knob}>Walk</span>
    </div>
  );
}

export default function View({ ref, stop, stops, still, cover, onProgress, onReady, onFail, onChoose }) {
  const engine = useRef(null);
  const curtain = useRef(null);
  const box = useRef(null);
  const buttons = useRef(new Map());
  const drag = useRef(null);
  const strolled = useRef(null);
  const [live, setLive] = useState(false);
  const [walked, setWalked] = useState(false);
  const [lift, setLift] = useState(null);

  const ready = useCallback(() => { setLive(true); onReady(); }, [onReady]);

  const onFrame = useCallback((tour, { width, height }) => {
    if (curtain.current) curtain.current.style.opacity = tour.walker.cover.toFixed(3);
    box.current?.toggleAttribute("data-walking", tour.walker.walking);
    box.current?.toggleAttribute("data-free", tour.walker.free);
    const { arrived } = tour.walker;
    if (arrived) {
      strolled.current = arrived;
      onChoose(arrived);
    }
    const landing = tour.walker.lift;
    setLift((old) => (old?.here === landing?.here ? old : landing));
    const taken = [];
    const shown = new Map((tour.walker.free ? [] : tour.marks(width, height)).sort((a, b) => a.far - b.far).map((m) => [m.to, m]));
    for (const [id, button] of buttons.current) {
      const m = shown.get(id);
      const wide = button.offsetWidth / 2 || 60;
      const fits = m?.ahead && m.x > wide + 8 && m.x < width - wide - 8 && m.y > 76 && m.y < height - 60
        && !taken.some((t) => Math.abs(t.x - m.x) < t.wide + wide + 6 && Math.abs(t.y - m.y) < 48);
      if (fits) {
        taken.push({ x: m.x, y: m.y, wide });
        button.style.transform = `translate(${Math.round(m.x)}px, ${Math.round(m.y)}px) translate(-50%, -50%)`;
      }
      button.hidden = !fits;
    }
  }, [onChoose]);

  /** The visitor walks alone: a stop that is still loading no longer pulls them away, and the text goes back to where they are. */
  const setOff = useCallback((tour) => {
    if (tour.wanted) tour.walker.stop = tour.wanted;
    tour.wanted = null;
    setWalked(true);
  }, []);
  const steer = useCallback((drive) => {
    const tour = engine.current;
    if (!tour?.ready) return;
    tour.walker.steer(drive);
    if (tour.walker.free) setOff(tour);
    tour.show();
  }, [setOff]);
  const jump = useCallback((held) => {
    const tour = engine.current;
    if (!tour?.ready) return;
    tour.walker.jump(held);
    if (held && tour.walker.free) setOff(tour);
    tour.show();
  }, [setOff]);
  useKeys(box, live, engine, steer, jump);

  /** Straight to a stop, also back to the one whose surroundings one has walked through. */
  useImperativeHandle(ref, () => ({
    jumpTo(id) {
      const tour = engine.current;
      if (!tour?.ready) return;
      strolled.current = id; // this takes care of the picture, so only the text has to follow
      if (still) {
        tour.goTo(id, true).catch(onFail);
        return;
      }
      tour.wanted = id;
      tour.enter(PLACES_TO_STAND[id].position).catch(() => {}).then(() => {
        if (tour.gone || tour.wanted !== id) return;
        tour.walker.cutTo(id);
        tour.show();
      });
    },
  }), [still, onFail]);

  const look = (yaw, pitch) => {
    const tour = engine.current;
    if (!tour || tour.walker.walking) return;
    tour.walker.look(yaw, pitch);
    tour.show();
  };

  const onPointerDown = (event) => {
    if (event.button || drag.current || event.target.closest("button")) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp, yaw: 0, pitch: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
    const tour = engine.current;
    if (tour) tour.walker.spin.yaw = tour.walker.spin.pitch = 0;
  };
  const onPointerMove = (event) => {
    const d = drag.current;
    const tour = engine.current;
    if (!d || d.id !== event.pointerId || !tour) return;
    const { scale } = tour.walker;
    const yaw = (event.clientX - d.x) * scale;
    const pitch = (event.clientY - d.y) * scale;
    const dt = Math.max(0.004, (event.timeStamp - d.at) / 1000);
    Object.assign(d, { x: event.clientX, y: event.clientY, at: event.timeStamp, yaw: 0.6 * (yaw / dt) + 0.4 * d.yaw, pitch: 0.6 * (pitch / dt) + 0.4 * d.pitch });
    look(yaw, pitch);
  };
  const onPointerUp = (event) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    const tour = engine.current;
    if (!tour || still || tour.walker.walking || event.timeStamp - d.at > 60) return;
    const limit = (v) => Math.max(-2.5, Math.min(2.5, v));
    tour.walker.spin.yaw = limit(d.yaw);
    tour.walker.spin.pitch = limit(d.pitch);
    tour.show();
  };

  return (
    <div
      ref={box} className="tour-view" style={{ "--panel": `${cover[1] * 2}px` }} data-live={live || undefined} tabIndex={live ? 0 : -1} role="group"
      aria-label={`View from ${stops.find((s) => s.id === stop).name}. W, A, S and D walk, the space bar jumps, the arrow keys look around.`}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
    >
      <Canvas frameloop="demand" dpr={1} gl={RENDERER} camera={{ fov: 60, near: 0.08, far: 700 }} resize={{ scroll: false, debounce: 0 }}>
        <Engine stop={stop} still={still} cover={cover} engine={engine} strolled={strolled} onProgress={onProgress} onReady={ready} onFail={onFail} onFrame={onFrame} />
      </Canvas>
      <div className="tour-curtain" ref={curtain} aria-hidden="true" />
      {live && stops.map((s) => (
        <button
          key={s.id} type="button" className="tour-mark" hidden
          ref={(node) => { if (node) buttons.current.set(s.id, node); else buttons.current.delete(s.id); }}
          onClick={() => onChoose(s.id)}
        >
          <span>{s.mark ?? s.name}</span>
        </button>
      ))}
      {live && <Stick steer={steer} />}
      {live && !lift && (
        <button
          type="button" className="tour-jump" tabIndex={-1} aria-hidden="true"
          onPointerDown={(event) => { event.stopPropagation(); jump(true); event.currentTarget.setPointerCapture(event.pointerId); }}
          onPointerUp={() => jump(false)} onPointerCancel={() => jump(false)}
        >
          Jump
        </button>
      )}
      {lift && (
        <div className="tour-lift" role="group" aria-label="Lift">
          <span>Lift to</span>
          {lift.others.map((landing) => (
            <button
              key={landing.floor} type="button" className="tour-button"
              onClick={() => {
                const tour = engine.current;
                tour?.walker.ride(landing, (position) => tour.enter(position));
                tour?.show();
              }}
            >
              {FLOOR[landing.floor]}
            </button>
          ))}
        </div>
      )}
      {live && !walked && (
        <p className="tour-hint" aria-hidden="true">
          <span className="tour-keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to walk, <kbd>Shift</kbd> to run, <kbd>Space</kbd> to jump, drag to look around</span>
        </p>
      )}
    </div>
  );
}
