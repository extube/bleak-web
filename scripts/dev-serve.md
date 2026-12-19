# Devops prompt — run notext-node + bleak-web (dev stack)

Run both dev services for this project. Work exactly as written; verify every step.

## 1. notext-node (A2A hub) — Go service at /mount/notext-node

- Build with VCS stamping DISABLED (dubious-ownership on /mount breaks plain `go build`):
  ```
  cd /mount/notext-node && go build -buildvcs=false -o /tmp/opencode/a2ahub-server ./cmd/server
  ```
- Run (its `.env` already sets DB= tasks.db and the LLM gateway; bind explicitly):
  ```
  cd /mount/notext-node && A2A_HUB_ADDR=0.0.0.0:8080 /tmp/opencode/a2ahub-server
  ```
- Verify: `curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/api/me` → expect **401** (auth challenge; anything else means wrong process on the port).
- Migrations apply automatically on start (watch for `migration applied ...` in the log; latest expected: `0007_consent`).
- If `:8080` is taken by a foreign process: report it — do not kill unknown host processes without direction.

## 2. bleak-web (SvelteKit SPA) — /workspace/apps/web

- Start LAN-exposed with a pinned port:
  ```
  cd /workspace/apps/web && npx vite dev --port 5173 --strictPort --host 0.0.0.0
  ```
- It proxies `/api/*` same-origin to `http://localhost:8080` (notext-node) — no extra env needed.
- Verify: `curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/` → **200**; and the proxy: `http://localhost:5173/api/me` → **401** (forwarded hub answer).

## 3. LAN URL (for the user's other devices)

- Get the live LAN address: `ifconfig wlan0 | grep "inet addr"` (NOT the `172.x.*.1` docker bridges, NOT `127.0.0.1`).
- Report the URL in the form: `http://<wlan0-ip>:5173` — the IP changes between days/subnets; always re-read it, never assume.
- If a LAN device cannot connect while local checks pass: host firewall (ufw) must allow `5173/tcp` and `8080/tcp` (rules are persistent; check once with `sudo ufw status` on the host — only the user can run that).

## 4. Restart procedure (both)

1. Kill: `pgrep -f "a2ahub[-]server" | xargs -r kill` and `pgrep -f "npm exec [v]ite" | xargs -r kill` + `pgrep -f "bin/[v]ite dev" | xargs -r kill` (note the `[-]`/`[v]` trick — a plain pattern matches your own shell and kills it).
2. Confirm ports free: `netstat -tln | grep -E ':8080|:5173'` → must be empty.
3. Rebuild the hub binary (step 1) — /tmp/opencode may have been wiped.
4. Start both in background, then verify per §1/§2 and report the LAN URL.

## 5. Known-good state summary

| Service | Local check | Expected |
|---|---|---|
| notext-node | `curl :8080/api/me` | 401 |
| bleak-web | `curl :5173/` | 200 |
| proxy | `curl :5173/api/me` | 401 |

Do not commit anything; no file edits outside /workspace-owned scripts; never touch tasks.db by hand.
