# Putting the demo online: step by step

You need one file: `capital-projects-portal-demo.zip`. It holds three things:
- `index.html`: the whole demo in one file, about 13.4 MB (about 5.6 MB on the way to the visitor);
- `vercel.json`: settings that stop other sites from showing the demo inside their own pages;
- `cover.jpg`: the picture that WhatsApp, LinkedIn, Slack and e-mail programs show when you share the link.

The demo opens only at **capital-projects-portal-demo.vercel.app** (and that project's own preview
addresses). Anywhere else it says "runs only at its own address". From a file on your own computer it
opens too, so you can look at it before you publish it; such visits are not counted.

---

## A. Put the new version up (2 minutes)

1. Go to **vercel.com** and sign in with your personal account.
2. Open the project **capital-projects-portal-demo** (the one behind the address above).
3. Drag `capital-projects-portal-demo.zip` onto the project's page and confirm.
   Do not use *vercel.com/drop* or "New project": that makes a second address, and all your links
   would still show the old demo.
4. After a few seconds open `https://capital-projects-portal-demo.vercel.app/?src=portfolio` and
   reload once (Windows: **Ctrl + F5**, Mac: **Cmd + Shift + R**).
5. Quick check: the robot sits at the foot of the menu, the menu says **All Projects**, and the palette
   button at the top right offers six looks.

To go back to the version before: open the project → **Deployments** → the one below the newest →
**⋯** → **Instant Rollback**. (On the free plan this goes back one version only, so keep the old zip.)

## B. If the project ever has to be made again

Vercel → **Add New…** → **Project**, name `capital-projects-portal-demo`, Framework Preset **Other**,
no build command; or in the folder with the three files `npx vercel@latest deploy --prod`. Use the
personal account, not a work team: preview addresses include the team's name.

---

## C. Links to share

Always put `?src=` at the end, so your statistics show where visitors came from:

| Where | Link |
|---|---|
| Your portfolio | `https://capital-projects-portal-demo.vercel.app/?src=portfolio` |
| Upwork | `https://capital-projects-portal-demo.vercel.app/?src=upwork` |
| LinkedIn | `https://capital-projects-portal-demo.vercel.app/?src=linkedin` |
| One client | `https://capital-projects-portal-demo.vercel.app/?src=client-name` |

**A link in the client's own name.** The demo can open as if it were already theirs:

`https://capital-projects-portal-demo.vercel.app/?src=client-acme&for=Acme+Health&look=aqua&currency=AED`

| Part | What it does | Values |
|---|---|---|
| `for` | the organisation's name, everywhere | any name; write `+` for a space |
| `look` | the look it opens in | `dark`, `light`, `monsoon`, `aqua`, `prestige`, `imperial` |
| `currency` | the currency of every amount | `USD`, `EUR`, `GBP`, `AED`, `SAR`, `PKR` |
| `main`, `accent` | their two colours | six digits, for example `0B5FA5` |
| `mark` | the drawn mark | `arch`, `shield`, `tower`, `leaf` |

You don't have to type it: open **Make it yours** in the demo, set everything, and press
**Copy a link to this version**. (A logo that you upload stays in your own browser; it can't travel in a link.)

**Straight into a role**, without the start screen: add `&role=management` (senior management),
`&role=manager` (project manager) or `&role=pmo` (PMO admin).

**Straight into a presentation:** `?deck=review` (monthly review), `?deck=guide` (how the portal
works), `?deck=approval` (from idea to approval), `?deck=skills` (one project), `?deck=story`
(how the portal came about).

## D. Statistics (who used the demo, and how)

They go to your own PostHog account, as before; nothing to set up again.
1. Go to **https://eu.posthog.com** and sign in.
2. **Dashboards → Demo visits**.
3. To see one visitor's whole visit, copy a `visit` id from "Recent visits" into the "One visit's
   full timeline" query.

What is recorded, why it is anonymous, and all queries: `ANALYTICS.md`.

## E. Pictures for your portfolio

In `capital-projects-portal-demo-pictures.zip` (kept in the repository under `portfolio-demo/screenshots/`):
- `cover-1600x1200.jpg`: the cover;
- `desktop-1-dashboard.jpg`;
- `desktop-2-project.jpg`;
- `desktop-3-site-visit.jpg`;
- `desktop-4-every-project-since-2017.jpg`;
- `desktop-5-proposal-review.jpg`;
- `desktop-6-cash-flow.jpg`;
- `desktop-7-monthly-report.jpg`;
- `desktop-8-assistant.jpg`;
- `desktop-9-guided-tour.jpg`;
- `looks-1600x1200.jpg`;
- `phone-1-dashboard.jpg`;
- `phone-2-every-project.jpg`;
- `phone-3-site-visit.jpg`;
- `phones-1600x1200.jpg`.

## F. Good to know

- Everything a visitor changes stays in their own browser. Every visitor starts from the same
  invented data, and **Reset the demo** (in the ⋯ menu) puts it back.
- A visitor can bring their **own project list** (Excel or CSV): ⋯ menu → **Bring your project list**, or
  at the end of **Make it yours**. The whole portal then works on their projects. The file is read in
  their browser and never sent anywhere.
- The demo is hidden from search engines (`noindex`). Visitors arrive through your links.
- It works only at its own address and refuses to run inside another site's page.
- Copying the file is still technically possible (no web page can prevent that). The copyright
  notice and terms are in the file and on the start screen.
