# H.E.A.T. Phase 1 — development dossier and rehearsal slice

Status: **incomplete; not rehearsal-ready.** The three working trees contain
active, unmerged development. Static source inspection shows a proposed local
feedback path and H.E.A.T.-specific single-route handling; neither establishes
physical readiness. The historical results below are not a current test run.
Re-run the gates and record the physical checks on the rehearsal system.

## Current engineering status (provisional)

- **Authority:** [contract](../interop/rig.contract.json), [mappings](../mappings.json)
  and [exporter](../tools/export-rig-profile.js) contain in-progress 1.1.0
  bindingRef/mapping export work. The control-side
  [authority validator](../../live-rig-control/tools/validate_heat_authority.py)
  compares the eleven scene/clip controls against both web and iOS mappings;
  this is validation, not runtime generation or bindingRef consumption.
- **Operator and routing:** the current [web app](../../live-rig-control/src/app.js),
  [mapping](../../live-rig-control/src/mappings.json), and
  [routing tests](../../live-rig-control/server/heat-routing.test.js) describe
  H.E.A.T. single-route handling (OSC primary, MIDI fallback). Other profiles
  may still emit both. Effects use held OSC gestures; release can be lost on
  disconnect, so inspect output and clear at MSVP. The H.E.A.T. profile now has
  38 pads, including six effect gestures; see the
  [profile tests](../../live-rig-control/server/heat-profile.test.js).
