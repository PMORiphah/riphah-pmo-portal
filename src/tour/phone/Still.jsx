// The finished picture of a card as a file, for a browser that cannot draw it itself (no WebGL2, or iPhone's Lockdown Mode).
// Made by scripts/tour/phone-stills.cjs, one set for the dark looks and one for the light ones; run it again after changing a scene.
import { forwardRef } from "react";

const FILES = import.meta.glob("./stills/*.webp", { eager: true, query: "?url", import: "default" });

export const Still = forwardRef(function Still({ picture, role, dark, near }, ref) {
  const name = picture === "project" && role === "project_manager" ? "project-manager" : picture;
  return <div ref={ref} className="pt-still">{near && <img src={FILES[`./stills/${name}-${dark ? "dark" : "light"}.webp`]} alt="" draggable={false} />}</div>;
});
