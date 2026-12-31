/* The PMO's switches for the tours and the Simulation. Both were off from 23 Dec 2026 while they were brought up to date; the Simulation is on
   again for every PMO account since 30 Dec, the tours for everybody else since 31 Dec. To switch the tours off again: false here and in
   send-welcome-email/email.ts, and the two lines in scripts/release/prod.sh. */
export const TOURS_ON = true;          // invite card, "Take the tour", the assistant's tour offer
export const SIMULATION_ON = true;     // the PMO's Simulation button, and the copy of it that the PMO shares with a guest
