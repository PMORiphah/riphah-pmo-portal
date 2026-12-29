// A visitor's own project list: the words people use in such lists, and what they are in the portal.
// Everything here is lower case; key() brings a cell or a heading into the same form.

export const key = (v) => {
  const t = String(v ?? "").replace(/\s+/g, " ").trim().toLowerCase();
  return t === "-" || t === "–" ? "" : t;                      // a dash means "nothing" in most lists
};

const byWord = (groups) => new Map(Object.entries(groups).flatMap(([value, list]) => list.map((w) => [w, value])));

// ── stage ──
// The words of the languages the headings are known in, "|" between them. Endings ("terminada", "terminés") are evened out in readStage().
const words = (text) => text.split(/[|\n]/).map((w) => w.trim()).filter(Boolean);
// Work is going on: the project is approved, and it has begun on its planned start.
export const UNDER_WAY = new Set([...words(`
mobilising | mobilizing | mobilisation | mobilization | mobilising on site | works started | work started | groundworks | foundations | substructure | superstructure | first fix | second fix | finishes | internal fit-out | demolition | installation | installing
refurbishment | making good | punch list | punchlist | de-snagging | handing over | handover | in handover | closing out | nearly complete | almost complete | late | behind | behind programme | behind program | overdue | slipping | off track | at risk | on programme | on time | ahead | ahead of schedule | ahead of programme
uat | in uat | user acceptance testing | user testing | pilot | piloting | in pilot | pilot phase | rollout | roll-out | roll out | rolling out | in rollout | deployment | deploying | in deployment | development | in development | build | in build | building | build phase | configuration | migration | in migration | hypercare | in testing | in test | in work | incomplete | not complete | partly complete | partially complete | part complete | phased opening | live on site | working
läuft | läuft noch | am laufen | in umsetzung | umsetzung | wird umgesetzt | in durchführung | durchführung | in realisierung | realisierung | gestartet | begonnen | angefangen | aktiv | im gange | baustelle | in test | testphase | pilotphase | verspätet | verzögert | im verzug | in verzug | im rückstand
en travaux | travaux en cours | en chantier | en construction | en réalisation | en exécution | en cours d'exécution | en cours de réalisation | en déploiement | démarré | lancé | commencé | actif | en retard | retardé
en marcha | en obra | en obras | en construcción | en proceso | en desarrollo | en progreso | iniciado | comenzado | activo | atrasado | retrasado | con retraso | en retraso
in esecuzione | in lavorazione | in costruzione | in realizzazione | lavori in corso | avviato | iniziato | attivo | in ritardo
em curso | em execução | em obra | em obras | em construção | em progresso | em desenvolvimento | ativo | em atraso
lopend | loopt | bezig | gestart | begonnen | in aanbouw | in bouw | onderhanden | actief | vertraagd`),
  "in progress", "in-progress", "work in progress", "wip", "ongoing", "on-going", "on going", "started", "under way",
  "underway", "running", "active", "in execution", "execution", "executing", "in delivery", "delivery", "under construction", "in construction",
  "construction", "construction phase", "under implementation", "in implementation", "implementation", "on site", "on-site", "onsite", "mobilised",
  "mobilized", "commissioning", "testing", "testing and commissioning", "snagging", "fit-out", "fit out", "on track", "on schedule", "delayed",
  "behind schedule", "in ausführung", "im bau", "in bearbeitung", "in arbeit", "laufend", "en cours", "en curso", "en ejecución", "in corso", "em andamento", "in uitvoering"]);
// Nothing has begun: approved where the list holds an approved budget, else at the start of the portal's chain.
export const NOT_BEGUN = new Set([...words(`
not commenced | not yet commenced | yet to commence | to commence | to start | awaiting start | waiting to start | ready to start | not begun | to do | todo | backlog | queued | programmed | pending | pending start | concept design | detailed design | technical design | preconstruction | design stage | mobilisation pending
nicht begonnen | noch nicht begonnen | nicht gestartet | noch nicht gestartet | offen | vorgesehen | in vorbereitung | vorbereitung | anstehend | zukünftig | terminiert | in konzeption
à venir | à faire | à lancer | à démarrer | non démarré | pas démarré | non commencé | pas commencé | programmé | en projet | en étude | en préparation | en conception
no iniciado | sin iniciar | sin empezar | por iniciar | por empezar | pendiente | previsto | programado | en diseño | en planificación | en preparación | futuro
non iniziato | da iniziare | da avviare | non avviato | programmato | in progettazione | in pianificazione | in preparazione
não iniciado | por iniciar | a iniciar | pendente | planeado | em projeto | em projecto | em planejamento | em planeamento | em preparação
niet gestart | nog niet gestart | niet begonnen | nog niet begonnen | te starten | in voorbereiding | in ontwerp | ingepland | toekomstig`),
  "planned", "planning", "in planning", "not started", "not yet started", "yet to start", "to be started", "upcoming",
  "future", "scheduled", "design", "in design", "feasibility", "business case", "pre-construction", "in planung", "geplant", "planifié", "prévu", "planificado", "pianificato", "planejado", "gepland"]);

