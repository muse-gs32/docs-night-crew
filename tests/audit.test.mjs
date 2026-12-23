import assert from "node:assert/strict";
import { mkdtemp, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { collectEvidence, summarize } from "../src/audit.mjs";

async function fixture() {
  const dir = await mkdtemp(path.join(tmpdir(), "night-crew-"));
  await mkdir(path.join(dir, "docs"));
  await writeFile(path.join(dir, "docs", "ok.md"), "# ok\n");
  await writeFile(
    path.join(dir, "README.md"),
    "# x\n[ok](docs/ok.md) [gone](docs/gone.md) [web](https://example.com) [anchor](#top)\nTODO: later\n",
  );
  await writeFile(path.join(dir, "app.mjs"), "// FIXME: port\n");
  return dir;
}

test("finds only the broken relative link, with file and line", async () => {
  const ev = await collectEvidence(await fixture());
  assert.deepEqual(ev.brokenLinks, [{ file: "README.md", line: 2, target: "docs/gone.md" }]);
});

test("collects TODO/FIXME debt and root file presence", async () => {
  const ev = await collectEvidence(await fixture());
  assert.equal(ev.todos.length, 2);
  assert.equal(ev.hasReadme, true);
  assert.equal(ev.hasLicense, false);
});

test("audits sample-target: no license and both TODO/FIXME markers", async () => {
  const ev = await collectEvidence("sample-target");
  assert.equal(ev.hasLicense, false);
  assert.equal(ev.todos.length, 2);
  assert.deepEqual(
    ev.todos.map((t) => t.kind),
    ["TODO", "FIXME"],
  );
});

test("summary states counts plainly, including zero", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "night-crew-"));
  await writeFile(path.join(dir, "README.md"), "# clean\n");
  await writeFile(path.join(dir, "LICENSE"), "MIT\n");
  const text = summarize(await collectEvidence(dir));
  assert.match(text, /Broken relative links: 0/);
  assert.match(text, /LICENSE present: yes/);
});
