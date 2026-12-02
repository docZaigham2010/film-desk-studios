# Film Desk Studios

Production app for solo filmmakers. Live at https://film-desk.vercel.app. The landing page is at `/`, log in at `/login`, sign up at `/signup`, and the app is at `/app`.

## Stack
- A plain static site: vanilla JS, no build step, no framework. Deployed on Vercel.
- Backend is Supabase project `hqatexqeufohkisimqvq`. The public anon key lives in `js/sync.js` (`SB_URL`, `SB_KEY`).
- Never commit a service-role key or any `.env*` file.

## Screens, in order
1. **Login / Signup** (`login.html`)
   - One page; vercel.json rewrites `/signup` to `/login`.
   - Uses Supabase email+password auth. Email confirmation is ON.
   - The session is saved to localStorage `fd.auth`.
   - Has views for forgot password and reset password.
2. **Home** (`#/projects`, `V.projects` in `js/studio.js`)
   - Shows all your projects and a New project tile. There is no sidebar here (body class `home`).
3. **Inside a project**
   - Sidebar with an "All projects" back link and a project card that links to `#/psettings`.
   - The login gate lives in `js/projects.js`. People who joined through a team invite (`#join=` link, or a project with a `.sync` key) skip it.

## Code map
- `app.html` loads every script in order. `css/` holds app.css, prepro.css and production.css. `sw.js` is the offline cache.
- `js/core.js` is the core. It has these registries:
  - `V`: views, as `route -> fn` returning HTML.
  - `A`: click actions (`data-act`).
  - `FORMS`, `PATCHES` (data migrations, also run on team sync), `SEEDS`, `TOP`.
  - Globals: `S` (state), `render()`, `save()`, `buildNav()`. These are reassignable, and later files wrap them.
- `js/projects.js`: the multi-project registry and the login gate.
- `js/sync.js`: team sync through Supabase RPCs (`fd_*` functions, `fd_spaces` table). Passcodes lock for 15 minutes after 10 wrong tries.
- `js/accounts.js`: account backup (`fd_user_projects`) and plans/payments (edge function `fd-pay`, Razorpay).
- `js/tools.js`: slate, timer and camera tools.
  - Slate fields roll/shot/take/MOS live in `S.slate`, shared with the team.
  - They also travel live over a Supabase Realtime broadcast channel, `fds-<room>`.
  - cam/fps/tail live in `S.opts.slate` and stay on the device.
- `js/aigen.js`: AI film generation.
  - Users paste their own keys (Higgsfield, fal, Replicate, Luma, Runway). Keys are stored only on the device, in localStorage `fd.ai.keys`.
  - Requests go through edge function `fd-gen`, which is signed-in users only and only calls fixed provider hosts.
  - The model list is `AIM` and has not been tested with real keys yet.
- `js/share.js`: share a film by email, area by area (script, shots, schedule, money, people, places, kit, shoot, wrap). Server RPCs `fd_share_set/del/list`, `fd_shared_list`, `fd_proj_get/patch/stamp` check every read and save. Shared films save only changed parts and refresh every 12 s. Also the owner-only Payments tab (Razorpay keys) and the backup guard that stops an older device copy wiping a newer account copy.
- `js/stages.js`: the navigation. Six stops in film order (Home, Write, Plan, Team, Shoot, Release) as a slim rail on a computer and a bottom bar on a phone. Each stage has a board route `stage-<name>` with a card per tool (`TOOL_LINE` gives the one-line description). Tools show their stage siblings as tabs. Everything else (all films, settings, sharing, print, archive, backups, team sync, theme) is in the More sheet.
- `console/index.html`: the Film Desk console for Auzaie OS owners (film-desk.vercel.app/console). Log in with an Auzaie OS username; owners are active `ax_members` with role `owner` (`fd_is_app_owner`). Server RPCs: `fd_admin_users`, `fd_admin_films`, `fd_admin_payments`, `fd_admin_set_plan`, `fd_admin_create_user` (makes or resets an account; can force a password change), `fd_admin_share`/`fd_admin_unshare`, `fd_pay_keys_*`. When the console runs on the Auzaie OS site it reuses the `ax-session` login and never refreshes it.
- `js/fest-data.js`: the festival list (857 festivals in 127 countries; most new ones have a usual month and a search link, not exact deadlines) and date maths, shared by `js/festivals.js` and the landing page. A site of `~` means "search for it".
- `js/studio.js`: brief, planner, AI film desk, Home, touch ripple, and the safety guard (strips script tags from shared data and blocks `javascript:` links).
- Other files are per area: prepro, shoot, people, team, maps, scout, walkie, writer, festivals, market, print and others.

## Supabase
- Tables: `fd_spaces`, `fd_blobs`, `fd_auth_fails`, `fd_user_projects`, `fd_owners`, `fd_plans`, `fd_payments`, `fd_shares`, `fd_pay_config`. RLS is on; `fd_shares` and `fd_pay_config` are reached only through security-definer RPCs.
- The Supabase project is shared with other apps. Only touch `fd_*` objects.
- Edge functions: `fd-gen` (AI relay, verify_jwt + real-user check) and `fd-pay` (Razorpay orders/verify, replay-safe).
- The edge function source is not in this repo; read it with the Supabase MCP `get_edge_function`.

## Plans
- Free plan sees the first 10 festivals (`FEST_FREE` in `js/festivals.js`); Pro and Studio see all. The landing page shows 10 laurels and a sign-up card.

## Brand
- Logo: italic Newsreader f under a cream clapper, on flat claret `#9B3423`. Files in `assets/brand/` (logo, icon, favicons); full kit sources in `assets/brand/kit/svg` (PNGs are generated, not committed).
- Landing page (`index.html`): Newsreader light serif, warm light-table palette, claret `#9B3423`, grease-pencil red `#D2382A`. Instagram: https://www.instagram.com/filmdeskstudio/ . Landing concept: a contact sheet on a light table with a loupe and grease-pencil marks (circle, ticks, crosses), then an edit suite (program monitor + scrubbable timeline: Write, Plan, Shoot, Release), sharing demo, laurel wall, price tags, and end credits that roll into the sign-up. Do not mention Kashmir/Srinagar on the site. Footer says Powered by Auzaie (auzaie.com).

## Rules for every change
- **Version bump.** When you change any JS or CSS, bump `?v=N` on every asset in `app.html` AND the `fd-vN` cache name in `sw.js`. Currently v=20 / fd-v20.
- **Deploy** from the repo root: `npx --yes vercel deploy --prod --yes`. Add `--force` if new files 404.
- **Security headers and CSP** are in `vercel.json`. Add any new outside host there or it will be blocked.
- **Design:**
  - Mahsa Nasiri's style (soft, tactile, rounded, calm), with press feedback on every control.
  - Calm edition (`css/calm.css`, loaded last): warm paper palette, claret accent `#9B3423`, gold `--gold`, Newsreader serif (`--serif`) for titles, Hanken Grotesk (`--sans`) for text.
  - **Never emojis.** Use SVG icons from the sprite in `app.html`.
  - Check light and dark mode, on desktop and phone (375 px), before calling UI done.
- **Copy:** plain, friendly words for filmmakers, no tech jargon.
- **Check JS syntax** after edits: `node --check js/<file>.js`.

## Still to do
- Razorpay keys: the app owner pastes Key ID + Secret in Team & access > Payments (stored in `fd_pay_config`; `fd-pay` reads env secrets first, then that table).
- Test the AI providers with real keys and tune the `AIM` model ids and inputs.
- Optional: add `https://film-desk.vercel.app/**` to Supabase Auth redirect URLs.