export const STAGES = byWord({
  pdd_not_submitted: ["pdd_not_submitted", "pdd not submitted", "not submitted", "not yet submitted", "no pdd", "pdd pending", "proposal not submitted", "proposal not yet submitted", "no proposal", "proposal pending", "awaiting proposal", "new", "idea", "concept", "draft"],
  identified: [...words("bidding | out to bid | under consideration | applied | application submitted | eingereicht | beantragt | vorgeschlagen | soumis | proposé | demandé | propuesto | presentado | solicitado | proposto | richiesto | presentato | submetido | ingediend | voorgesteld | aangevraagd"), "identified", "pdd submitted", "proposal submitted", "submitted", "proposed", "proposal", "pipeline", "requested", ...NOT_BEGUN],
  df_review: ["df_review", "df review", "finance review", "finance", "with finance", "director finance", "under review", "in review", "pending approval", "awaiting approval",
    "approval pending", "for approval", "submitted for approval", "in approval",
    ...words(`not approved | not yet approved | unapproved | awaiting funding | awaiting sign-off | awaiting sign off | awaiting decision | awaiting permission | awaiting planning permission | awaiting board approval | with the board | with board | under evaluation | under assessment | planning submitted | waiting for approval | waiting
in prüfung | zur prüfung | in genehmigung | zur genehmigung | in freigabe | zur freigabe | genehmigung ausstehend | freigabe ausstehend | wartet auf genehmigung | wartet auf freigabe | en attente de validation | en attente d'approbation | en validation | en cours de validation | à valider | à approuver
pendiente de aprobación | en aprobación | en revisión | en trámite | en evaluación | in approvazione | in attesa di approvazione | da approvare | in revisione | in valutazione | em aprovação | aguardando aprovação | a aguardar aprovação | em análise | em revisão | em avaliação
ter goedkeuring | wacht op goedkeuring | in beoordeling | in afwachting van goedkeuring`)],
  ed_review: ["ed_review", "ed review", "executive review", "executive approval"],
  mt_review: ["mt_review", "mt review", "management review", "management approval", "board approval pending"],
  approved: ["approved", "sanctioned", "authorised", "authorized", "funded", "budget approved", "awarded", "contract awarded", "contracted",
    "tender", "tendering", "out to tender", "procurement", "in procurement", ...words(`tender awarded | tender accepted | contract let | contract award | signed off | go-ahead given | green light | ordered | on order | contract signed | in tender | genehmigt | freigegeben | bewilligt | beauftragt | vergeben | ausschreibung | in ausschreibung | bestellt | approuvé | validé | accepté | attribué | commandé | en appel d'offres
aprobado | autorizado | adjudicado | contratado | en licitación | approvato | autorizzato | aggiudicato | appaltato | in gara | aprovado | em licitação | goedgekeurd | gegund | in aanbesteding | aanbesteding | besteld`), ...UNDER_WAY],
  closed: ["closed", "completed", "complete", "done", "finished", "handed over", "closed out", "delivered", "commissioned", "operational", "in use",
    "in operation", "abgeschlossen", "fertig", "fertiggestellt", "terminé", "achevé", "terminado", "finalizado", "completado", "completato", "concluído", "gereed",
    ...words(`practical completion | practically complete | practical completion achieved | pc achieved | substantial completion | substantially complete | works complete | works completed | work complete | all done | taken over | defects | in defects | defects period | defects liability | defects liability period | in defects period | dlp | dlp running | in dlp | warranty | in warranty | warranty period | retention period | final account | final accounts
live | gone live | went live | now live | in production | in service | released | deployed | rolled out | implemented | opened | open to the public | ended | archived | closed off
erledigt | beendet | vollendet | abgenommen | übergeben | in betrieb | produktiv | livré | clôturé | clos | réceptionné | fini | mis en service | en service | complété | concluido | cerrado | entregado | acabado | en servicio | terminato | concluso | chiuso | finito | consegnato | collaudato | ultimato | encerrado | entregue | klaar | afgerond | voltooid | opgeleverd | afgesloten | afgewerkt | in gebruik`)],
  // Stopped for now: whether it is approved is told by what was done so far (planImport.js), and nobody can say that it runs.
  held: words(`on hold | hold | held | on-hold | paused | suspended | stopped | stalled | halted | deferred | postponed | parked | frozen | dormant | shelved
gestoppt | pausiert | ruht | ruhend | angehalten | zurückgestellt | verschoben | unterbrochen | suspendu | en pause | arrêté | gelé | reporté | en attente | suspendido | en pausa | pausado | detenido | parado | paralizado | aplazado | sospeso | in pausa | fermo | bloccato | rinviato | suspenso | em pausa | paralisado | adiado
gepauzeerd | opgeschort | stilgelegd | uitgesteld | in de wacht`),
});
/** The portal's own names for the stages: they need no explanation in the preview. */
export const OWN_STAGE_WORDS = new Set(["pdd not submitted", "pdd_not_submitted", "pdd submitted", "identified", "df review", "df_review", "ed review", "ed_review",
  "mt review", "mt_review", "approved", "closed",
  "proposal not submitted", "proposal submitted", "finance review", "executive review", "management review"]);
const LATE_WORDS = new Set(words("delayed | behind schedule | late | behind | behind programme | behind program | overdue | slipping | verspätet | verzögert | im verzug | in verzug | im rückstand | en retard | retardé | atrasado | retrasado | con retraso | en retraso | in ritardo | em atraso | vertraagd"));
/** Given up: neither approved nor finished. The portal has no stage for it, so the preview says what becomes of such a project. */
export const GIVEN_UP = /cancel|reject|declin|refus|withdr|abandon|abbandon|dropped|scrapped|aborted|abgebrochen|storniert|abgesagt|abgelehnt|gestrichen|annul|anulad|annullat|geannuleerd|vervallen|afgewezen/i;

/** A stage as written in the list → { stage, late } or null. Numbering and remarks around it do not matter ("3. In progress (60%)"). */
export function readStage(text, chosen) {
  if (CHOSEN[chosen]) return { ...CHOSEN[chosen], chosen, word: statusKey(text), late: false };
  const t = key(text), bare = statusKey(text);
  // "Awarded, not commenced", "On site - snagging": the parts say it, and "not begun" is the part that counts
  const parts = bare.split(/ ?[,;/|–] ?| - |: /).map(knownStatus).filter(Boolean);
  const word = knownStatus(t) || knownStatus(bare) || knownStatus(bare.replace(/^(?:(?:the )?(?:works?|project|contract|site|status|currently|now) )+(?:is |are )?/, "")) || parts.find((w) => NOT_BEGUN.has(w)) || parts[0];
  if (!word) return null;
  const held = STAGES.get(word) === "held", awarded = NOT_BEGUN.has(word) && parts.some((w) => STAGES.get(w) === "approved");
  return { stage: held ? "identified" : awarded ? "approved" : STAGES.get(word), word, held, late: LATE_WORDS.has(word), underWay: UNDER_WAY.has(word), notBegun: NOT_BEGUN.has(word) };
}
/** A status word without its number and the remark behind it: the visitor's choice of what it means holds for all of these. */
export const statusKey = (text) => key(text).replace(/^(?:stage |phase )?\d{1,2} ?[-–.:)] ?/, "").replace(/ ?\([^)]*\)$/, "").replace(/[.!…]+$/, "").trim();
/** As it stands, or with the ending of the dictionary: "démarrée" → "démarré", "finalizada" → "finalizado", "completata" → "completato". */
const knownStatus = (t) => [t, t.replace(/(?:ées|ée|és)$/, "é"), t.replace(/([adist])(?:as|os|a|i|e)$/, "$1o"), t.replace(/e?s$/, "")].find((w) => STAGES.has(w));
/** What the visitor can say of a word of their list ("What your words mean"). */
export const STATUS_CHOICES = [["not_started", "Not started"], ["waiting", "Waiting for approval"], ["running", "Approved, work goes on"], ["done", "Finished"]];
const CHOSEN = { not_started: { stage: "identified", notBegun: true }, waiting: { stage: "df_review" }, running: { stage: "approved", underWay: true }, done: { stage: "closed" } };
/** The same four for a word as it was read; "" = none of them says it (approved, but nobody knows whether work has begun; on hold). */
export const meaningOf = (s) => s.chosen || (s.held ? "" : s.underWay ? "running" : s.stage === "closed" ? "done" : s.notBegun || s.stage === "pdd_not_submitted" ? "not_started" : s.stage === "approved" ? "" : "waiting");