- **iOS limitation:** H.E.A.T. scene, clip, blackout and effect controls are disabled in the iOS app pending transport-failure and destination-isolation fixes. Do not rely on its Safe Blackout for H.E.A.T.; use an independent, physically verified safety control. Full Swift package tests remain blocked by the local SwiftUIMacros issue.
- **MIDI blackout:** channel 10 note 63 uses note-on to assert and note-off (including zero-velocity note-on) to release. A momentary controller that sends note-off on button release will therefore not latch blackout. MSVP separately supports an opt-in channel 10 note 70 route: each nonzero note-on toggles blackout; note-off and zero-velocity note-on are ignored. Enable it explicitly at the endpoint, do not send both routes for one gesture, and physically verify the controller and output before use.
- **Feedback:** the in-progress [bridge](../../live-rig-control/server/osc-bridge.js)
  forwards allowlisted MSVP state to authorized WebSocket clients, and the web
  UI displays fields as unknown until received and stale after five seconds per
  field. Change-only values may become stale even while MSVP runs; reconnect
  starts unknown. Pad colors are local intent, not endpoint confirmation. UDP
  loopback feedback is unauthenticated, not proof of origin. Preset is not
  persistent song identity; override has no explicit feedback contract, and
  Hold Frame is not represented by the effect-type field. See
  [feedback guidance](../../live-rig-control/README.md#msvp--heat-feedback)
  and [tests](../../live-rig-control/server/heat-feedback.test.js).
- **Evidence limit:** the source and test files exist; current final test results,
  GUI playback, real controller, DAW clock, Syphon and physical safety behavior
  have not been established by this dossier update. Changes to MSVP media and
  tests are also in progress. No physical performance verification is claimed.
- **CI merge prerequisite:** the provisional control
  [iOS SwiftPM workflow](../../live-rig-control/.github/workflows/ios-swiftpm.yml)
  checks out `bseverns/live-rig` at `main` for its HEAT interop gate. Merge the
  required live-rig 1.1.0 export changes to `main` before relying on that gate
  in the control repository; a sibling working-tree pass does not prove CI will
  pass. The separately recorded SwiftUIMacros build issue below also needs a
  fresh check on the actual CI toolchain.

### Local OSC setup (same host; verify before use)

MSVP's [interop configuration](../../MSVP/MidiVideoSyphonBeats/data/live_rig_interop.json)
and [defaults](../../MSVP/MidiVideoSyphonBeats/Config.pde) determine its actual
ports: for the documented local profile, MSVP listens for commands on UDP
port `9010` and sends state to `127.0.0.1:9000`. Start the control bridge
from `live-rig-control/server`:

```sh
OSC_HOST=127.0.0.1 OSC_PORT=9010 OSC_FEEDBACK_PORT=9000 npm start
```

The browser WebSocket defaults to `ws://127.0.0.1:9001`. Use the
[MSVP rig-tuned quickstart](../../MSVP/docs/rig-tuned-quickstart.md) to launch
MSVP and the [control README](../../live-rig-control/README.md) to serve the
operator page. Check actual selected profile and startup logs: other profiles
can override ports. If UDP 9000 is occupied, change both MSVP's target and the
bridge's `OSC_FEEDBACK_PORT`; do not confuse command and feedback ports.
The feedback listener is loopback-only, so this recipe does not provide remote
feedback. Verify OSC-primary and MIDI-fallback paths separately, not together.

## 1. Mission and scope

Build the existing studio audiovisual ecosystem into a performable
MIDI/OSC video instrument with bounded preloaded clips, temporal memory,
manual authority, deterministic recovery, immediate blackout, and a complete
local rehearsal path. Preserve repository authority boundaries. Do not introduce
a new framework, autonomous AI in the show-critical path, or distributed
infrastructure. Do not let MSVP become clock authority.

The slice covers:

- manifest-driven media bank and bounded preloading in MSVP;
- clip selection, speed, direction, loop, freeze, retrigger, and reset;
- reusable effects and four bounded visual-memory variables;
- H.E.A.T. song scene placeholders and live-rig profile/scenes;
- a `heat` operator profile in `live-rig-control` mapping to the same
  contract IDs and addresses;
- validators, unit tests, generated placeholder media, and this dossier.

## 2. Phase A — evidence and baseline

The following table is inherited historical evidence from an earlier pass,
not verified against the current working trees or a final test report. Counts,
results and head IDs are snapshots, not current assertions.

| Check | Result |
|---|---|
| Repo heads before edits | MSVP `35358ac`, live-rig `94a27aa`, live-rig-control `1a677b4`, frZone `8a60c77`, glitchProcessing `409edc0`, wrld_on `091e002`, live-rig-3Dvideo `edba6fd`, MOARkNOBS-42 `f89b0e6c`, systems-atlas `8e3ff15`, brainBridge `ca8fbc8` |
| `live-rig` contract validator (existing) | `OK: contract 1.0.0 validated with 7 repo entries.` |
| `live-rig` profile/scene validators on new files | `OK: profiles/heat-practice.yaml validated.` / `OK: 1 profile entry validated.` / `OK: scenes/heat-rehearsal.yaml validated (9 scene entries).` |
| `live-rig-control` mapping validator | `mappings.json is valid.` |
| `live-rig-control` iOS resource copy | synced to `src/mappings.json`; `cmp` exit 0 |
| `docs/operator-handbook.md` | regenerated with the heat profile; CI drift gate clean |
| `validate_msvp_live_rig_control.py` | PASS: contract v1.0.0, MSVP interop, scene lanes, macro/analysis lanes |
| Swift `MappingValidator` (strict standalone binary) | OK: 0 errors/0 warnings on `src/mappings.json` |
| `live-rig-control` server test | 6/6 pass (heat profile shape/IDs, cue and clip simulation payloads, blackout latch, offline safety queue policy). |
| MSVP sketch build | `Finished.` exit 0. |
| MSVP media-bank manifest validation | `PASS: … (8 clips)` exit 0. |
| MSVP media-bank unit tests | 9/9 pass (manifest valid, ID-to-note mapping, duplicate ID, inverted loop, missing file, path traversal, too few clips, speed bounds). |
| ffprobe | Installed via Homebrew; manifest validator verifies clip durations. |
| GUI runtime | **Not run.** Headless `processing-java --run` fails (`Cannot run sketch without a display… Target VM failed to initialize`); `screencapture` cannot create an image from display; `xvfb` is unavailable via Homebrew. |
| Physical MIDI/OSC/Syphon I/O | **Not tested.** No clock, controller, or Syphon receiver was exercised here. |

Reference doctrine: `live-rig/11_repo-roles-failover.md` (authority, tiers,
failover), `live-rig/09_scene-system.md`, `live-rig/03_midi-clock-video.md`,
`live-rig/scenes/minimal-scenes.yaml`, `live-rig/scenes/heat-rehearsal.yaml`,
`live-rig/profiles/heat-practice.yaml`.

Clock doctrine is explicit: the DAW/transport owns clock. MSVP consumes
transport/clock when present; it never creates or sends clock. An endpoint losing
clock does not become a clock master.

## 3. Change report

### MSVP

- `MidiVideoSyphonBeats/MediaBank.pde` (new): manifest loading with safe
  relative paths and fallback to `video.mp4`; bounded preload (≤
  `maxPreloadedClips`, default 2); clip queue with speed/direction/loop/offset;
  freeze/retrigger/reset; render resolution; effect engine (`rgb_displace`,
  `scanline_tear`, `accumulate`, `bit_shift`, `feedback`, `hold`); VisualMemory
  with `damage`, `residue`, `pressure`, `recovery` clamped 0–1; deterministic
  seeds; operator HUD separate from clean Syphon buffer.
- `MidiVideoSyphonBeats/MidiVideoSyphonBeats.pde`: loads the bank; added
  `renderFrame()`/buffers; `draw()` renders clean output and sends
  `renderBuffer` to Syphon; added `/msvp/clip/*`, `/msvp/effect*`,
  `/msvp/memory/*`, `/msvp/analysis/depth`, `/rig/state/*`,
  `/video/scene/payday`, `/video/scene/whips_chains_whistles_yoyos`,
  `/video/scene/yahoo_boys` OSC branches; Ch 10 note 72–79 clip pad mapping;
  CC 80–88 memory/freeze/retrigger/speed/direction/loop; CC 64 manual override;
  CC 120/121 reset; Ch 15 CC 90 analysis depth; `/msvp/state/*` broadcasts;
  manual override suppresses reactive memory.
- `MidiVideoSyphonBeats/Presets.pde`: `presetHeatPayday` (120/160/80, 4-beat
  interval, 3-beat duration, bias 0), `presetHeatWhips` (220/200/140, 2-beat
  interval, 4-beat duration, bias +1), `presetHeatYahoo` (180/120/100, 6-beat
  interval, 2-beat duration, bias −1); notes 65/66/67.
- `MidiVideoSyphonBeats/ActionRouter.pde`: resolves `heat_payday`,
  `heat_whips`, `heat_yahoo` in addition to existing presets.
- `MidiVideoSyphonBeats/RigMapping.pde`: Ch 15 CC 20 drives `frZoneEnergy` and
  visual memory, keeping frZone additive.
- `data/heat/media_bank.json`: 8 clips, 1280×720 target, max 2 preloaded, loop
  windows, speeds 0.25–2, seeds 101–108, memory bounds.
- `tools/validate_media_bank.py`: schema/bounds/path/loop/speed checks, ffprobe
  duration verification, minimum 8 clips.
- `tests/test_media_bank.py`: 8 regression tests.
- `docs/HEAT-MEDIA-BANK.md`: control table, manifest semantics, clean-output
  behavior, verification.
- `README.md`: short H.E.A.T. media-bank section and link.

### live-rig

- `profiles/heat-practice.yaml`: `profile.heat_practice`, scene file
  `scenes/heat-rehearsal.yaml`, required devices (`controller.edirol_pcm_30`,
  `device.bridge_host`, `device.msvp`, `audio.output.pa`), optional frZone,
  Maschine, nw_wrld; explicit clock doctrine, safety states, degrade/assumptions
  checklist, rehearsal-only note.
- `scenes/heat-rehearsal.yaml`: 9 entries — `scene.intro`, `scene.crash`,
  `scene.soft`, `scene.clean_camera`, `state.blackout`,
  `state.manual_override`, `scene.payday`,
  `scene.whips_chains_whistles_yoyos`, `scene.yahoo_boys`.
- `interop/rig.contract.json` and `mappings.json`: three H.E.A.T. semantic
  scenes have momentary bindings, and eight `event.select_clip_01` through
  `event.select_clip_08` bindings select clips persistently. OSC is primary;
  channel 10 MIDI is an alternative, never a simultaneous route. An empty OSC
  clip selector leaves the current selection unchanged. The control profile's
  eleven payloads are checked against these authority mappings by the new
  validator. Runtime-profile export 1.1.0 carries canonical bindingRefs and
  mappings; runtime control is not generated from or linked to these fields.
- `live-rig/11_repo-roles-failover.md` etc. remain authoritative; no framework
  or authority change was introduced.

### live-rig-control

- `src/mappings.json`: `heat` profile (38 pads, grid 8×6, parameter board)
  with cues (notes 65–67, 64, CC64, note 63), eight clip pads (notes 72–79,
  exclusive group `heat_clip`), freeze/retrigger/speed/direction/loop, analysis
  depth, memory reset, seven macro lanes, and four memory CC lanes.
- OSC addresses use the canonical `/msvp/*`, `/rig/state/*`, `/video/scene/*`
  vocabulary; MIDI channels/CCs follow the scene/system convention.
- `server/heat-profile.test.js` guards profile shape, cue/clip IDs and
  simulation payloads; `server/package.json` also includes routing, operator,
  feedback and pipeline tests. Their final results remain pending.
- `server/simulate-mapping.js` was used to verify on/off and slider payloads
  (e.g. `/video/scene/payday [1]` / `[0]`, `/msvp/clip/select ["clip_01"]`,
  `/rig/state/blackout [1]`, `/msvp/analysis/depth`, `/msvp/memory/reset ["all"]`).
- The existing generic web app reads `../src/mappings.json` and renders profiles
  generically; the `heat` profile is therefore consumable by that page. A
  dedicated mobile/operator page beyond the generic profile view is still a
  recommended follow-up.

### Verification commands

Run from the repo roots:

```sh
# MSVP
cd MSVP
python3 tools/validate_media_bank.py MidiVideoSyphonBeats/data/heat/media_bank.json
python3 -m unittest discover -s tests -v
rm -rf /tmp/msvp-build
processing-java --sketch=MidiVideoSyphonBeats --output=/tmp/msvp-build --build

# live-rig
cd live-rig
node tools/validate-profiles.js profiles/heat-practice.yaml
node tools/validate-scenes.js scenes/heat-rehearsal.yaml
node tools/validate-rig-contract.js interop/rig.contract.json --mappings mappings.json

# live-rig-control
cd live-rig-control
node server/validate-mappings.js
cd server && npm test
node simulate-mapping.js --id heat_clip_01 --state on
node simulate-mapping.js --id heat_blackout --state on
```

Historical results from the earlier pass (not a current run): MSVP build exit 0; 9/9 unit tests; manifest `PASS
(8 clips)`; profile OK; scenes OK 9 entries; contract OK with 7 repos; mappings
valid; iOS mappings copy byte-identical; handbook regenerated with heat;
`validate_msvp_live_rig_control.py` PASS; standalone Swift `MappingValidator`
OK; server test 6/6 (including `heat-profile.test.js`); simulation produced the
expected OSC/MIDI payloads above.

Historical CI observations, requiring recheck after the current edits: `src/mappings.json` and
`ios/Sources/LiveRigControlApp/Resources/mappings.json` are byte-identical
(cmp 0), and `docs/operator-handbook.md` was regenerated so the handbook drift
gate passes. `swift test --filter MappingValidatorTests` still fails to build
the `LiveRigControlApp` target because `Package.swift` does not provide the
SwiftUIMacros plugin; the standalone `MappingValidator` binary passes the strict
grid/collision/MIDI/OSC checks. This is a package-build issue, not a mapping
validation failure. `docs/03_control-reference.md` remains stale (omits
seedbox/heat) with no CI gate.

## 4. Rehearsal manual test checklist

Record actual results; do not mark a line pass from static validation alone.

- [ ] **Build/manifest** — manifest validator PASS; MSVP builds; 8 clips present.
- [ ] **Launch** — start MSVP with the rig-tuned/interop profile; HUD shows the
  default clip, render size 1280×720, memory 0, no error; Syphon receiver sees
  a clean image with no HUD.
- [ ] **Select 8 clips** — use Ch 10 notes 72–79 or OSC `/msvp/clip/select`;
  each clips plays, selection persists, off/empty selector keeps the current
  clip. Check the 8 pad labels and exclusive-group behavior in the operator page.
- [ ] **Freeze/retrigger** — CC 84/OSC freeze holds a frame; off resumes; CC 85/
  OSC retrigger restarts the active clip at its loop start.
- [ ] **Speed/direction/loop** — CC 86 speed changes playback; CC 87 below 64
  reverses; CC 88 toggles loop; verify `clip_03`'s loop region and that
  quantization waits for a beat when clock is present.
- [ ] **Effects** — trigger `rgb_displace`, `scanline_tear`, `accumulate`,
  `bit_shift`, `feedback`, `hold`; confirm effects replace the beat window and
  clear/retrigger resets.
- [ ] **Memory** — raise CC 80–83; confirm bounded 0–1 values and visible
  change; Reset Memory (CC 120/121 or the pad) zeroes all four; manual override
  (CC 64 / `/rig/state/manual_override`) suppresses reactive memory; restore
  after override.
- [ ] **Blackout** — trigger Ch 10 note 63 or `/rig/state/blackout [1]`; output
  goes black immediately and latches; ordinary scene modulation does not clear
  it; explicit off restores.
- [ ] **Clock loss** — stop the DAW clock; confirm MSVP does not send clock and
  does not become a clock master; playback/controls still work; resume clock and
  confirm quantized launch/loop behavior.
- [ ] **frZone loss** — bypass/unplug frZone or Ch 15 CC 20; manual clips,
  effects, memory reset, and blackout still work; analysis depth remains manual
  and memory does not drift.
- [ ] **Audio independence** — mute/disable MSVP or the video process; audio
  continues; blackout/clean fallback remains visible where applicable.
- [ ] **Offline** — disconnect network; local manifest, clips, MIDI/OSC, and
  Syphon still work; no network calls.
- [ ] **Operator page** — load the `heat` profile; 38 pads, 8 clips, local intent
  versus endpoint feedback, exclusive clip group, blackout safety, no collisions; slider ranges
  map to 0–127/0–1 as documented.
- [ ] **Feedback and route loss** — confirm actual MSVP state arrives on the
  local feedback port, unknown/stale behavior after disconnect and unchanged
  fields, and separate OSC-primary and MIDI-fallback operation. Test a held
  effect release and recovery from a dropped connection without relying on a
  local highlight as proof.
- [ ] **Contract** — validate canonical bindings and synchronize downstream
  snapshots and operator mappings before rehearsal.

## 5. Unresolved risks

1. **GUI runtime unverified.** Clip playback, freeze/retrigger, loop regions,
   effect mixing, memory accumulation, and Syphon forwarding were not observed
   on a display in the historical pass. Negative `Movie.speed` reverse is
   especially runtime-dependent (GStreamer/Processing backend). First non-preloaded
   clip selection may hitch while loading; bounded preload mitigates but does not
   guarantee zero hitch.
2. **Canonical propagation gap.** The control profile is not generated from
   bindingRefs. The runtime export now carries mappings, but the control
   consumer must be updated to validate and use them.
3. **Performance unknown at 1280×720.** Effects and accumulation may be CPU/GPU
   heavy; render resolution is configurable but should be profiled on the
   rehearsal machine. Multiple preloaded clips and memory buffers add memory
   pressure.
4. **Timing/memory quantization.** Memory updates use a clamped frame `dt`; under
   long frame drops or paused frames, memory can lag real time. It is bounded and
   recoverable, but not a deterministic audio-rate clock.
5. **Transport assumptions.** MIDI channels/CCs and OSC ports assume the existing
   bridge/IAC setup. Controller hardware and channel assignments must be confirmed
   on the actual desks; the profile is not a substitute for a physical smoke
   test.
6. **Transport and state.** H.E.A.T.-specific routing and bridge feedback are
   in progress; unrelated profiles may emit both configured transports. Local
   highlights are intent; received fields can go stale, and feedback is not
   authenticated. Override and persistent song identity require an explicit
   producer feedback contract. Verify disconnect and release behavior physically.
7. **Media authenticity.** Placeholder clips are generated test imagery, not
   band footage or reference recordings. No tempos or song structures were
   inferred. Ben and band members should define artistic treatment; no reference
   recordings were found in the queried library.
8. **Operator UI depth.** The web app has provisional H.E.A.T. feedback work;
   dedicated mobile layout and physical active-state/UX validation remain open.
   The historical SwiftUIMacros failure and iOS mapping synchronization need
   rechecking against the current work; `docs/03_control-reference.md` is stale.

## 6. Recommended next work

1. Run a display-capable smoke test on the rehearsal Mac: IAC/loopback, DAW
   clock, Syphon receiver, and a real controller; capture HUD and Syphon frames
   for each checklist line.
2. Finish and verify the versioned export and cross-repository validator; merge
   the authority prerequisite before the control CI gate. Decide whether runtime
   bindingRef consumption is needed; verify single-route cues and clips, then
   sync the iOS copy and handbook as needed.
3. Update `docs/03_control-reference.md` (currently stale) and, if CI relies on
   `swift test`, fix the `Package.swift`/SwiftUIMacros plugin build issue.
4. Verify the existing `heat` operator feedback and routing on real equipment;
   assess mobile layout, analysis-depth readout, transitions and exclusive groups.
5. Profile 1280×720 effects and memory at rehearsal frame rates; record drop
   counts and adjust render resolution/preload defaults.
6. Add runtime integration tests or a harness that executes `loadMediaBank` and
   a few state transitions without a GUI (or on a display VM), including missing
   clip, malformed manifest, path traversal, and clock-loss cases.
7. If reference recordings become available, generate offline analysis fixtures
   and test playback/tempo mapping without asserting invented song structure.
8. Update the operator handbook and show-night card with the exact bridge ports,
   MIDI channels, and failover sequence once the smoke test confirms them.

## 7. Authority and boundaries

`live-rig` remains the authority for topology, vocabulary, failover doctrine,
and exported snapshots. MSVP is a peer endpoint and a visual consumer, not a
clock master. `live-rig-control` consumes the contract and mapping profile; it
does not redefine scene IDs. Analysis (`frZone`) is additive; if it is absent,
scene base plus manual macros remain operational. No credentials, network
services, or distributed infrastructure were introduced. No physical performance
verification is claimed.