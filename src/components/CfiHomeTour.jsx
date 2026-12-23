import { createPortal } from "react-dom";
import "./CfiHomeTour.css";

const tourSteps = [
  {
    eyebrow: "01 · EXPLORE",
    title: "Start with a destination",
    description: "Select Clubs to open the first floor directory, Explore for ground-floor teams and destinations, or Media for stories and showcases. You can also choose a hotspot directly in the building scene.",
  },
  {
    eyebrow: "02 · CHOOSE A SPACE",
    title: "Explore the ground floor",
    description: "Choose Explore to see individual team and destination cards. Open a team to browse its projects, people and details; Donor Wall and Wall of Fame have their own spaces too.",
  },
  {
    eyebrow: "03 · MOVE BETWEEN SPACES",
    title: "Use the arrow keys",
    description: "On a laptop, press ← or → to move between destinations and ↑ or ↓ to change floors. The arrows loop around, and the home icon returns you to CFI. On phones, use the navigation arrows on screen.",
  },
  {
    eyebrow: "04 · INSIDE A SPACE",
    title: "Browse projects and details",
    description: "Each team or club has its own space. Browse the cards and sections for projects, people and glossary entries. Press E or use the top bar button to switch between the overview and glossary; your glossary preference stays with you as you explore.",
  },
  {
    eyebrow: "05 · CHANGE FLOORS",
    title: "Find every floor",
    description: "Use the elevator on the home scene or the up and down arrows to move between the Ground Floor, First Floor and Terrace. The Media card opens CFI stories and showcases.",
  },
];

function CfiHomeTour({ open, step, onStepChange, onSkip, onComplete }) {
  if (!open) return null;

  const welcome = step < 0;
  const content = welcome ? null : tourSteps[step];

  return createPortal(
    <div className="cfi-tour-backdrop">
      <section className="cfi-tour-card" role="dialog" aria-modal="true" aria-labelledby="cfi-tour-title">
        <button className="cfi-tour-skip" type="button" onClick={onSkip}>Skip tour <span aria-hidden="true">×</span></button>
        <p className="cfi-tour-eyebrow">{welcome ? "CENTRE FOR INNOVATION · IIT MADRAS" : content.eyebrow}</p>
        <h2 id="cfi-tour-title">{welcome ? "Welcome to CFI" : content.title}</h2>
        <p className="cfi-tour-description">
          {welcome ? "Take a quick tour to learn how to explore the building, its floors and spaces." : content.description}
        </p>

        {!welcome && (
          <div className="cfi-tour-progress" aria-label={`Step ${step + 1} of ${tourSteps.length}`}>
            {tourSteps.map((item, index) => (
              <span key={item.eyebrow} className={index === step ? "is-active" : index < step ? "is-complete" : ""} />
            ))}
            <small>{String(step + 1).padStart(2, "0")} / {String(tourSteps.length).padStart(2, "0")}</small>
          </div>
        )}

        <div className="cfi-tour-actions">
          {welcome ? (
            <button className="cfi-tour-primary" type="button" onClick={() => onStepChange(0)}>Start the tour <span aria-hidden="true">→</span></button>
          ) : (
            <>
              <button className="cfi-tour-back" type="button" onClick={() => onStepChange(Math.max(0, step - 1))} disabled={step === 0}>Back</button>
              {step < tourSteps.length - 1 ? (
                <button className="cfi-tour-primary" type="button" onClick={() => onStepChange(step + 1)}>Next <span aria-hidden="true">→</span></button>
              ) : (
                <button className="cfi-tour-primary" type="button" onClick={onComplete}>Start exploring <span aria-hidden="true">↗</span></button>
              )}
            </>
          )}
        </div>
      </section>
    </div>,
    document.body,
  );
}

export default CfiHomeTour;