// ── priority, health, yes and no ──
export const PRIORITIES = byWord({
  top_priority: ["top_priority", "top priority", "top", "1st", "1st priority", "first", "first priority", "1", "p1", "high", "highest", "very high", "critical", "urgent", "must have"],
  second_priority: ["second_priority", "second priority", "second", "2nd", "2nd priority", "2", "p2", "medium", "normal", "should have"],
  third_priority: ["third_priority", "third priority", "third", "3rd", "3rd priority", "3", "p3", "low", "lowest", "could have"],
  carry_forward: ["carry_forward", "carry forward", "carryforward", "carried forward"],
});
export const OWN_PRIORITY_WORDS = new Set(["top_priority", "second_priority", "third_priority", "carry_forward", "1st priority", "2nd priority", "3rd priority", "carry forward"]);
export const SCHEDULE_WORDS = new Map([...byWord({
  not_started: ["not_started", "not started", "not yet started"],
  on_time: ["on_time", "on time", "on track", "on schedule", "ahead", "ahead of schedule", "green"],
  delayed: ["delayed", "late", "behind", "behind schedule", "overdue", "off track", "red"],
}), ["amber", ""], ["yellow", ""], ["at risk", ""]]);           // "" = the portal works it out from dates and progress
export const BUDGET_WORDS = byWord({
  not_started: ["not_started", "not started"],
  within: ["within", "within budget", "in budget", "on budget", "under budget", "green"],
  over: ["over", "over budget", "above budget", "overspent", "red"],
});
export const YES_NO = byWord({ yes: ["yes", "y", "true", "t", "1", "x", "✓", "✔", "☑", "ja"], no: ["no", "n", "false", "f", "0", "", "✗", "✘", "☐", "nein", "n/a"] });
export const YES_NO_FIELDS = new Set(["is_carry_forward", "scope_change", "pcr", "payments_pending"]);

// ── columns ──
export const MONEY_FIELDS = ["su_requested_amount", "df_recommended_amount", "bac", "amount_released", "payments_made", "actual_cost"];
export const DATE_FIELDS = new Set(["start_date", "end_date", "actual_start_date", "actual_end_date", "budget_release_date", "pcd_received_date"]);
export const FINISH_DATES = new Set(["end_date", "actual_end_date", "pcd_received_date"]);
/** "Budget" alone can be the requested, the recommended or the approved amount: the plan decides (planImport.js). */
export const BUDGET = "budget";

