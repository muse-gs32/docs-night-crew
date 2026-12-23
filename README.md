# Docs Night Crew

Built for the **WeMakeDevs Night Shift** hackathon (Dec 17–23, 2026):
build it with Tirion, run it on Omega, check it with SonarQube, wake up
to a morning report.

Every repo rots the same quiet way: a README links to a guide that was
renamed, TODOs pile up with no owner, the LICENSE never got added.
Docs Night Crew is a two-agent crew that audits a repository overnight
and leaves one report a maintainer can act on.

## How it works

1. **Collect** (deterministic, no model): scan the target repo for
   broken relative Markdown links (file + line), TODO/FIXME markers,
   and missing README/LICENSE. Every finding traces to a line you can open.
2. **Inspect** (Omega agent): explain the evidence and what to fix first.
   The agent only sees the evidence — it cannot invent findings.
3. **Review** (Omega agent): verify the inspector's claims against the
   original evidence and flag anything unsupported.

State is saved atomically after every step (`runs/<id>.state.json`, plus
Omega's own checkpoint via an `onEvent` saver). Kill the process
mid-pass, run `resume`, and it continues from the last saved step —
finished steps do not run again.

## Run

Node.js 22.18+.

```bash
npm install                 # @future-agi/omega-core
export NIGHT_MODEL=ollama:qwen2.5:3b   # local model, no API key
node src/shift.mjs start first-pass sample-target
cat runs/first-pass.md
```

`sample-target/` is a tiny repo with two broken links, two TODO/FIXME
markers and no LICENSE, so the first report has real findings.

Without the Omega package installed, the same two roles run as
deterministic local functions and every log line says
`mode:"local-fallback"` — the audit, checkpointing and resume behave
identically; only the explanation layer differs. Nothing is dressed up
as an agent run that wasn't one.

## Pull-the-plug test

```bash
PAUSE_FOR_DRILL=1 node src/shift.mjs start recovery-demo sample-target
# wait for drill_pause, then Ctrl+C (or kill -9)
node src/shift.mjs resume recovery-demo
cat runs/recovery-demo.jsonl   # inspect ran once; resume starts at review
```

## Overnight run (6+ hours unattended)

```bash
bash overnight.sh /path/to/your/repo
```

One timestamped audit cycle per minute and a full crew pass every
15 cycles, logged as JSON lines to `runs/overnight-<date>.jsonl`, with
a morning report per pass. The log is the evidence: first and last
timestamps, every cycle, no gaps edited in afterwards.

## Tests

```bash
npm test
```

Covers broken-link detection (external/anchor links ignored, line
numbers exact), TODO/FIXME collection, README/LICENSE presence, and
zero-finding summaries. The deterministic core has no dependencies.

## Status / honesty box

- [x] Deterministic audit core + tests
- [x] Checkpoint/resume, pull-the-plug verified locally
- [x] Overnight logger (real timestamps, started during the event)
- [x] Omega live run — real `mode:"omega"` passes in
      `runs/omega-probe-20261223.jsonl` and the overnight pass reports
- [x] Tirion session in the demo video (`demo-video.mp4`, transcript in
      `docs/tirion-session-20261223.jsonl`)
- [x] SonarQube Cloud quality gate **Passed** on `main`:
      https://sonarcloud.io/summary/overall?id=muse-gs32_docs-night-crew&branch=main

## AI tools

Built with AI assistance during the hackathon window; design, evidence
rules and final code reviewed and tested by the entrant. Tirion/Omega
usage is stated above exactly as far as it has actually run.

## Submission status (2026-12-23)

- **Omega run**: real `mode:"omega"` pass in `runs/omega-probe-20261223.jsonl`
  (inspector + reviewer succeeded, checkpointed every step).
- **Pull-the-plug**: `kill -9` mid-inspect, then `resume` — see
  `runs/recovery-20261223.jsonl` (`alreadyDone:["collect"]`, no re-run).
- **Tirion**: headless session transcript in
  `docs/tirion-session-20261223.jsonl`; it added the sample-target test
  in `tests/audit.test.mjs` (4/4 tests pass).
- **Overnight log**: `runs/overnight-20261223.jsonl`, started
  2026-12-23 11:23 CST, one timestamped cycle per minute, full Omega
  crew pass every 15 cycles. Honest break: the first process died after
  cycle 39 (2026-12-23 12:01 CST); it was restarted 2026-12-23
  14:53 CST (new `overnight.start` line in the same log, cycle counter
  restarts at 1) and runs 6.1 h from the restart. No timestamps were
  backfilled — the gap is visible in the log.
- **Demo video**: `demo-video.mp4` (2:52) — report, Tirion edit, Omega
  run, pull-the-plug, overnight log.
- **SonarQube Cloud**: quality gate **Passed** on `main` (Sonar way,
  0 issues, 0.0% duplication):
  https://sonarcloud.io/summary/overall?id=muse-gs32_docs-night-crew&branch=main
