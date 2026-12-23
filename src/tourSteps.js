import { fire, wait } from "./TourGuide.jsx";
import { activeTheme } from "./themeBoot.js";

/* ═══════════════════════════════════════════════════════════════════════════
   TOUR CONTENT

   Written in the assistant's own voice, because the assistant hosts it — the
   character sits beside every caption and can read it aloud. Captions are
   addressed to the guest rather than describing a screen.

   Two facts that shaped the roles:
     projects_select: is_pmo() OR is_guest() OR is_assigned(id)
       A Guest's register is the full portfolio. A PM's is only their own.
     project_attachments has no INSERT policy at all.
       Nobody but the PMO uploads, so no step claims an upload capability
       that does not exist.

   One fact that shaped the mechanics:
     ProjectDetailPage's active tab is local state, invisible from outside, so
     a step cannot switch it via config — the only real way in is a genuine
     click on the visible tab button, which is what `reveal` does. Confirmed
     by testing this reached the wrong content before the fix: the caption
     claimed "Documents" while Overview stayed on screen.

   Project Cashflows is deliberately absent. It is PMO-only, and the router
   bounces any non-PMO session that lands there — an earlier version of this
   tour pointed at a page a Guest can never reach.
   ═══════════════════════════════════════════════════════════════════════════ */

const bySel = (sel) => document.querySelector(sel);

const openDetailTab = (tabId) => async () => {
  fire.click(bySel(`[data-tab="${tabId}"]`));
  await wait(550);
};

