# Putting the demo online: step by step

You need three files, all in `portfolio-demo/dist/`:
- `index.html`: the whole demo in one file, about @@SIZE@@ MB (about @@WIRE@@ MB on the way to the visitor);
- `vercel.json`: settings that stop other sites from showing the demo inside their own pages;
- `cover.jpg`: the picture that WhatsApp, LinkedIn, Slack and e-mail programs show when you share the link.

The demo opens only at **capital-projects-portal-demo.vercel.app** (and that project's own preview
addresses). Anywhere else it says "runs only at its own address".

---

## A. The demo is already online: put the new version up (2 minutes)

1. Go to **github.com**, sign in, and open your private repository `capital-projects-portal-demo`.
2. Press **Add file** → **Upload files**.
3. Drag `index.html`, `vercel.json` and `cover.jpg` into the box. Files with the same name are replaced.
4. Press **Commit changes**.
5. Vercel publishes it by itself within a minute. Open
   `https://capital-projects-portal-demo.vercel.app/?src=portfolio` and reload once
   (Windows: **Ctrl + F5**, Mac: **Cmd + Shift + R**).

To go back to the version before: in Vercel open the project → **Deployments** → the one below the
newest → **⋯** → **Promote to Production** (or **Instant Rollback**).

---

## B. First time only: GitHub + Vercel, nothing to install (about 10 minutes)

> Use your **personal** Vercel account (the "Hobby" scope), not your work team: preview addresses
> include the team's name.

**1. Put the files in a private GitHub repository**
1. Go to **github.com** and sign in.
2. Top right, **+** → **New repository**.
3. Repository name: `capital-projects-portal-demo`.
4. Choose **Private**. Leave everything else as it is. Press **Create repository**.
5. On the next page, click the link **uploading an existing file**.
6. Drag the three files from `portfolio-demo/dist/` into the box.
7. Press **Commit changes**.

**2. Connect the repository to Vercel**
1. Go to **vercel.com** and sign in. Check the name top left: it must be your personal account, not your
   work team. If not, click the name and switch.
2. Press **Add New…** → **Project**.
3. Under **Import Git Repository**, press **Continue with GitHub** (only the first time) and allow
   Vercel to see the `capital-projects-portal-demo` repository. Choose **Only select repositories**,
   then that one.
4. Next to `capital-projects-portal-demo`, press **Import**.
5. **Project Name:** `capital-projects-portal-demo` (no organisation name in it).
6. **Framework Preset:** **Other**. Leave Build and Output Settings empty.
7. Press **Deploy**. After about 30 seconds you see "Congratulations".
8. Press **Continue to Dashboard**. Under **Domains** you should see `capital-projects-portal-demo.vercel.app`.

**From a terminal instead** (if Node.js is installed): in `portfolio-demo/dist` run
`npx vercel@latest login`, then `npx vercel@latest deploy --prod` (scope: your personal account,
project name `capital-projects-portal-demo`).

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
**Copy the link**. (A logo that you upload stays in your own browser; it can't travel in a link.)

**Straight into a role**, without the start screen: add `&role=guest` (senior management),
`&role=pm` (project manager) or `&role=pmo` (PMO admin).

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

In `portfolio-demo/screenshots/`:
- `cover-1600x1200.png`: the cover;
@@SHOTS@@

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
