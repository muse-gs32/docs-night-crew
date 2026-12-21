# Morning report — recovery-demo

- Started: 2026-12-21T16:41:33.704Z
- Finished: 2026-12-21T16:41:36.711Z
- Mode: local-fallback (Omega not installed; deterministic roles)
- Target: /home/hatch/workspace/night-shift-20261222/docs-night-crew/sample-target

## Evidence (deterministic)
```
Files scanned: 2
Broken relative links: 2
  - README.md:3 -> docs/setup.md
  - README.md:4 -> docs/api.md
TODO/FIXME markers: 2
  - README.md:6 TODO document the config file format.
  - app.mjs:1 FIXME replace the hard-coded port before release.
README present: yes
LICENSE present: NO
```

## Inspector
Fix or remove the broken relative links listed above.
Add an open-source LICENSE file at the repository root.
Triage the TODO/FIXME markers into issues or delete stale ones.

## Reviewer
Reviewer: every inspector claim is supported by the evidence.