// More names for the portal's columns, close ones that mean exactly the same …
const SAME = {
  end_date: ["planned finish", "planned finish date"],
  actual_end_date: ["actual finish", "actual finish date"],
  su_requested_amount: ["requested", "requested amount", "requested budget", "amount requested"],
  df_recommended_amount: ["recommended", "recommended amount", "recommended budget", "finance recommended", "finance recommended (m)"],
  bac: ["approved budget", "approved amount", "approved value", "approved sum", "amount approved", "budget approved", "sanctioned budget", "sanctioned amount"],
  amount_released: ["budget released", "funds released", "released to date"],
  actual_cost: ["actual cost", "actual cost (m)", "actual costs"],
  pcr: ["change request", "change requests"],
  pcd_received_date: ["handed over on"],
};
// … and looser ones, strongest first: when two columns could be the same field, the earlier name wins and the other falls back to its
// second field ("store name" is the project where the list has no other name for it, else the site).
const LOOSE = `
project title:name | title:name | project:name | location:campus:region_name | start:start_date | finish date:end_date | end:end_date | finish:end_date
due date:end_date | due:end_date | budget:budget | total budget:budget | project budget:budget | planned budget:budget | estimated budget:budget
budget amount:budget | capex budget:budget | estimated cost:budget | cost estimate:budget | project cost:budget | total cost:budget
project value:budget | contract value:budget | contract sum:budget | capital cost:budget | capex:budget | estimate:budget | cost:budget | est:budget | est.:budget
value:budget | amount:budget | scheme name:name | scheme title:name | scheme:name | building works:name | works:name | job name:name | job:name
initiative:name | work package:name | activity:name | projektname:name | projekt:name | bauvorhaben:name | store name:name:campus
store:name:campus | shop:name:campus | project description:name:notes | description:name:notes | comments:notes | comment:notes | remark:notes
scope:notes | details:notes | commentary:notes | latest update:notes | bemerkung:notes | bemerkungen:notes | project ref:code
project reference:code | projektnummer:code | ref:code | reference:code | id:code | site name:campus | site/location:campus
location/site:campus | hospital:campus | school:campus | branch:campus | plant:campus | depot:campus | facility:campus | property:campus
building:campus | district:campus:region_name | town:campus:region_name | city:campus:region_name | standort:campus | country:region_name | county:region_name
province:region_name | start on site:start_date | works start:start_date | start of works:start_date | construction start:start_date
baseline start:start_date | beginn:start_date | planned completion:end_date | planned completion date:end_date | target completion:end_date
target completion date:end_date | target date:end_date | completion date:end_date | expected completion:end_date | forecast completion:end_date
forecast finish:end_date | baseline finish:end_date | baseline end:end_date | completion:end_date:pct_complete | handover:end_date | handover date:end_date
opening date:end_date | ende:end_date | completed on:actual_end_date | date completed:actual_end_date | progress %:pct_complete
progress (%):pct_complete | % progress:pct_complete | % done:pct_complete | percent done:pct_complete | % completed:pct_complete
percentage complete:pct_complete | completion %:pct_complete | completion (%):pct_complete | physical progress:pct_complete | complete:pct_complete | done:pct_complete
fertigstellung %:pct_complete | fortschritt:pct_complete | spent to date:actual_cost | spend to date:actual_cost | actual spend:actual_cost
actual spend to date:actual_cost | actual cost to date:actual_cost | cost to date:actual_cost | costs to date:actual_cost
expenditure to date:actual_cost | expenditure:actual_cost | actuals:actual_cost | spent:actual_cost | spend:actual_cost | ist-kosten:actual_cost
paid to date:payments_made | paid:payments_made | payments:payments_made
disbursed:amount_released | approved:bac:workflow_stage | sanctioned:bac:workflow_stage | project manager:manager | project lead:manager | project leader:manager | pm:manager | pm name:manager
superintendent:manager | job superintendent:manager | site superintendent:manager | general superintendent:manager | supt:manager | supt.:manager | site manager:manager | site agent:manager | resident engineer:manager | foreman:manager | general foreman:manager | site foreman:manager
engineer in charge:manager | responsible engineer:manager | project engineer:manager | project owner:manager | manager:manager
delivery manager:manager | responsible:manager | responsible person:manager | person responsible:manager | assigned to:manager | owner:manager:segment_name
lead:manager | contact:manager | projektleiter:manager | projektleitung:manager | project status:workflow_stage | current status:workflow_stage
project stage:workflow_stage | stage/status:workflow_stage | status/stage:workflow_stage | phase:workflow_stage | department:cost_center_name
dept:cost_center_name | division:cost_center_name | business unit:cost_center_name | directorate:cost_center_name | abteilung:cost_center_name
programme:sector_name | program:sector_name | portfolio:sector_name | category:sector_name | project category:sector_name | client:segment_name
company:segment_name | entity:segment_name | rag:manual_schedule_flag | rag status:manual_schedule_flag | health:manual_schedule_flag
schedule status:manual_schedule_flag | budget status:manual_budget_flag | priority level:priority | budget year:fiscal_year | year:fiscal_year
strategic objective:strategic_priority | strategic theme:strategic_priority | kosten:budget | gesamtkosten:budget | plankosten:budget
priorität:priority | kategorie:sector_name | verantwortlich:manager | gestartet:actual_start_date | item:name | line item:name
item description:name:notes | asset:name | asset name:name | task:name
name of project:name | name of the project:name | name of work:name | name of works:name | name of scheme:name | task name:name | projects:name | schemes:name | capital project:name
project/task:name | project name/description:name | project title/description:name | initiative name:name | work:name | project location:campus | sites:campus | locations:campus | campuses:campus | place:campus | places:campus | place of work:campus | project site:campus | site location:campus
campus name:campus | premises:campus | office:campus | address:campus | state:region_name
allocated budget:budget | budget allocated:budget | budget allocation:budget | allocation:budget | allocated:budget | allocated amount:budget | revised budget:budget | current budget:budget
latest budget:budget | original budget:budget | initial budget:budget | baseline budget:budget | annual budget:budget | capital budget:budget | funding:budget | total funding:budget | grant:budget
grant amount:budget | costs:budget | total costs:budget | total project cost:budget | total estimated cost:budget | total amount:budget | total value:budget | contract amount:budget
contract price:budget | order value:budget | po value:budget | po amount:budget | proposed budget:su_requested_amount | proposed amount:su_requested_amount | proposed cost:su_requested_amount
budget requested:su_requested_amount | budget request:su_requested_amount | requested cost:su_requested_amount | requested capex:su_requested_amount | requested funding:su_requested_amount
funding requested:su_requested_amount | request amount:su_requested_amount | ask:su_requested_amount | budget recommended:df_recommended_amount | endorsed budget:df_recommended_amount
approved cost:bac | approved capex:bac | approved funding:bac | approved total:bac | approved budget amount:bac | sanctioned cost:bac | sanctioned value:bac | authorised budget:bac
authorized budget:bac | authorised amount:bac | authorized amount:bac | board approved:bac | funds disbursed:amount_released | amount disbursed:amount_released | disbursements:amount_released
drawn down:amount_released | released amount:amount_released | released budget:amount_released | funds drawn:amount_released | total released:amount_released
released on:budget_release_date | date released:budget_release_date | funds released on:budget_release_date | budget released on:budget_release_date | release of funds:budget_release_date
actual:actual_cost | actual costs to date:actual_cost | costs incurred:actual_cost | cost incurred:actual_cost | amount spent:actual_cost | spent amount:actual_cost | budget spent:actual_cost
total spent:actual_cost | total spend:actual_cost | spent so far:actual_cost | ytd spend:actual_cost | spend ytd:actual_cost | ytd actual:actual_cost | ytd actuals:actual_cost | actual spent:actual_cost
actual expenditure:actual_cost | expenses:actual_cost | expenditures:actual_cost
amount paid:payments_made | paid amount:payments_made | total paid:payments_made | payments to date:payments_made | paid out:payments_made
approval status:workflow_stage | approval:workflow_stage | state of project:workflow_stage | overall progress:pct_complete | work progress:pct_complete | progress to date:pct_complete
physical:pct_complete | percentage:pct_complete | percent:pct_complete | work done:pct_complete | work completed:pct_complete | completed:actual_end_date:pct_complete
project mgr:manager | proj. manager:manager | proj manager:manager | project manager name:manager | manager name:manager | name of manager:manager | project coordinator:manager | coordinator:manager
supervisor:manager | in charge:manager | incharge:manager | in-charge:manager | person in charge:manager | project in charge:manager | project officer:manager | project sponsor:manager | sponsor:manager
customer:segment_name | function:cost_center_name | team:cost_center_name | unit/department:cost_center_name | department/unit:cost_center_name | service area:sector_name | workstream:sector_name
deadline:end_date | target:end_date | go-live:end_date | go live:end_date | commencement:start_date | commencement date:start_date | kick-off:start_date | kickoff:start_date | begin:start_date | begins:start_date
date of commencement:start_date | date of completion:end_date | ends:end_date | started on:actual_start_date | date started:actual_start_date | actual commencement:actual_start_date | actual completion:actual_end_date
actual completion date:actual_end_date | completed date:actual_end_date | finished on:actual_end_date | months:duration_months | duration:duration_months | ranking:priority | importance:priority | urgency:priority
projet:name | nom du projet:name | intitulé:name | montant:budget | coût:budget | coût total:budget | dépensé:actual_cost | début:start_date | date de début:start_date | fin:end_date | date de fin:end_date
statut:workflow_stage | avancement:pct_complete | responsable:manager | chef de projet:manager | lieu:campus | ville:campus | proyecto:name | nombre del proyecto:name | nombre:name | presupuesto:budget
importe:budget | costo:budget | coste:budget | gastado:actual_cost | inicio:start_date | fecha de inicio:start_date | fecha de fin:end_date | fecha fin:end_date | estado:workflow_stage | avance:pct_complete
ubicación:campus | ciudad:campus | progetto:name | inizio:start_date | fine:end_date | stato:workflow_stage | avanzamento:pct_complete | projeto:name | orçamento:budget | início:start_date | fim:end_date
begroting:budget | locatie:campus | projectleider:manager
gm:manager | general manager:manager | project director:manager | assignee:manager | assigned:manager | led by:manager | lead by:manager | run by:manager | managed by:manager | handled by:manager | overseen by:manager | looked after by:manager | accountable:manager | accountable person:manager | accountable owner:manager | champion:manager | pic:manager | point of contact:manager | foreperson:manager | who:manager | site lead:manager
leiter:manager | leiterin:manager | leitung:manager | projektleiterin:manager | projektleiter/in:manager | bauleiter:manager | bauleitung:manager | verantwortliche:manager | verantwortlicher:manager | verantwortliche person:manager | verantwortung:manager | projektverantwortlicher:manager | projektverantwortung:manager | zuständig:manager | zuständige person:manager | ansprechpartner:manager | betreuer:manager
responsable du projet:manager | responsable projet:manager | responsable de projet:manager | cheffe de projet:manager | directeur de projet:manager | chef de chantier:manager | conducteur de travaux:manager | chargé de projet:manager | pilote:manager | encargado:manager | jefe de proyecto:manager | jefe de obra:manager | director de proyecto:manager | director de obra:manager | gerente:manager | gerente de proyecto:manager | responsable del proyecto:manager | gestor:manager
responsabile:manager | responsabile di progetto:manager | responsabile progetto:manager | capo progetto:manager | capoprogetto:manager | direttore lavori:manager | direttore dei lavori:manager | referente:manager | responsável:manager | responsável pelo projeto:manager | gerente do projeto:manager | gestor do projeto:manager | coordenador:manager | líder:manager | verantwoordelijke:manager | verantwoordelijk:manager | uitvoerder:manager | projectmanager:manager | trekker:manager
station:campus | terminal:campus | clinic:campus | hotel:campus | hotel name:campus | resort:campus | warehouse:campus | yard:campus | stand:workflow_stage | situation:workflow_stage | state of play:workflow_stage | where we are:workflow_stage | progress status:workflow_stage | état:workflow_stage | état d'avancement:workflow_stage | situación:workflow_stage | situação:workflow_stage
ist:actual_cost | ist kosten:actual_cost | istkosten:actual_cost
jobs:name | job title:name | job description:name:notes | contract name:name | contract title:name | engagement:name | engagement name:name | epic:name | programme of works:name | capital scheme:name | works description:name:notes | description of works:name:notes
jobsite:campus | job site:campus | jobsite name:campus | jobsite address:campus | job site address:campus | job location:campus | job address:campus | site address:campus | project address:campus | works location:campus | location of works:campus
location name:campus | building name:campus | hospital site:campus | hospital name:campus | school name:campus | estate:campus | college:campus | ward:campus:region_name | block:campus | borough:region_name | parish:region_name | emirate:region_name | governorate:region_name | wilayat:region_name | territory:region_name
contract:budget | current contract:budget | current contract value:budget | current contract amount:budget | current contract sum:budget | revised contract value:budget | revised contract amount:budget | revised contract sum:budget | adjusted contract value:budget | contract award value:budget
award value:budget | award amount:budget | awarded value:budget | awarded amount:budget | original contract value:budget | original contract amount:budget | original contract sum:budget | original contract:budget | tender sum:budget | tender value:budget | tender price:budget | tender amount:budget | contract cost:budget | job value:budget | job cost:budget
scheme value:budget | scheme cost:budget | scheme budget:budget | scheme estimate:budget | works value:budget | value of works:budget | business case value:budget | grant value:budget | capital allocation:budget | capital value:budget | capital estimate:budget | quoted price:budget | quote:budget
ntp:start_date | ntp date:start_date | ntp issued:start_date | notice to proceed:start_date | notice to proceed date:start_date | date of ntp:start_date | mobilisation:start_date | mobilization:start_date | mobilisation date:start_date | mobilization date:start_date | start on site date:start_date | on site date:start_date
site possession:start_date | possession date:start_date | possession of site:start_date | date of possession:start_date | site start:start_date | site start date:start_date | contract start:start_date | contract start date:start_date | groundbreaking:start_date | break ground:start_date
substantial completion:end_date | substantial completion date:end_date | date of substantial completion:end_date | practical completion:end_date | practical completion date:end_date | date of practical completion:end_date | pc date:end_date | final completion:end_date | final completion date:end_date | sectional completion:end_date
taking over:end_date | taking-over:end_date | taking over date:end_date | taking-over date:end_date | time for completion:end_date | contract finish:end_date | go-live date:end_date | go live date:end_date | in service date:end_date | occupancy date:end_date | open date:end_date
actual substantial completion:actual_end_date | actual practical completion:actual_end_date | actual pc date:actual_end_date | actual handover:actual_end_date | actual handover date:actual_end_date | actual ntp:actual_start_date | actual ntp date:actual_start_date | actual start on site:actual_start_date | actual go-live:actual_end_date
pct complete:pct_complete | pct done:pct_complete | pct. complete:pct_complete | % comp:pct_complete | % comp.:pct_complete | % physical:pct_complete | % works complete:pct_complete | works % complete:pct_complete | works complete:pct_complete | percent completed:pct_complete | percentage done:pct_complete | percentage completed:pct_complete | physical completion:pct_complete | physical % complete:pct_complete | site progress:pct_complete | actual progress:pct_complete
paid so far:payments_made | paid ytd:payments_made | ytd paid:payments_made | ytd payments:payments_made | payments ytd:payments_made | paid amount to date:payments_made | amount paid to date:payments_made | total paid to date:payments_made | total payments:payments_made | total payments made:payments_made | payment:payments_made | payment made:payments_made | payment to date:payments_made | payments to contractor:payments_made
paid to contractor:payments_made | payments to suppliers:payments_made | paid to suppliers:payments_made | payments issued:payments_made | cash paid:payments_made | cash paid out:payments_made | paid out to date:payments_made | invoiced and paid:payments_made | invoiced & paid:payments_made | invoiced/paid:payments_made | billed and paid:payments_made | billed & paid:payments_made | invoices paid:payments_made | paid invoices:payments_made | value paid:payments_made | budget paid:payments_made
bezahlt:payments_made | payé:payments_made | pagado:payments_made | pagato:payments_made | betaald:payments_made
job cost to date:actual_cost | total cost to date:actual_cost | total costs to date:actual_cost | cost incurred to date:actual_cost
job status:workflow_stage | scheme status:workflow_stage | contract status:workflow_stage | works status:workflow_stage | project phase:workflow_stage | current phase:workflow_stage | current stage:workflow_stage | job phase:workflow_stage | gateway:workflow_stage | riba stage:workflow_stage
project mgr.:manager | proj. mgr.:manager | proj. mgr:manager | proj mgr:manager | sro:manager | senior responsible owner:manager | senior responsible officer:manager | product owner:manager | scrum master:manager | budget holder:manager | lead officer:manager | responsible officer:manager | principal investigator:manager | estates manager:manager | clerk of works:manager | project administrator:manager
project client:segment_name | client name:segment_name | client/owner:segment_name | owner/client:segment_name | customer name:segment_name | employer:segment_name | client organisation:segment_name | client organization:segment_name | end client:segment_name | trust:segment_name | authority:segment_name | council:segment_name | agency:segment_name
faculty:cost_center_name | service:cost_center_name | service line:cost_center_name | capital programme:sector_name | capital program:sector_name | work type:sector_name | type of work:sector_name | job type:sector_name | asset class:sector_name
billed to date:amount_released | invoiced to date:amount_released | certified to date:amount_released | billed:amount_released | invoiced:amount_released | certified:amount_released | drawn:amount_released | draws:amount_released | drawn to date:amount_released | draws to date:amount_released | drawdown:amount_released | drawdown to date:amount_released
amount billed:amount_released | total billed:amount_released | amount invoiced:amount_released | total invoiced:amount_released | amount certified:amount_released | total certified:amount_released | certified value:amount_released | value certified:amount_released | billings:amount_released | progress billings:amount_released
gross valuation:amount_released | valuation:amount_released | valuation to date:amount_released | interim valuation:amount_released | interim valuations:amount_released | progress payments certified:amount_released
received to date:payments_made | amount received:payments_made | total received:payments_made | cash received:payments_made | payment received:payments_made | payments received:payments_made | collected to date:payments_made | amount collected:payments_made | receipts to date:payments_made | received:payments_made
% completion:pct_complete | % finished:pct_complete | overall % complete:pct_complete
area:campus:region_name | zone:campus:region_name | zone/area:campus:region_name | area/zone:campus:region_name | suburb:campus:region_name | locality:campus:region_name | municipality:campus:region_name | precinct:campus:region_name | sector/area:campus:region_name
`.split(/[|\n]/).map((s) => s.trim()).filter(Boolean).map((s) => s.split(":"));

