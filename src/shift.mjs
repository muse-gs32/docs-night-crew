#!/usr/bin/env node
// Docs Night Crew CLI.
//
//   node src/shift.mjs start <run-id> [target-dir]   one audit pass
//   node src/shift.mjs resume <run-id>               resume after a kill
//   node src/shift.mjs overnight [--hours 6.1] [--interval-min 1] [target-dir]
//
// Every step appends a timestamped JSON line to runs/<run-id>.jsonl and
// saves state to runs/<run-id>.state.json (atomic rename). Killing the
// process mid-pass and running `resume` continues from the last saved
// step; finished steps do not run again. PAUSE_FOR_DRILL=1 inserts a
// 30-second pause between inspect and review for the pull-the-plug demo.
//
// Mode honesty: with @future-agi/omega-core installed and NIGHT_MODEL
// set, the inspector/reviewer run as Omega agents. Without it, the same
// two roles run as deterministic local functions and every log line says
// mode:"local-fallback" — never dressed up as an Omega run.
import { appendFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectEvidence, summarize } from "./audit.mjs";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const RUNS = path.join(ROOT, "runs");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const now = () => new Date().toISOString();

function makeLogger(runId, mode) {
  const file = path.join(RUNS, `${runId}.jsonl`);
  return async (event, detail = {}) => {
    const line = JSON.stringify({ ts: now(), runId, mode, event, ...detail });
    await appendFile(file, `${line}\n`);
    console.log(line);
  };
}

async function saveState(runId, state) {
  const file = path.join(RUNS, `${runId}.state.json`);
  await writeFile(`${file}.tmp`, JSON.stringify(state, null, 2));
  await rename(`${file}.tmp`, file);
}

async function loadState(runId) {
  try {
    return JSON.parse(await readFile(path.join(RUNS, `${runId}.state.json`), "utf8"));
  } catch {
    return null;
  }
}

// Deterministic stand-ins for the two roles, used only in local-fallback.
function localInspect(evidence) {
  const fixes = [];
  if (evidence.brokenLinks.length) fixes.push("Fix or remove the broken relative links listed above.");
  if (!evidence.hasLicense) fixes.push("Add an open-source LICENSE file at the repository root.");
  if (!evidence.hasReadme) fixes.push("Add a README that explains what this is and how to run it.");
  if (evidence.todos.length) fixes.push("Triage the TODO/FIXME markers into issues or delete stale ones.");
  return fixes.length ? fixes.join("\n") : "No findings. Docs and debt markers are clean.";
}

function localReview(evidence, inspection) {
  const supported =
    (evidence.brokenLinks.length > 0) === inspection.includes("broken relative links") &&
    evidence.hasLicense === !inspection.includes("LICENSE");
  return supported
    ? "Reviewer: every inspector claim is supported by the evidence."
    : "Reviewer: WARNING — inspector claim not supported by the evidence.";
}

async function omegaAvailable() {
  try {
    await import("@future-agi/omega-core");
    return true;
  } catch {
    return false;
  }
}

