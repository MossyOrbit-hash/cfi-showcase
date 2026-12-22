import { useContext } from "react";
import { GlossaryStateContext } from "./glossaryState";

export function useGlossaryState() {
  const context = useContext(GlossaryStateContext);
  if (!context) throw new Error("useGlossaryState must be used within GlossaryStateProvider");
  return context;
}
