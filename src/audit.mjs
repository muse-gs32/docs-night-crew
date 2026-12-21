// Deterministic evidence collection for Docs Night Crew.
// No model calls here: every finding in the morning report must trace
// back to a file and line that a maintainer can open.
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const SKIP_DIRS = new Set(["node_modules", ".git", "runs", "dist", "coverage"]);
const LINK_RE = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const TODO_RE = /\b(TODO|FIXME|XXX)\b[:\s]*(.*)/;

async function walk(dir, base, out) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) {
        await walk(path.join(dir, entry.name), base, out);
      }
    } else if (entry.isFile()) {
      out.push(path.relative(base, path.join(dir, entry.name)));
    }
  }
  return out;
}

async function exists(file) {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

function isExternal(target) {
  return /^(https?:|mailto:|#)/i.test(target);
}

/**
 * Audit a target repository directory.
 * Returns plain JSON evidence: broken relative Markdown links,
 * TODO/FIXME debt, and missing README/LICENSE at the root.
 */
export async function collectEvidence(targetDir) {
  const root = path.resolve(targetDir);
  const files = (await walk(root, root, [])).sort();
  const brokenLinks = [];
  const todos = [];

  for (const rel of files) {
    if (!/\.(md|markdown|txt|mjs|js|ts|py)$/i.test(rel)) continue;
    const text = await readFile(path.join(root, rel), "utf8");
    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (/\.md$/i.test(rel)) {
        for (const match of line.matchAll(LINK_RE)) {
          const target = match[1].split("#")[0];
          if (!target || isExternal(match[1])) continue;
          const resolved = path.resolve(path.dirname(path.join(root, rel)), target);
          if (!(await exists(resolved))) {
            brokenLinks.push({ file: rel, line: i + 1, target: match[1] });
          }
        }
      }
      const todo = line.match(TODO_RE);
      if (todo) {
        todos.push({ file: rel, line: i + 1, kind: todo[1], text: todo[2].trim().slice(0, 120) });
      }
    }
  }

  const names = new Set(files.filter((f) => !f.includes(path.sep)).map((f) => f.toLowerCase()));
  return {
    target: root,
    filesScanned: files.length,
    brokenLinks,
    todos,
    hasReadme: [...names].some((n) => n.startsWith("readme")),
    hasLicense: [...names].some((n) => n.startsWith("license") || n.startsWith("licence")),
  };
}

/** One-line-per-finding summary the inspector agent explains. */
export function summarize(evidence) {
  const lines = [
    `Files scanned: ${evidence.filesScanned}`,
    `Broken relative links: ${evidence.brokenLinks.length}`,
    ...evidence.brokenLinks.map((b) => `  - ${b.file}:${b.line} -> ${b.target}`),
    `TODO/FIXME markers: ${evidence.todos.length}`,
    ...evidence.todos.map((t) => `  - ${t.file}:${t.line} ${t.kind} ${t.text}`),
    `README present: ${evidence.hasReadme ? "yes" : "NO"}`,
    `LICENSE present: ${evidence.hasLicense ? "yes" : "NO"}`,
  ];
  return lines.join("\n");
}
