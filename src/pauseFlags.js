/* The PMO's switches for the tours and the Simulation, both off since 23 Dec 2026 while they were brought up to date. The Simulation is on again
   for every PMO account (30 Dec); the tours are on /preview/ only until the PMO says so: then set TOURS_ON to true here and in send-welcome-email. */
const PREVIEW = import.meta.env?.BASE_URL === "/riphah-pmo-portal/preview/";   // written so that a build knows it: what is off is left out
export const TOURS_ON = PREVIEW;       // invite card, "Take the tour", the assistant's tour offer
export const SIMULATION_ON = true;     // the PMO's Simulation button, and the copy of it that the PMO shares with a guest
