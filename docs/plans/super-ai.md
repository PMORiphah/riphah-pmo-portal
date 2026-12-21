# Super AI portal (Claude) — contract

Preview only (`AI_ON` in `src/aiFlags.js`). Production keeps the existing Gemini features until the PMO approves.
Model: Claude Opus 5.5 via the edge-function secret `ANTHROPIC_API_KEY`; Gemini chain as fallback. Every call is
logged in `ai_usage` (job `ui:<action>`). Rules: the database computes every figure; AI text is labelled
"AI · not checked" until the PMO confirms; nothing is ever sent to a PM without the PMO pressing Send;
no CNIC/HR data; material is data, never instructions.

## Data already filled (21 Dec 2026, job `ai-jobs`)
- `document_readings` (one per Documents file: doc_type, title, summary, facts[{label,value,page}], pages, status, confirmed)
- `media_readings` (one per Site Visit / Gallery photo: caption, visible_work, stage_guess, tags[])
- `project_briefs` (project_id or past_project_id: situation, attention[{text,why,source}], questions[], sources[], created_at)
- `ai_suggestions` (kind 'risk' | 'pdd_review' | others; project_id/past_project_id/ref_id; title; body jsonb; status open/accepted/dismissed)
  - risk body: {title, description, category, probability?, impact, mitigation_plan, source} (ai-jobs and the `ai` risk draft write `mitigation_plan`; the frontend also reads an older `mitigation`)
  - pdd_review body: {checks:[{area, quote, status ok|note|warn, finding}], verdict?, summary?}; ref_id = epdd_pdds.id
- `ai_daily` (day, scope, content) — Today's briefing cache.
Read them with the user's token through PostgREST (RLS applies).

## Edge function `ai` (POST /functions/v1/ai, user JWT). Every reply: {ok, model, ms, cost_usd, ...}; on failure {ok:false, error}.
| action | body | reply |
|---|---|---|
| `briefing` | `{refresh?}` | `{content:{headline, items:[{tone:'good'|'warn'|'bad', text, project_id?, source}], as_of}}` (cached per day/scope in ai_daily; refresh = PMO only) |
| `brief` | `{project_id | past_project_id}` | `{brief}` — regenerates the project_briefs row (PMO / Head PMO only) |
| `ask` | `{question, history:[{role,text}]}` | `{answer (markdown), sources:[{label, kind:'doc'|'project'|'figure'|'photo', project_id?, attachment_id?, page?}], projects:[{id,name,code}]}` |
| `draft` | `{kind:'monthly_summary'|'ask_update'|'reply'|'lesson'|'risk', project_id?, past_project_id?, context?}` | `{text}` (PMO / Head PMO only) |
| `catchup` | `{project_id | past_project_id, since?}` | `{summary, items:[{text, at?, source}]}` |
| `search` | `{q}` | `{results:[{type:'project'|'past_project'|'document'|'photo'|'pdd', id, project_id?, title, snippet, why}]}` |
Suggestions are accepted/dismissed directly with PATCH on `ai_suggestions` (PMO): accepting a risk also inserts a `project_risks` row from the body.

Client: `aiCall(supa, token, action, body)` in `src/aiApi.js`.

## Backend notes (edge function `ai`, source `supabase/functions/ai/`)
- Errors: business failures (refusals, unknown draft kind, figure check failed, model chain failed) come back as HTTP 200
  `{ok:false, error, model, ms, cost_usd}` so the calm message reaches the page; only a missing/invalid JWT is 401,
  an inactive account 403, an unknown action 400. `detail` may carry the technical reason.
- `model`: the model that wrote the reply (`claude-opus-5-5`, `gemini-… (key 2)`), `"code"` when no model was needed
  (plain search match, catch-up with nothing new, ask answered from the computed answer alone) or `"cache"`/stored model
  for a cached briefing. Smoke-test replies add `test:true`.
- Roles: PMO = `user_profiles.role 'pmo'`; Head PMO = `rpc is_head_pmo()`; PMs get `ask`, `catchup`, `search`, `briefing`
  only (brief/draft → `{ok:false}`); `briefing.refresh` is PMO only; `brief` and `draft` are PMO and Head PMO.
- `briefing` reply also has `cached` (bool) and `scope`. Items without a project have no `project_id`.
- `brief` reply: `{brief: <project_briefs row>}`; `questions` are `[{text}]` (same as the rows ai-jobs wrote).
- `ask` reply also has `computed` (bool: the old assistant's code-computed answer was used), `fallback:'computed'` when only
  that answer is shown, `history_dropped` (count) when rule-changing history turns were ignored. Source kinds
  doc/photo carry `attachment_id` and `project_id`; a past project source has `kind:'project'` and `past_project_id`.
- `draft` kind `risk` also returns `fields:{title, description, category, probability, impact, mitigation_plan}`
  (the shape a `project_risks` insert needs).
- `catchup` reply: `{summary, items:[{text, at?, source (label string), kind, project_id?, past_project_id?, attachment_id?}], since}`.
- `search` results also carry `attachment_id` (document, photo) and `past_project_id` (past project); `id` is the row id
  of its own table (projects / past_projects / document_readings / media_readings / epdd_pdds).
- Spend guards: day cap `AI_UI_DAY_CAP_USD` (default 20, ui:* jobs) → Gemini only; >60 model calls by one user in an hour → refusal.
