// The phone tour's cards: which ones a person gets, and their words. One idea a card, two short sentences at most, and only
// what this person can really open or do. `picture` names the scene (src/tour/phone); `alt` says in words what it shows.
//
// has: past = Open Past Projects is in their menu · past_status = the PMO asks them for (or they may ask for) a past project's
// status · reports = a Monthly Report has been shared with them · deliverables = one of their projects has a Deliverables tab ·
// allProjects = All Projects is open to them

const shared = {
  welcome: (name, text) => ({ id: "welcome", picture: "welcome", icon: "arch", title: name ? ["Welcome,", name.replace(/ /g, "\u00a0")] : "Welcome to the PMO Portal", text, alt: "The assistant waves in front of a tall golden doorway as its doors open." }),
  ready: { id: "ready", picture: "ready", icon: "arch", title: "You are ready", text: "To see this tour again, open More and choose Take the tour, or just ask the assistant to show you around.", alt: "The doors of the portal stand wide open and light pours out." },
};

const guest = (name, has) => [
  shared.welcome(name, "Every project, its budget and its progress in one place. Swipe to look around."),
  { id: "budget", picture: "budget", icon: "budget", title: "This year's budget", text: "Follow the budget from what was requested to what has been paid. Tap a step to see what is behind it.", alt: "Coloured glass bowls stand one under the other. The budget pours from Requested to Recommended, Approved, Released and Paid." },
  { id: "stages", picture: "stages", icon: "stages", title: "Where projects stand", text: "From its first document through three reviews to approval. The dashboard counts the projects at each stage.", alt: "Glass marbles roll down a golden track, change colour at each gate and gather in the bowl of approved projects." },
  { id: "campuses", picture: "campuses", icon: "campuses", title: "Campus by campus", text: "Campus / Sites shows how every campus is doing. Compare puts them side by side.", alt: "Small campus buildings stand on glass columns that rise and fall as they change places." },
  { id: "risks", picture: "risks", icon: "risks", title: "What needs attention", text: "The Risk Register lists what could hold a project back. Timeline & Schedule lays every project out month by month.", alt: "Bars grow across a wall calendar up to a golden line for today, and one square of the risk board lights up." },
  { id: "project", picture: "project", icon: "project", title: "Inside a project", text: "Open any project for its whole story: a short AI brief, its dates, its documents and photos from the site.", alt: "The page of a project comes apart into layers of glass: progress, dates, documents, site photos and an AI brief." },
  has.past && { id: "past", picture: "past", icon: "past", title: "Open past projects", text: `Projects from earlier years that are still open, with their budget and latest status.${has.past_status ? " Ask a manager for an update there." : ""}`, alt: "Folders of earlier years stand in a row. One rises, opens and shows how far its project has come." },
  has.allProjects && { id: "all", picture: "all", icon: "all", title: "All Projects", text: "Every project in SAP, of every year, in one list you can search and filter.", alt: "Shelves of small glass cards, one row for each year, reach back into the distance while a light moves along them." },
  { id: "benefits", picture: "benefits", icon: "benefits", title: "What projects bring", text: "Benefits Realization lists what completed projects are expected to bring: to revenue, to students and to patients.", alt: "Three glass domes light up in turn: a growing plant of gold, an open book, and a beating heart." },
  has.reports && { id: "report", picture: "report", icon: "report", title: "Your monthly report", text: "Monthly Report holds the reports the PMO has shared with you, each with the month's figures and what changed.", alt: "The pages of a report turn, and a chart rises from the open page." },
  { id: "ask", picture: "ask", icon: "ask", title: "Just ask", text: "Ask in plain words and the assistant answers from the portal's own data. Search finds projects, documents and photos.", alt: "A question rises to the assistant. It thinks for a moment and an answer appears with a chart and its sources." },
  { id: "look", picture: "look", icon: "look", title: "Choose your look", text: "Six looks, from quiet navy to rain on glass. Tap the palette under More. It changes only this device.", alt: "Six small portals in different colours turn past the assistant, and the room takes on the colour of the one in front." },
  shared.ready,
];

const manager = (name, has) => [
  shared.welcome(name, "Everything about your projects, and a direct line to the PMO. Swipe to look around."),
  { id: "list", picture: "list", icon: "list", title: "Your projects", text: "Projects lists the projects you follow, with their stage, budget and progress. Tap one to open it.", alt: "A wheel of project cards turns and one comes to the front." },
  { id: "project", picture: "project", icon: "project", title: "Inside a project", text: "One page holds everything about it: budget, dates, plan, documents and photos from the site.", alt: "The page of a project comes apart into layers of glass: progress, dates, documents and site photos." },
  { id: "plan", picture: "plan", icon: "plan", title: "Keep the plan up to date", text: "On your own projects, open the WBS tab to add tasks and record how far each one is. The PMO sees the same plan.", alt: "The tasks of a plan are ticked one after another and the ring of progress fills." },
  has.deliverables && { id: "deliver", picture: "deliver", icon: "deliver", title: "Tick what has arrived", text: "When an item is delivered, tick it in the project's Deliverables tab. You can add a short note.", alt: "Boxes pass under an arch of light, and each one gets a tick." },
  { id: "answer", picture: "answer", icon: "answer", title: "The PMO asks, you answer", text: "A request for an update waits for you at sign-in and in your email. Choose on track, at risk or delayed, add a few words and send.", alt: "A letter flies from the PMO to a manager. A short form fills in and flies back." },
  { id: "updates", picture: "updates", icon: "updates", title: "Messages in one place", text: "Updates keeps every message about a project together. Write there and the PMO is told by email.", alt: "Messages from two people arrive one after the other in a glass thread." },
  has.past && { id: "past", picture: "past", icon: "past", title: "Open past projects", text: `Projects you manage from earlier years that are not closed yet.${has.past_status ? " Send their status when the PMO asks, or write to the PMO there." : " You can write to the PMO about them there."}`, alt: "Folders of earlier years stand in a row. One rises, opens and shows how far its project has come." },
  { id: "dates", picture: "dates", icon: "dates", title: "Dates and photos", text: "Timeline & Schedule shows your projects month by month. Gallery holds the photos and videos from the sites.", alt: "Bars grow across a calendar while photos from a building site fan out in front of it." },
  { id: "look", picture: "account", icon: "look", title: "Make it yours", text: "Under More you can choose a look, turn on notifications and sign in with your face or fingerprint.", alt: "Six small portals in different colours turn past the assistant, with a bell, a palette and a face to sign in with." },
  shared.ready,
];

export const cardsFor = (role, name, has = {}) => (role === "project_manager" ? manager : guest)(name, has).filter(Boolean);
