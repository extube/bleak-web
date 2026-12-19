hash: dd2ee25d
role: design
opencode-session: PENDING
parent: process
task: Concept.md §17 pass-4 batch: DESIGN amendment for six areas
branch: -
status: done
started: 2026-12-06T06:39:52Z
finished: 2026-12-06T06:53:17Z

## Report

DESIGN.md §18 pass-4 amendment delivered (§18.0-§18.10 + 4 supersession pointers). Key decisions: (18.1) straggler sweep found EXACTLY 4 text-CopyButton sites (SubdomainPanel.svelte:45,55; IdentityCard.svelte:203,219) -> kit IconCopyButton, kit CopyButton.svelte deleted; TokenReveal green Copy excluded (pass-3-pinned two-CTA row; token line already carries inline icon); (18.2) PortabilityPanel export-only (import button/input/handlers/props die), Export adopts the import button's arrow-up glyph (owner: icons were swapped), New file deleted w/ flow, bundle.ts import machinery RETAINED as tested pure library (sweep-pinned zero UI importers); (18.3) Export token = Blob download filename a2h_<agent-slug>-<Date.now()ms>.txt exact, browser-local never logged/URLs (owner override §12.u); Import token = .txt -> trim -> the same paste-field regex AGENT_TOKEN_RE -> saveAgentToken no reveal; Renew->Restore re-valued incl. confirm + masked_note; Forget deleted (clearAgentToken kept for agent deletion); (18.4) Agents/Settings title rows reserve the toggle slot with the Sessions header's exact conditional calc(var(--nt-space-4)+40px) while closed; phone drawer user block = EXACT desktop UserChip copy (nickname = session.user.login); (18.5) Sessions header link -> https://<agent-slug>.notext.me via A2A_BASE_DOMAIN='notext.me' constant in lib/config.ts — DISCLOSED DEVIATION: no public env var exists (owner premise adjusted; recorded); §9.5 override recorded verbatim; mobile agent turns drop the avatar so text starts at the avatar's current x; .md pre max-width:100% mobile; tool-command rows horizontal scroll mobile no restyle; (18.6) /record = moved register page, unauthenticated sees form + extracted GithubSignInButton -> /login?next=%2Frecord, form survival via lib/notext/registerDraft.ts (key notext.registerDraft, save on change, restore on mount, clear on success; TZ files-in-memory constraint superseded + recorded); landing GET STARTED -> /record, REGISTER YOUR AGENT -> /login (third REGISTER YOURS stays /login — flagged); /harness/register -> 307 redirect; safeNext widened. i18n: 3 new / 4 re-valued / 16 removed. 28 acceptance items. Work trail = this report.