export function guestSteps() {
  return [
    // ── Dashboard ──────────────────────────────────────────────────────
    { section: "Dashboard", page: "cmd", tab: "budgeting",
      selector: '[data-tour="hero"]',
      title: "Start here",
      body: "This is the whole portfolio in one line — what it's worth, and whether it's running to plan. I keep it current, so it changes the moment anything does." },

    { section: "Dashboard", page: "cmd", tab: "budgeting",
      selector: '[data-tour="kpi-strip"]',
      // The caption invites a hover, so the spotlight must not swallow it.
      // Without this the guest hovers a card and nothing happens, which makes
      // the assistant look like it is describing a feature that is not there.
      interactive: true,
      title: "The figures I watch",
      body: "Requested, recommended, approved, released, paid. Hover any of them and I'll tell you what it means and where it came from.",
      demo: async () => {
        const card = bySel('[data-tour="kpi-strip"] [data-kpi]') || bySel('[data-tour="kpi-strip"]')?.firstElementChild;
        fire.hover(card); await wait(1600);
        return () => fire.unhover(card);
      } },

    { section: "Dashboard", page: "cmd", tab: "budgeting",
      // [data-tab] matched a single button, so only CAPEX Overview lit up while
      // the caption talked about four views. The strip wrapper spans them all.
      selector: '[data-tour="tab-strip"]',
      dim: '[data-tab="investments"]',
      title: "Four ways to look at it",
      body: "The same portfolio, cut four ways — overview, approval status, delivery health, and payments. Let me show you.",
      // Deliberately no clean-back to Budgeting. The next step is about the
      // Pipeline tab this just switched to; undoing it only to switch straight
      // back stacked two transitions, and the spotlight landed on whatever the
      // first one's mid-flight geometry happened to be.
      demo: async () => { fire.click(bySel('[data-tab="pipeline"]')); await wait(900); } },

    { section: "Dashboard", page: "cmd", tab: "pipeline",
      selector: '[data-tour="pipeline-stages"]',
      title: "Where everything sits",
      body: "Every project is somewhere in this pipeline. Click a stage and the list below narrows to just those — watch.",
      demo: async () => {
        fire.click(bySel('[data-tour="pipeline-stages"] button')); await wait(1400);
        const clear = [...document.querySelectorAll("button")]
          .find((b) => /clear all/i.test(b.textContent || ""));
        return () => fire.click(clear);
      } },

    { section: "Dashboard", page: "cmd", tab: "execution",
      selector: '[data-tour="health-cards"]',
      title: "Whether it's on track",
      body: "Cost and schedule performance for approved projects. Where I don't have enough to calculate it yet, I'll say so rather than guess." },

    { section: "Dashboard", page: "cmd", tab: "financials",
      selector: '[data-tour="payments-flow"]',
      title: "Following the money",
      body: "The path from recommendation to payment, stage by stage. If money has moved, it shows up here." },

    { section: "Dashboard", page: "cmd", tab: "investments",
      selector: '[data-tour="investments-panel"]',
      title: "Kept separate",
      body: "Investment projects are tracked apart from CAPEX. I never let their figures mix into the totals you just saw." },

    // ── Registers ──────────────────────────────────────────────────────
    { section: "Registers", page: "proj",
      selector: '[data-tour="projects-thead"]',
      title: "Every project, one table",
      body: "Click any column heading to sort by it. There's a filter under each one too." },

    { section: "Registers", page: "proj",
      selector: '[data-tour="projects-filters"]',
      title: "Narrowing it down",
      body: "Fiscal year, organisation, stage, priority — stack as many as you like and they combine." },

    { section: "Registers", page: "camp",
      selector: '[data-tour="campus-filter"]',
      title: "By location",
      body: "Pick a campus and everything on this page recalculates for just that site — the cards at the top included. Here, I'll do it.",
      demo: async () => {
        fire.click(bySel('[data-tour="campus-filter"] [role="combobox"]')); await wait(500);
        fire.click([...document.querySelectorAll('[role="option"]')][1]); await wait(1500);
        return async () => {
          fire.click(bySel('[data-tour="campus-filter"] [role="combobox"]')); await wait(400);
          const all = [...document.querySelectorAll('[role="option"]')]
            .find((o) => /all (sites|campuses)/i.test(o.textContent || ""));
          fire.click(all);
        };
      } },

    { section: "Registers", page: "perf",
      selector: '[data-tour="performance-page"]',
      title: "Earned value",
      body: "Cost and schedule variance for every project with enough data behind it to calculate properly." },

    { section: "Registers", page: "risks",
      selector: '[data-tour="risk-register"]',
      title: "What could go wrong",
      body: "Every risk on record, with how likely it is and what it would cost. Most came straight out of the project charters — ask me about any of them." },

    { section: "Registers", page: "schedule",
      selector: '[data-tour="schedule-page"]',
      title: "When things happen",
      body: "Every project against the calendar, so you can see what overlaps, what's coming, and what has already slipped." },

    // ── The rest of the portal ─────────────────────────────────────────
    { section: "Portal", page: "upd",
      selector: '[data-tour="updates-page"]',
      title: "The conversation",
      body: "Comments and progress notes, kept against the project they belong to." },

    { section: "Portal", page: "team",
      selector: '[data-tour="team-about"]',
      title: "The people behind it",
      body: "Who the PMO is, and how to reach them when you need a person rather than a number." },

    // ── Inside a project ───────────────────────────────────────────────
    { section: "Inside a project", page: "proj", openProject: true,
      selector: '[data-tour="detail-hero"]',
      title: "One project, in full",
      body: "Identity, stage, priority and value across the top. Everything else is one tab away — let me walk you through them." },

    { section: "Inside a project",
      selector: '[data-tour="detail-timeline"]',
      reveal: openDetailTab("timeline"),
      title: "How it got here",
      body: "The approval journey so far. Real milestones only — I don't invent dates for stages that haven't happened." },

    { section: "Inside a project",
      selector: '[data-tour="detail-documents"]',
      reveal: openDetailTab("documents"),
      title: "The paperwork",
      body: "Click a file to read it. The download icon saves you a copy instead.",
      demo: async () => {
        await wait(300);
        const card = document.querySelector('[data-tour="detail-documents"] [data-peek]')
          ?.closest("div[style*='cursor']");
        fire.hover(card); await wait(1400);
        return () => fire.unhover(card);
      } },

    { section: "Inside a project",
      selector: '[data-tour="detail-sitevisit"]',
      reveal: openDetailTab("sitevisit"),
      title: "What it looks like on site",
      body: "Photos and video from site visits, running as a slideshow. Click a frame for full screen, or download any one on its own." },

    // ── Make it yours ──────────────────────────────────────────────────
    // interactive: the spotlight lets clicks through so the guest can press
    // this as often as they like. Nothing is required — Done moves on regardless.
    // Only in the Original: a living theme has one light, so it has no sun and moon switch.
    ...(activeTheme() ? [] : [{ section: "Make it yours", page: "cmd", tab: "budgeting",
      selector: '[data-tour="theme-toggle"]',
      interactive: true,
      doneLabel: true,
      title: "Light or dark, your choice",
      body: "Go on, press it. Switch as many times as you like — I'll wait. When you've settled on one, press Done." }]),

    // ── Done ───────────────────────────────────────────────────────────
    { section: "Done", page: "cmd", tab: "budgeting",
      selector: '[data-tour="assistant-launcher"]',
      title: "And this is me",
      body: "That's the tour. Anything you want to know about the portfolio — a figure, a project, a risk, why two numbers disagree — I'm right here. Just ask." },
  ];
}

/* ═══════════════════════════════════════════════════════════════════════════
   PROJECT MANAGER TOUR (6 Oct 2026, PMO). Desktop only, like the guest tour.

   What a PM may actually save, checked against RLS on 6 Oct 2026:
     project_tasks  tasks_write: is_pmo() OR is_assigned(project_id)   → WBS
     comments       comments_insert: is_assigned(project_id) …         → Updates
     past_pm_messages / past_project_updates: own past projects        → Past chat
     project_attachments: PMO only; projects: update PMO only.
   So no caption claims a PM can upload a file or edit a project.

   Pages a PM can't open (Dashboard, Campus, Performance, Risks, Timeline,
   Cashflows) are never visited. The Past Projects step is included only for a
   PM who manages past projects (hasPast).
   ═══════════════════════════════════════════════════════════════════════════ */
