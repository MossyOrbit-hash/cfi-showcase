import { useEffect } from "react";

function TransitionScreen({ destination, onComplete }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete?.();
    }, 1500);

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="transition-screen">
      <div className="transition-content">
        <div className="transition-logo">CΦ</div>

        <div className="transition-eyebrow">
          CENTRE FOR INNOVATION
        </div>

        <h2>ENTERING {destination.toUpperCase()}</h2>
      </div>
    </div>
  );
}

export default TransitionScreen;