// The two-agent crew, defined on Omega (@future-agi/omega-core).
//
// Inspector explains the deterministic evidence; Reviewer checks that
// explanation against the original evidence and flags anything the
// inspector invented. Omega checkpoints after every superstep, and the
// onEvent saver below persists each checkpoint atomically, so a killed
// process resumes at the next step instead of starting over
// (pattern: Future AGI docs, "Resume after a crash").
//
// The Omega package is imported lazily: the deterministic audit core and
// its tests run with zero dependencies, and `npm install` is only needed
// for the live agent run. Set NIGHT_MODEL to "<vendor>:<model>"
// (e.g. ollama:qwen2.5:3b for a local model, no API key or billing).
import { rename, writeFile } from "node:fs/promises";

export function checkpointSaver(checkpointFile, log) {
  return async (event) => {
    if (event.kind !== "workflow.checkpointed") return;
    await writeFile(`${checkpointFile}.tmp`, JSON.stringify(event.checkpoint));
    await rename(`${checkpointFile}.tmp`, checkpointFile);
    log("omega.checkpointed", {
      completed: event.checkpoint.completedNodeIds ?? null,
      next: event.checkpoint.nextNodeIds ?? null,
    });
  };
}

export async function runOmegaCrew({ evidenceSummary, checkpointFile, log, resumeCheckpoint = null }) {
  const omega = await import("@future-agi/omega-core");
  const {
    AgentWorkflowRunner,
    agent,
    agentStep,
    createOmega,
    createProviderFromModel,
    defineWorkflow,
    inputStep,
    outputStep,
  } = omega;

  const model = process.env.NIGHT_MODEL || "ollama:qwen2.5:3b";
  const inspector = agent({
    name: "Docs inspector",
    instructions:
      "You explain repository audit evidence for a maintainer. Only discuss " +
      "findings present in the evidence. Never invent files, links or counts.",
    model,
    tools: [],
  });
  const reviewer = agent({
    name: "Docs reviewer",
    instructions:
      "You verify an inspector's explanation against the original evidence. " +
      "List every claim that is not supported by the evidence; if all claims " +
      "are supported, say so in one line. End with the single most important fix.",
    model,
    tools: [],
  });

  const crew = defineWorkflow({
    name: "Docs night crew",
    steps: [
      inputStep(),
      agentStep("inspect", inspector, {
        input: "Explain this audit evidence and what to fix first:\n{{input.evidence}}",
      }),
      agentStep("review", reviewer, {
        input:
          "Evidence:\n{{input.evidence}}\n\nInspector said:\n{{nodes.inspect.content}}\n\n" +
          "Verify the inspector against the evidence.",
      }),
      outputStep("final", { inputFrom: "nodes.review.content" }),
    ],
  });

  const app = createOmega({
    providers: [createProviderFromModel(model)],
    tools: [],
  });
  const runner = new AgentWorkflowRunner({
    runtime: app.runtime,
    agents: [inspector.spec, reviewer.spec],
    onEvent: checkpointSaver(checkpointFile, log),
  });

  const input = { input: { evidence: evidenceSummary } };
  const run = resumeCheckpoint
    ? await runner.resume(crew.workflow, input, { checkpoint: resumeCheckpoint })
    : await runner.run(crew.workflow, input);
  return run;
}