export function pmSteps({ hasPast = false } = {}) {
  return [
    // ── Your projects ──────────────────────────────────────────────────
    { section: "Your projects", page: "proj", leaveProject: true,
      selector: '[data-tour="projects-table"]',
      title: "Your projects",
      body: "These are the projects assigned to you, and only those. Everything you see here is yours to follow." },

    { section: "Your projects", page: "proj",
      selector: '[data-tour="projects-filters"]',
      title: "Find one fast",
      body: "Type in the box under any heading, or pick a stage, to narrow the list. Click a heading to sort by it." },

    // ── Inside your project ────────────────────────────────────────────
    { section: "Inside your project", page: "proj", openProject: true,
      selector: '[data-tour="detail-hero"]',
      title: "One of your projects",
      body: "I've opened one of yours. Stage, priority, value and dates sit across the top; the tabs below hold the rest." },

    { section: "Inside your project",
      selector: '[data-tour="detail-financials"]',
      reveal: openDetailTab("financials"),
      title: "The money side",
      body: "SU requested, DF recommended, approved and released, as Finance records them. The PMO keeps these figures up to date, so tell us if something looks wrong." },

    { section: "Inside your project",
      selector: '[data-tour="detail-timeline"]',
      reveal: openDetailTab("timeline"),
      title: "How far it has come",
      body: "The approval journey: the PDD, then DF, ED and MT review, then approved. Only real dates are shown." },

    { section: "Inside your project",
      selector: '[data-tour="detail-wbs"]',
      reveal: openDetailTab("wbs"),
      title: "Your main job: the work breakdown",
      body: "Break the work into tasks with start and finish dates, and keep the % complete up to date as the work moves. This is how the PMO sees your progress." },

    { section: "Inside your project",
      selector: '[data-tour="wbs-actions"]',
      title: "Add your first task",
      body: "Press Add task to begin, and nest sub-tasks under a parent. Prefer Excel? Download the Template, fill it in and Import it. You can try it right after the tour." },

    { section: "Inside your project",
      selector: '[data-tour="detail-documents"]',
      reveal: openDetailTab("documents"),
      title: "The paperwork",
      body: "The project's papers: PDD, quotations, approvals. Click one to read it, or use the download icon to save a copy. Only the PMO uploads here, so send new documents to us." },

    { section: "Inside your project",
      selector: '[data-tour="detail-sitevisit"]',
      reveal: openDetailTab("sitevisit"),
      title: "On site",
      body: "Photos and video from site visits. Click any frame to see it full screen." },

    // ── About the PMO ──────────────────────────────────────────────────
    { section: "About the PMO", page: "team", leaveProject: true,
      selector: '[data-tour="team-about"]',
      title: "Who we are",
      body: "This is the PMO, the Project Management Office. We review every PDD, track all CAPEX projects through approval and delivery, and support you along the way." },

    { section: "About the PMO", page: "team",
      selector: '[data-tour="team-contact"]',
      title: "How to reach us",
      body: "Need a person rather than the portal? Our email, phone and office hours are here. For anything about one of your projects there's a better way. Let me show you." },

    // ── Talking to the PMO ─────────────────────────────────────────────
    { section: "Talking to the PMO", page: "upd",
      selector: '[data-tour="updates-page"]',
      title: "Updates: talk to the PMO here",
      body: "Post progress, problems or questions on the project they belong to. The PMO sees it and replies here, and it stays on record. \"New\" marks what you haven't read yet." },

    ...(hasPast ? [
      { section: "Talking to the PMO", page: "past",
        selector: '[data-tour="past-views"]',
        title: "Earlier projects",
        body: "These are the earlier projects you managed. When the PMO asks for an update, open a project to reply on its own thread, or press Chat with PMO to answer about all of them at once. Your reply reaches the PMO by email too." },
    ] : []),

    // ── Your account ───────────────────────────────────────────────────
    { section: "Your account",
      selector: '[data-tour="account-tools"]',
      title: "Your account",
      body: "Change your password here, turn on notifications, and, if this computer supports it, sign in with your fingerprint or face. The sun and moon button at the top switches light and dark." },

    // ── Done ───────────────────────────────────────────────────────────
    { section: "Done", page: "proj",
      selector: '[data-tour="assistant-launcher"]',
      title: "And this is me",
      body: "That's the tour. Ask me anything about your projects: a date, a figure, what's overdue. You can take the tour again any time from the sidebar." },
  ];
}