/** Name of a column → { field, own (the portal's own name), rank (0 = certain), second }. */
export function columnNames(portalColumns, portalNames) {
  const own = new Set(Object.keys(portalColumns).map(key)), names = new Map();
  for (const [n, field] of Object.entries(portalNames)) names.set(n, { field, own: own.has(n), rank: 0 });
  for (const [field, list] of Object.entries(SAME)) for (const n of list) if (!names.has(n)) names.set(n, { field, own: own.has(n), rank: 0 });
  // "Budget" is the approved budget in the portal's own template only when written so; alone it stays open.
  LOOSE.forEach(([n, field, second], i) => { if (!names.has(n) || field === BUDGET) names.set(n, { field, own: false, rank: i + 1, second }); });
  return names;
}

// Builders' lists are full of short words ("Contract Amt", "Subst. Compl.", "Est. Fin. Date"): written out once, here, before a heading is compared.
const SHORT = Object.entries({ amount: "amt", amounts: "amts", completion: "compl|complet|cmpl|compln|comp", substantial: "subst|substl|subs", practical: "pract|prac", estimated: "est|estd", approved: "appr|apprd|appvd|app'd|appd", revised: "rev|revd|rev'd", contract: "cont|contr|cntr", quantity: "qty",
  number: "num|nbr", manager: "mgr|mngr|mgmt|man", superintendent: "supt|super|supr|supe", project: "proj|prj|pjt", original: "orig", current: "curr|cur", actual: "act|actl", scheduled: "sched|schd|sch", planned: "plnd|plan'd|pland|pln", total: "tot|ttl", description: "desc|descr|descrip", location: "loc|locn",
  building: "bldg|bld", department: "dept|dep", payment: "pymt|pmt|pmnt", payments: "pymts|pmts", forecast: "fcst|f'cast", budget: "bud|bgt|bdgt|budg", construction: "constr|const", requested: "req|reqd|req'd|reqst", received: "recd|rec'd|rcvd", value: "val", allocated: "alloc|alloc'd", allocation: "allocn",
  authorized: "auth|auth'd", invoiced: "inv|inv'd|invd", disbursed: "disb", responsible: "resp", engineer: "eng|engr", start: "strt", finish: "fin", date: "dt|dte", target: "targ|tgt", expected: "exp|expt", anticipated: "antic|anticip", recommended: "recom|recomm", expenditure: "expd|expend", percent: "pct|perc",
  status: "stat|sts", reference: "refnce", commencement: "comm|commence", organisation: "org|orgn", baseline: "bl", released: "rel|rel'd|relsd", certified: "cert|cert'd", to_date: "td" })
  .flatMap(([word, list]) => list.split("|").map((w) => [w, word.replace("_", " ")]));
