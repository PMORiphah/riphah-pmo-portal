// Portfolio demo: the tour on a phone. Twelve cards, one idea each, for somebody who thinks about a portal of their own.
// `picture` names one of the portal's living scenes (src/tour/phone/scenes*.js); `icon` stands in where a phone cannot draw them
// (tour/PhoneStill.jsx); `chapter` is the tour's chapter for the statistics; `alt` says in words what the picture shows.
import { tourFacts } from "./facts.js";

export const cardsFor = () => {
  const f = tourFacts();
  return [
    { id: "welcome", chapter: 0, picture: "welcome", icon: "door", title: ["One portal for", "every project"], text: `${matchMedia("(pointer: coarse)").matches ? "Swipe" : "Press the arrow"}, and I show you the best of it in a minute. All data in here is invented.`, alt: "The assistant waves in front of a tall golden doorway as its doors open." },
    { id: "budget", chapter: 0, picture: "budget", icon: "budget", title: "Follow the budget", text: "From what was requested to what has been paid. Tap any step, and its projects are listed.", alt: "Coloured glass bowls stand one under the other, and the budget pours from Requested down to Paid." },
    { id: "stages", chapter: 0, picture: "stages", icon: "stages", title: "See where work waits", text: "Proposal, reviews, approval, closing: how many projects stand at each stage. Yours can be named differently.", alt: "Glass marbles roll down a golden track, change colour at each gate and gather in the bowl of approved projects." },
    { id: "project", chapter: 2, picture: "project", icon: "project", title: "One page per project", text: "Dates, budget, plan, papers and site photos. And a short summary, written by the assistant.", alt: "The page of a project comes apart into layers of glass: progress, dates, documents, site photos and an AI brief." },
    { id: "campuses", chapter: 3, picture: "campuses", icon: "sites", title: "Every site compared", text: `${f.sites} sites side by side: budget, progress, risks and delays. Your branches or regions take their place.`, alt: "Small buildings stand on glass columns that rise and fall as they change places." },
    { id: "risks", chapter: 3, picture: "risks", icon: "risks", title: "Trouble shows early", text: "What could go wrong, what is due, and what is late, while there is still time to act.", alt: "Bars grow across a wall calendar up to a golden line for today, and one square of the risk board lights up." },
    { id: "answer", chapter: 7, picture: "answer", icon: "answer", title: "Updates without chasing", text: "The office asks, the manager answers in two minutes on a phone, and it stays with the project.", alt: "A letter flies from the office to a manager. A short form fills in and flies back." },
    { id: "all", chapter: 6, picture: "all", icon: "years", title: `${f.years} years, one search`, text: `All ${f.all} projects of every year, found in seconds, and compared with your finance system.`, alt: "Shelves of small glass cards, one row for each year, reach back into the distance while a light moves along them." },
    { id: "report", chapter: 6, picture: "report", icon: "report", title: "The report writes itself", text: "The portal works out the month and sets the pages. A person reads and publishes it.", alt: "The pages of a report turn, and a chart rises from the open page." },
    { id: "ask", chapter: 4, picture: "ask", icon: "ask", title: "Ask in plain words", text: "I answer with the portal's own figures. In your portal, a live AI model does it.", alt: "A question rises to the assistant. It thinks for a moment, and an answer appears with a chart and its sources." },
    { id: "look", chapter: 9, picture: "look", icon: "look", title: "Make it yours", text: "Six looks, and your own name, logo, colours and currency. Try it here: it takes a minute.", alt: "Six small portals in different colours turn past the assistant, and the room takes on the colour of the one in front." },
    { id: "ready", chapter: 9, picture: "ready", icon: "door", title: "Now look around", text: "Everything works, so press anything. And if your organisation needs a portal like this, write to me.", alt: "The doors of the portal stand wide open and light pours out." },
  ];
};
