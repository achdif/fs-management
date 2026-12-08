---
description: Test FSMobile app on iOS simulator using DeviceInteraction MCP tools (login, fill text fields, tap buttons)
---

# FSMobile Device Interaction Testing

Test the FSMobile React Native app on the iOS simulator using the `xcode-tools` MCP `DeviceInteraction*` tools.

## Prerequisites (must be running before testing)

1. **SurrealDB** on port 8000:
   ```bash
   # already running: surreal-db start --user root --pass root rocksdb:///opt/homebrew/var/surreal.db
   curl -s http://127.0.0.1:8000/version   # expect surrealdb-4.0.1
   ```

2. **Rust backend** on port 8080 — **MUST be started from `crates/server/`** so it loads `crates/server/.env` (which has `SURREALDB_URL=ws://127.0.0.1:8000/rpc`). Starting from repo root uses default `wss://` (TLS) which fails → dummy DB connection → `Connection uninitialized (ED001)` on all API calls.
   ```bash
   cd crates/server
   nohup /Users/achdi-gli-macbook/Documents/project/fs-management/target/debug/server > /tmp/fs-server.log 2>&1 &
   ```
   Verify: `curl -s -X POST http://localhost:8080/api/v1/auth/signin -H "Content-Type: application/json" -d '{"email":"flow2@test.com","password":"password123"}'` → expect `{"success":true,...}`

3. **Metro bundler** on port 8081:
   ```bash
   cd apps/fsm-mobile && npx react-native start --reset-cache
   ```

## Session setup

- Simulator UDID: `534FB5D0-8F7F-4BB8-8F8D-02C740A4C4C7`
- Workspace ID: `workspace-Qc6JqIryuu`
- Sessions **expire every ~2-3 minutes**. When you get `Session not found`, start a new one with a **unique** sessionIdentifier (reusing a recent one errors).

```
DeviceInteractionStartWorkspaceSession(deviceIdentifier=UDID, sessionIdentifier="<unique name>", workspaceIdentifier="workspace-Qc6JqIryuu")
DeviceInteractionInstallAndRun(interactionSessionKey="<session>", workspaceIdentifier="workspace-Qc6JqIryuu")
DeviceInteractionSynthesize(interactSessionKey="<session>", interactionCommand="w 8")   # wait for load
```

## Interaction commands (`DeviceInteractionSynthesize`)

- `t x y` — tap at coordinates (in simulator points, screen is 402x874)
- `t x y duration` — tap with hold
- `w seconds` — wait
- Chain multiple taps in one call: `t x1 y1 t x2 y2 t x3 y3`

## Keyboard strategy (CRITICAL)

The software keyboard **covers the Sign In button**. Workflow:

1. **Disable hardware keyboard** (show software keyboard) via AppleScript toggle:
   ```bash
   osascript /tmp/toggle_kbd.scpt
   ```
   (Script toggles Simulator > I/O > Keyboard > "Connect Hardware Keyboard". Run once per session; verify by screenshot whether software keyboard appears.)

2. Tap text field → software keyboard appears → type via **individual key taps** (see coordinates below).

3. **Re-enable hardware keyboard** (hide software keyboard) via same toggle → Sign In button becomes visible → tap it.

> Do NOT use AppleScript `keystroke` for typing — user forbids it and it doesn't reliably trigger React Native `onChangeText`.

## Software keyboard key coordinates (402x874 screen)

### Email keyboard (letters page)
- `@` = (226.7, 786), `.` = (276.0, 786)
- `q`=(24.3,624) `w`=(63.8,624) `e`=(103.3,624) `r`=(142.8,624) `t`=(182.3,624) `y`=(221.8,624) `u`=(261.3,624) `i`=(300.8,624) `o`=(340.3,624) `p`=(379.8,624)
- `a`=(44.0,678) `s`=(83.5,678) `d`=(123.0,678) `f`=(162.5,678) `g`=(202.0,678) `h`=(241.5,678) `j`=(281.0,678) `k`=(320.5,678) `l`=(360.0,678)
- `z`=(63.8,732) `x`=(103.3,732) `c`=(162.5,732) `v`=(202.0,732) `b`=(241.5,732) `n`=(281.0,732) `m`=(320.5,732)
- Page switch keys (bottom-left): `numbers`/`letters` = (29.3, 786) or (54.0, 786) depending on layout

### Numbers page
- `1`=(24.3,624) `2`=(63.8,624) `3`=(103.3,624) `4`=(142.8,624) `5`=(182.3,624) `6`=(221.8,624) `7`=(261.3,624) `8`=(300.8,624) `9`=(340.3,624) `0`=(379.8,624)

## Login flow (verified working)

Credentials: `flow2@test.com` / `password123`

1. Tap email field: `t 201 317`
2. Type email `flow2@test.com`:
   - `flow` = `t 162.5 678 t 360.0 678 t 340.3 624 t 63.8 624`
   - numbers page + `2` = `t 29.3 786 t 63.8 624`
   - letters page + `@test.com` = `t 29.3 786 t 226.7 786 t 182.3 624 t 103.3 624 t 83.5 678 t 182.3 624 t 276.0 786 t 162.5 732 t 340.3 624 t 320.5 732`
3. Tap password field: `t 201 407`
4. Type `password123`:
   - `password` = `t 379.8 624 t 44.0 678 t 83.5 678 t 83.5 678 t 63.8 624 t 340.3 624 t 142.8 624 t 123.0 678`
   - numbers page + `123` = `t 54.0 786 t 24.3 624 t 63.8 624 t 103.3 624`
5. Toggle hardware keyboard ON (hide software keyboard)
6. Tap Sign In: `t 201 519`
7. Verify: hierarchy should show "Welcome back!" / "Flow Two Tester" / Quick Actions / bottom tabs (Home, Bookings, Pipeline, Profile)

## Verification — use hierarchy, NOT screenshots

Screenshots can be **stale/misleading** (showed login page after successful login). Always grep the `-hierarchy.txt` file for ground truth:

```bash
# field values (TextField/SecureTextField expose `value:`)
grep -nE "TextField|SecureTextField" <hierarchy.txt>
# expect: value: flow2@test.com  /  value: •••••••••••

# current screen
grep -nE "Welcome back|Sign In|Quick Actions" <hierarchy.txt>
```

Hierarchy files are at: `/var/folders/jg/n1rfwb6d343f37wc0__cnlw80000gn/T/ActionArtifacts/default/DeviceInteractionSynthesize/<session>-<timestamp>-hierarchy.txt`

## Home page element coordinates (after login)

- Quick Actions: Dashboard (71.5,187.7), Schedule (166.5,187.7), Pipeline (261.5,187.7), Settings (355.5,187.7)
- Bottom tabs: Home (50.3,815.7), Bookings (150.8,815.7), Pipeline (251.3,815.7), Profile (351.8,815.7)

## Troubleshooting

- **RedBox "No script URL provided"**: Metro bundler down → restart `npx react-native start --reset-cache`.
- **App hangs on loading**: backend down or backend started from wrong CWD (see prerequisites).
- **Login returns "Connection uninitialized"**: backend not connected to SurrealDB → restart from `crates/server/`.
- **Fields show placeholder but screenshot looks filled**: trust hierarchy `value:` attribute, not screenshot.
- **Sign In tap does nothing**: software keyboard still covering button → toggle hardware keyboard ON to dismiss.
- **Session not found**: start new session with unique identifier.
