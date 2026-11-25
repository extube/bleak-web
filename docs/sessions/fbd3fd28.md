hash: fbd3fd28
role: worker
opencode-session: ses_deb95e9e5ffebp5fJoH50Ql74c
parent: process
task: 156
branch: sub/fbd3fd28-invite-qr-content
status: done
started: 2026-11-25T20:33:12Z
finished: 2026-11-25T20:47:11Z

## Report

TZ16-02 invite-qr-content delivered: new /invite/[code]/qr attendee QR page (client-side InviteQr 280px of {INVITE_URL_BASE}?code={code}, ZERO fetches, tappable code + 56px copy-link square, link never rendered, history-back with /invite/[code] fallback, invalid-param renders verbatim); intro header QR icon-button (new append-only qr glyph, 48px, invite.qr.open, left of LocaleControl, resolved-state only); intro content rework (welcome h1 + about + room block, member count removed, purple inert import with the two owner tokens --color-import/--color-import-ink and the new gem glyph, Change code quiet link); token auto-redirect (active-identity room match -> goto /room replaceState, no welcome flash; vault-only/different-room/no-identity see the welcome); i18n blocks in both dictionaries (common.copied reused). Gates: make test 1337 green (web 1276/68 files), make lint clean, make build green (svelte-check 0 errors).