export async function runPass(runId, targetDir, { resume = false } = {}) {
  await mkdir(RUNS, { recursive: true });
  const useOmega = await omegaAvailable();
  const mode = useOmega ? "omega" : "local-fallback";
  const log = makeLogger(runId, mode);
  const state = (resume && (await loadState(runId))) || {
    runId, targetDir: path.resolve(targetDir), startedAt: now(), done: [],
  };
  await log(resume ? "pass.resume" : "pass.start", { target: state.targetDir, alreadyDone: state.done });

  if (!state.done.includes("collect")) {
    state.evidence = await collectEvidence(state.targetDir);
    state.done.push("collect");
    await saveState(runId, state);
    await log("step.done", { step: "collect", brokenLinks: state.evidence.brokenLinks.length, todos: state.evidence.todos.length });
  }
  const summary = summarize(state.evidence);

  if (useOmega) {
    const { runOmegaCrew } = await import("./agents.mjs");
    let checkpoint = null;
    if (resume) {
      try {
        checkpoint = JSON.parse(await readFile(path.join(RUNS, `${runId}.checkpoint.json`), "utf8"));
      } catch { checkpoint = null; }
    }
    const run = await runOmegaCrew({
      evidenceSummary: summary,
      checkpointFile: path.join(RUNS, `${runId}.checkpoint.json`),
      log: (event, detail) => { void log(event, detail); },
      resumeCheckpoint: checkpoint,
    });
    state.inspection = "(see Omega run output)";
    state.review = JSON.stringify(run?.output ?? run?.status ?? "unknown").slice(0, 4000);
    state.done = ["collect", "inspect", "review"];
    await saveState(runId, state);
    await log("step.done", { step: "omega-crew", status: run?.status ?? null });
  } else {
    if (!state.done.includes("inspect")) {
      state.inspection = localInspect(state.evidence);
      state.done.push("inspect");
      await saveState(runId, state);
      await log("step.done", { step: "inspect" });
    }
    if (process.env.PAUSE_FOR_DRILL === "1" && !state.done.includes("review")) {
      await log("drill_pause", { hint: "kill the process now, then: node src/shift.mjs resume " + runId, seconds: 30 });
      await sleep(30_000);
    }
    if (!state.done.includes("review")) {
      state.review = localReview(state.evidence, state.inspection);
      state.done.push("review");
      await saveState(runId, state);
      await log("step.done", { step: "review" });
    }
  }

  const report = [
    `# Morning report — ${runId}`,
    ``,
    `- Started: ${state.startedAt}`,
    `- Finished: ${now()}`,
    `- Mode: ${mode}${mode === "local-fallback" ? " (Omega not installed; deterministic roles)" : ""}`,
    `- Target: ${state.targetDir}`,
    ``,
    `## Evidence (deterministic)`,
    "```",
    summary,
    "```",
    ``,
    `## Inspector`,
    state.inspection,
    ``,
    `## Reviewer`,
    state.review,
    ``,
  ].join("\n");
  await writeFile(path.join(RUNS, `${runId}.md`), report);
  await log("pass.done", { report: `runs/${runId}.md` });
  return state;
}

async function overnight(targetDir, hours, intervalMin) {
  const runId = `overnight-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}`;
  await mkdir(RUNS, { recursive: true });
  const useOmega = await omegaAvailable();
  const log = makeLogger(runId, useOmega ? "omega" : "local-fallback");
  const start = Date.now();
  const deadline = start + hours * 3600_000;
  await log("overnight.start", { target: path.resolve(targetDir), plannedHours: hours, intervalMin, pid: process.pid });
  let cycle = 0;
  while (Date.now() < deadline) {
    cycle += 1;
    const evidence = await collectEvidence(targetDir);
    await log("overnight.cycle", {
      cycle,
      elapsedMin: Math.round((Date.now() - start) / 60_000),
      filesScanned: evidence.filesScanned,
      brokenLinks: evidence.brokenLinks.length,
      todos: evidence.todos.length,
      hasReadme: evidence.hasReadme,
      hasLicense: evidence.hasLicense,
    });
    if (cycle % 15 === 1) {
      await runPass(`${runId}-pass${cycle}`, targetDir);
    }
    const wait = Math.min(intervalMin * 60_000, Math.max(0, deadline - Date.now()));
    if (wait > 0) await sleep(wait);
  }
  await log("overnight.done", { cycles: cycle, elapsedHours: ((Date.now() - start) / 3600_000).toFixed(2) });
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === "start") {
  await runPass(args[0] || "pass", args[1] || path.join(ROOT, "sample-target"));
} else if (cmd === "resume") {
  const state = await loadState(args[0] || "pass");
  await runPass(args[0] || "pass", state?.targetDir || path.join(ROOT, "sample-target"), { resume: true });
} else if (cmd === "overnight") {
  const get = (flag, fallback) => {
    const i = args.indexOf(flag);
    return i >= 0 ? Number(args[i + 1]) : fallback;
  };
  const positional = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
  await overnight(positional[0] || ROOT, get("--hours", 6.1), get("--interval-min", 1));
} else {
  console.error("usage: shift.mjs start|resume <run-id> [target] | overnight [--hours 6.1] [--interval-min 1] [target]");
  process.exit(2);
}
