// The living backdrop of the Simulation, behind the portal: mount it once in stage().back. The film screens (BeginScreen, SharedStart, PresenterCard,
// ChapterMoment, ClosingCard) tell it what to show by themselves (artSet.js, useSet), so it needs no props; without a screen it stands still, unseen.
import { useEffect, useRef } from "react";
import { mountSet } from "./artSet.js";

export function StageArt() {
  const ref = useRef(null);
  useEffect(() => { mountSet(ref.current); return () => mountSet(null); }, []);
  return <canvas ref={ref} data-sim-ui="art" aria-hidden="true" style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", display: "block", visibility: "hidden" }} />;
}