const LONG = new Map(SHORT);
/** A heading (lower case) with its short words written out, or the same text when it has none. */
export const writtenOut = (text) => text.replace(/\.(?=[a-z]{2})/g, ". ").replace(/[a-z]+(?:'[a-z]+)?\.?/g, (w) => LONG.get(w.replace(/\.$/, "")) ?? w).replace(/\s+/g, " ").trim();

/** Headings that people in the trade use and the portal has no column for: the preview says that it knows them, so nobody wonders. */
const WITHOUT_COLUMN = [
  [/^(?:co|cos|c\.?o\.?s?|pcos?|change orders?|approved change orders?|variations?|variation orders?|vos?|variances? orders?|compensation events?)(?: ?(?:#|no\.?|nos\.?|count|value|amount|total|to date|\(.*\)))?$/, "change orders"],
  [/^(?:retention|retainage)(?: .*)?$/, "retention"], [/^(?:gc|general contractor|main contractor|prime contractor|main builder|builder|installer|bauunternehmen|lieferant|entreprise|contractor|sub-?contractors?|vendors?|suppliers?)(?: name)?$/, "contractor"],
  [/^(?:architect|consultant|designer|quantity surveyor|qs|cost manager|architect\/engineer|a\/e)(?: name)?$/, "consultant"],
  [/^(?:permit|building permit|planning permission|planning ref(?:erence)?|planning status)(?: ?(?:#|no\.?|number|date|status))?$/, "permit"], [/^(?:letter of award|loa|award|contract award)(?: date)?$|^date of award$/, "award of the contract"],
  [/^(?:post ?code|zip|zip code)$/, "postcode"], [/^(?:eot|extensions? of time|weather days|days added)(?: ?\(.*\))?$/, "extension of time"], [/^(?:defects?|defects liability|dlp|warranty)(?: .*)?$/, "defects and warranty"],
];
export const knownWithoutColumn = (head) => WITHOUT_COLUMN.find(([re]) => re.test(key(head)) || re.test(writtenOut(key(head))))?.[1] || null;

/** A heading of amounts that the portal has no column for ("Committed", "Contingency"): said in amber, so nobody misses it. */
export const MONEY_WORD = /\b(?:budgets?|costs?|amounts?|values?|prices?|sums?|funds?|funding|fees?|spen[dt]|spending|paid|payments?|invoiced?|committed|commitments?|contingency|forecast|remaining|balance|variance|approved|sanctioned|released?|requested|grants?|vat|tax)\b(?!.*\b(?:date|by|no\.?|number|ref|code|status)\b)/i;

/** Names that follow a pattern: "Works No.", "Road scheme", "Area manager". The rank puts them behind every known name. */
export const NAME_PATTERNS = [
  [/^(?:project|proj\.?|scheme|job|works?|request|capex) ?#$/, "code"],
  [/^(?:n[°º]\.?|num[ée]ro|n[úu]mero|numero) ?(?:du |de |del |do |di )?(?:projet|proyecto|progetto|projeto)$/, "code"],
  [/^(?:(?:project|proj\.?|scheme|store|shop|job|works?|programme|program|road|building|capital|capex|request|wbs|asset|item|sap|projekt) ?-?)?(?:nos?\.?|n[°º]\.?|nr\.?|num(?:ber)?|ref\.?|ref(?:erence)? (?:no\.?|number)|id|code)$/, "code"],
  [/^(?!.* of )[a-z][a-z &-]* (?:scheme|project)$/, "name"],
  [/^\p{L}[\p{L} .&\/'-]* (?:manager|lead|leader|engineer|gm|leiter|leitung|coordinator|supervisor)$/u, "manager"],
  [/^(?:contract|job|tender|bid|order|purchase order|po|wo|work order|file|case|ticket|plan|cip|scheme|grant|lot|package)[ -]?(?:#|nos?\.?|n[°º]\.?|nr\.?|number|ref\.?|ref(?:erence)?(?: (?:no\.?|number))?|id|code)$/, "code"],
  [/^wbs(?: (?:element|code))?$/, "code"],
  // "Vote No.", "Minute No.": some number of the office, when the list has no better ID (its values must differ, readFile.js)
  [/^(?!.*\b(?:phone|tel|telephone|mobile|cell|fax|room|floor|house|vat|tax|account|serial|sr|row|page|staff|crew|unit|units|of|van|plate|year|week|month|day|cheque|check)\b)[a-z]+ (?:nos?\.|no|#|number|ref\.?)$/, "code"],
  [/^(?!dates? |.*\b(?:by|no\.?|number|status|on|not|be|un\w+|remaining|balance|retention|vat|tax)\b)(?:[a-z]+ ){0,3}(?:billed|billings?|invoiced|certified|valuations?|drawn|drawdowns?|claimed)(?: (?:amount|value|sum|budget|cost))?(?: (?:so far|to date|ytd))?$/, "amount_released"],
  [/^(?:(?:revised|original|initial|current|updated|latest) )?(?:planned|expected|estimated|anticipated|target(?:ed)?|forecast(?:ed)?|projected|proposed|scheduled|baseline|revised|original|initial|current|updated|amended|extended|adjusted|likely|latest|contract(?:ual)?|project) (?:project )?(?:finish|end|(?:(?:substantial|practical|final|sectional) )?completion|taking[ -]over|delivery|handover|close|closing|close-?out|go-?live|opening)(?: date)?$/, "end_date"],
  [/^(?:(?:revised|original|initial|current|updated|latest) )?(?:planned|expected|estimated|anticipated|target(?:ed)?|forecast(?:ed)?|projected|proposed|scheduled|baseline|revised|original|initial|current|updated|amended|extended|adjusted|likely|latest|contract(?:ual)?|project) (?:project )?(?:start|commencement|kick-?off|begin(?:ning)?|ntp|notice to proceed|start on site|site start|mobili[sz]ation)(?: date)?$/, "start_date"],
  [/^actual (?:project )?(?:finish|end|(?:(?:substantial|practical|final) )?completion|handover|go-?live)(?: date)?$/, "actual_end_date"],
  // any heading with "PM" or "Superintendent" in it is the person, unless it is about something of theirs ("PM comments", "PM approval date")
  [/^(?!.*\b(?:dates?|approv\w*|comments?|notes?|remarks?|fees?|costs?|e-?mail|phone|mobile|contact|status|review\w*|hours?|rates?|budget|%)\b)(?=.*\b(?:pm|pms|supt|superintendents?|foreman|project managers?)\b).{2,40}$/, "manager"],
];
/** An organisation, not a person ("Harbour Holdings LLC", "Borough Council"): "Owner" is then who the work is for. */
export const isOrganisation = (text) => /(?<!\p{L})(?:llc|l\.l\.c|ltd|limited|inc|incorporated|corp|corporation|co\.|company|plc|llp|gmbh|pvt|fze|fzco|holdings?|group|gruppe|groupe|builders?|build|construction|constructions|contractors?|contracting|interiors?|engineering|works|systems|solutions|jv|joint venture|s\.?a|s\.?r\.?l|b\.?v|a\.?g|kg|partners|properties|developments?|developers|investments?|enterprises|associates|council|authority|university|college|school|district|city of|county of|state of|department|dept|ministry|municipality|trust|foundation|hospital|bank|church|board|estates?|agency|services?|housing|association)(?!\p{L})/iu.test(String(text));
export const PATTERN_RANK = 900;

// ── people ──
const NOBODY = /^(n\/?a|tb[acd]|none|nobody|unassigned|vacant|open|to be (confirmed|decided|appointed|assigned))$/i;
/** "Sam Carter / Priya Shah" → both names; placeholders such as TBC are no names. */
export const peopleIn = (text) => [...new Set(String(text || "").split(/\s*[;/&\n]\s*|\s+and\s+/i).map((s) => s.replace(/\s+/g, " ").trim())
  .filter((s) => /[^\d\s.,?-]{2}/.test(s) && !NOBODY.test(s)))];

// Words of places, trades and remarks: "Ground Floor", "Public Areas" and "Land Acquisition" are written like a name and are nobody's.
const NO_PERSON = new RegExp("(?<!\\p{L})(?:" + ("floors?|roads?|streets?|avenue|lane|bridge|rooms?|areas?|zones?|phases?|stages?|public|building|buildings|works?|north|south|east|west|northern|southern|eastern|western|central|new|old|high|low|medium|open|closed|medical|offices?|cent(?:re|er)|house|park|port|city|town|region|district|site|block|unit|main|upper|lower|ground|"
  + "existing|project|programme|program|plan|planned|capital|revenue|budget|cost|costs|general|electrical|mechanical|civil|structural|plumbing|steel|concrete|roof|roofing|windows?|doors?|kitchen|lift|lifts|water|power|energy|solar|fire|safety|security|network|data|software|hardware|system|digital|equipment|maintenance|repairs?|refurbishment|renovation|extension|upgrade|"
  + "replacement|installation|supply|delivery|design|tender|contract|approved|pending|awaiting|waiting|not|no|yes|in|on|to|for|with|under|complete|completed|progress|started|delayed|late|risk|issue|land|acquisition|steel|review|board|finance|financial|human|resources|marketing|sales|operations|logistics|production|quality|legal|purchasing|procurement|it|hr|"
  + "january|february|march|april|june|july|august|september|october|november|december|quarter|annual|monthly|bank|loan|grant|own|funds?|internal|external|private|social|sports?|food|retail|residential|commercial|industrial|leisure|hotel|school|hospital|clinic|campus|library|laboratory|lab|stadium|airport|station|warehouse|garden|beach|lake|river|hill|hills|valley|saint|st") + ")(?!\\p{L})", "iu");
const TITLES = /^(?:(?:mr|mrs|ms|miss|dr|prof|eng|engr|ir|ing|arch|sir|dame|cllr|capt|col|maj|brig|herr|frau|sr|sra|m|mme|dott|avv)\.? )+/i, SMALL = /^(?:de|del|della|di|da|do|dos|das|du|van|von|der|den|ten|ter|la|le|el|al|ul|bin|bint|ibn|ben|y|e|zu|af|av)$/i;
/** Does this cell read like the name of a person: two to four words, each with a capital ("Tess Moloney", "J. Brandt", "Eng. L. Mutua"), nothing else? */
export function likePerson(text) {
  const people = peopleIn(text);
  return people.length > 0 && people.length < 4 && people.every((said) => {
    const bare = said.replace(TITLES, ""), all = bare.replace(/,/g, " ").replace(/\.(?=\S)/g, ". ").split(/\s+/).filter(Boolean), parts = all.filter((w) => !SMALL.test(w));
    return said.length <= 45 && !/[\d:%()]/.test(said) && !isOrganisation(said) && !NO_PERSON.test(bare) && all.length <= 6 && parts.length <= 4 && (parts.length >= 2 || (parts.length === 1 && bare !== said))
      && parts.every((w) => /^\p{Lu}(?:\.|[\p{L}'’-]*\.?)$/u.test(w)) && parts.some((w) => /\p{Ll}/u.test(w));
  });
}
/** Whole words inside a heading that speak of the person in charge ("Hotel GM", "Site agent (acting)", "Verantwortlich Bau"). */
export const LEADER_WORD = /(?:^|[^\p{L}])(?:pm|gm|md|manager|mgr|lead|leader|leiter|leiterin|leitung|head|director|owner|agent|engineer|superintendent|supervisor|foreman|coordinator|officer|responsible|accountable|in charge|assigned|assignee|verantwortlich\p{L}*|zuständig\p{L}*|responsable|responsabile|responsável|chef|jefe|gerente|gestor|capo|referente|encargado|verantwoordelijk\p{L}*|leider)(?:$|[^\p{L}])/iu;

// ── two columns for the same thing ──
const plainHead = (head) => writtenOut(key(head)).replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
const NEWER_DATE = /\b(?:revised|forecast(?:ed)?|current|latest|updated|extended|adjusted|amended|expected|anticipated|projected|estimated|likely)\b/, OLDER_DATE = /\b(?:original|initial|baseline|contract(?:ual)?)\b/;
const NEWER_SUM = /\b(?:revised|current|latest|updated|adjusted|amended)\b/, OLDER_SUM = /\b(?:original|initial|baseline)\b/;
/** 2 = the newer figure ("Revised completion"), 0 = the first one ("Original completion"), 1 = neither is said ("Completion"). */
export const newness = (head, isDate) => { const t = plainHead(head); return (isDate ? NEWER_DATE : NEWER_SUM).test(t) ? 2 : (isDate ? OLDER_DATE : OLDER_SUM).test(t) ? 0 : 1; };
/** Do both headings speak of the same thing? A revised contract sum does not take the place of a budget, nor final completion that of practical completion. */
export function sameThing(a, b, isDate) {
  const x = plainHead(a), y = plainHead(b);
  if (isDate) { const kind = (t) => /\bfinal\b/.test(t) ? "final" : /\b(?:practical|substantial|sectional)\b/.test(t) ? "practical" : ""; return !kind(x) || !kind(y) || kind(x) === kind(y); }
  const noun = (t) => t.replace(/\baward(?:ed)?\b/g, "contract").replace(/\b(?:original|initial|baseline|revised|current|latest|updated|adjusted|amended|value|sum|amount|price|total|project|the|of|[a-z]{3}(?: ?[km])?$)\b/g, " ").replace(/[^a-z ]/g, " ").replace(/\b(contract)(?: \1)+\b/g, "$1").replace(/\s+/g, " ").trim();
  return noun(x) === noun(y);
}
