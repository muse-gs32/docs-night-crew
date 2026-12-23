# Feedback — Tirion + Omega (from live runs, 2026-12-23)

## What worked

- Omega checkpoint-after-superstep + the `onEvent` saver made crash-resume
  a small, clear pattern. We killed the process with `kill -9` mid-inspect
  and `resume` continued from the saved checkpoint without re-running
  finished steps (`runs/recovery-20261223.jsonl`).
- The deterministic-evidence / agent-explanation split kept findings
  auditable: the inspector only sees collected evidence, the reviewer
  checks its claims against the same evidence.
- Tirion headless (`tirion --prompt ... --format jsonl`) wrote a real test,
  ran the suite, and left a transcript we could commit as proof
  (`docs/tirion-session-20261223.jsonl`).

## What broke / was hard

- Tirion's system prompt is ~10.7k tokens, which exceeds Groq's free-tier
  8k TPM limit — every request 413'd until we switched to a custom
  OpenAI-compatible provider. A "small context" mode would help free tiers.
- Configuring a custom provider base URL took schema spelunking:
  `base_url` under `[provider_profiles.openai_compatible]` works and
  validates, but it is not in the JSON schema or the offline guides.
- Omega model names are unforgiving: a stale model id fails the whole
  crew run with status `failed` inside an otherwise successful pass.
  Surfacing provider errors as a distinct exit code would help overnight
  monitoring.

## What's missing

- A keyless/scripted model mode in omega-core for CI and demos without a
  local model download.
- Tirion: a documented headless recipe for hackathons (provider + model +
  permission flags in one place).
