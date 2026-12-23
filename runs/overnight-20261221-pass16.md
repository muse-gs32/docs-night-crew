# Morning report — overnight-20261221-pass16

- Started: 2026-12-21T16:56:54.107Z
- Finished: 2026-12-21T16:56:54.112Z
- Mode: local-fallback (Omega not installed; deterministic roles)
- Target: /home/hatch/workspace/night-shift-20261222/docs-night-crew

## Evidence (deterministic)
```
Files scanned: 14
Broken relative links: 2
  - sample-target/README.md:3 -> docs/setup.md
  - sample-target/README.md:4 -> docs/api.md
TODO/FIXME markers: 12
  - DEMO.md:7 TODO debt, missing LICENSE — and leaves one report. Two agents: an inspector explains the evidence, a reviewer checks it agai
  - README.md:15 TODO /FIXME markers,
  - README.md:38 TODO /FIXME
  - README.md:74 TODO /FIXME collection, README/LICENSE presence, and
  - sample-target/README.md:6 TODO document the config file format.
  - sample-target/app.mjs:1 FIXME replace the hard-coded port before release.
  - src/audit.mjs:9 TODO |FIXME|XXX)\b[:\s]*(.*)/;
  - src/audit.mjs:41 TODO /FIXME debt, and missing README/LICENSE at the root.
  - src/audit.mjs:89 TODO /FIXME markers: ${evidence.todos.length}`,
  - src/shift.mjs:57 TODO /FIXME markers into issues or delete stale ones.");
  - tests/audit.test.mjs:16 FIXME port\n");
  - tests/audit.test.mjs:25 TODO /FIXME debt and root file presence", async () => {
README present: yes
LICENSE present: yes
```

## Inspector
Fix or remove the broken relative links listed above.
Triage the TODO/FIXME markers into issues or delete stale ones.

## Reviewer
Reviewer: every inspector claim is supported by the evidence.
