# Demo video script (≤ 3:00)

Record terminal + browser, 1080p. No cuts inside the pull-the-plug segment.

| Time | On screen | Say |
|---|---|---|
| 0:00–0:20 | `runs/first-pass.md` morning report | "Docs Night Crew audits a repo overnight — broken README links, TODO debt, missing LICENSE — and leaves one report. Two agents: an inspector explains the evidence, a reviewer checks it against the original files." |
| 0:20–0:50 | Tirion open on this repo; ask it for one small change (e.g. add a test), show the edit + SonarQube result | "Built with Tirion. SonarQube checks every push." |
| 0:50–1:10 | SonarQube Cloud project page, quality gate **Passed** on `main`, commit SHA visible | "Quality gate passing on main." |
| 1:10–1:40 | `node src/shift.mjs start demo sample-target`, log lines, report with 2 broken links | "Evidence is deterministic — file and line for every finding. The agents only explain and verify; they can't invent findings." |
| 1:40–2:40 | `PAUSE_FOR_DRILL=1 node src/shift.mjs start recovery-demo sample-target`; wait for `drill_pause`; **kill -9**; `node src/shift.mjs resume recovery-demo`; `cat runs/recovery-demo.jsonl` | "Pull the plug mid-job. Checkpoint was saved after inspect. Resume starts at review — inspect does not run again. That's the log proving it." |
| 2:40–3:00 | `runs/overnight-<date>.jsonl` first/last lines + morning report | "Six-plus hours unattended, one timestamped cycle a minute. Wake up to the report." |

Checklist before recording: Omega installed + `NIGHT_MODEL` set so log
mode reads `"omega"`; Sonar gate green on the exact `main` commit shown;
overnight log finished (≥6h span); no secrets on screen.
