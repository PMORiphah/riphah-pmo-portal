/* Switched off by the PMO on 23 Dec 2026 while the tours and the Simulation are brought up to date: on again on /preview/ for
   the PMO to watch (28 Dec), off on the live portal until they say so. Then set both to true. */
const PREVIEW = import.meta.env?.BASE_URL === "/riphah-pmo-portal/preview/";   // written so that a build knows it: what is off is left out
export const TOURS_ON = PREVIEW;        // invite card, "Take the tour", the assistant's tour offer
export const SIMULATION_ON = PREVIEW;   // PMO's Simulation button, guests' shared Simulation
