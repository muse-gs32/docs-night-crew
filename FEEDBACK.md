# Feedback form draft (Tirion + Omega) — finalize after live runs

What worked:
- Omega checkpoint-after-superstep + onEvent saver made crash-resume a
  small, clear pattern; the Future AGI "Resume after a crash" doc mapped
  directly onto a two-agent workflow.
- Deterministic evidence + agent explanation split kept findings auditable.

What broke / was hard:
- (fill in from the actual Tirion session and Omega install/run)

What's missing:
- A keyless/scripted model mode in omega-core for CI and demos without
  a local model download.
