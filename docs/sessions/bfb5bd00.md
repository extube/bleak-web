hash: bfb5bd00
role: design
opencode-session: PENDING
parent: process
task: Concept.md §16 pass-3 batch: DESIGN amendment for four areas
branch: -
status: done
started: 2026-12-05T21:51:39Z
finished: 2026-12-05T21:58:50Z

## Report

DESIGN.md §17 pass-3 amendment delivered (§17.0-§17.10 + 4 supersession pointers). Key decisions: (17.1) pinned copy icons via scrollable-pre-as-inner-element of a new position:relative wrapper, icon absolute bottom-right z1 against the wrapper (sticky rejected), 40px padding reservation deleted, overlap accepted, §13.0 contract unchanged; (17.2) mobile user row avatar-left/log-out-right panel-centered mirroring desktop; New chat via NEW key nt.shell.nav.newchat (EN 'New chat'/RU 'Новый чат') — collision resolved: the old nt.shell.nav.sessions key stays (it feeds the /harness document title!), lower 'Sessions' label untouched; (17.3) 280px cap reverted to full form width, redundant <479px query deleted, inline icon row preserved, Copy+GoToChat one flex row natural widths >=480px / equal-width stack <480px; (17.4) mascot 96px, caption rewritten as ONE cohesive paragraph zero hyphens/dashes/mid-dots (verified char-by-char both locales), CAPTION_*/emptyStateCaption seam unchanged in place; (17.5) agent-turn copy icon below text left-aligned, kit IconCopyButton 28px reused, raw-source copy, agent messages only, new key nt.chat.copy_message; (17.6) markdown-it ^14 authorized (consult 71a7dbe1, press-start-2p precedent), lib/notext/markdown.ts renderMarkdown, config pinned html:false/linkify/breaks:true/typographer:false + validateLink allowlist + image override + no target=_blank, .text->.text.md @html both branches, pre-wrap removed (breaks:true), Composer plain, 13 safety tests + 3 integration tests mandatory; (17.8) i18n +2 new 0 removed; (17.9) 22 acceptance items. Work trail = this report (no shell in runtime).
