status: BUILDING
last checkpoint (UTC): 2027-01-01T17:36:54Z
session id: dt-session-A
current phase: 5 to 7 (all nights play through with the bot; wave 2 fills in the remaining features)
next three jobs: finish wave 2 (wf_882ea587-bfd) | merge Night 5 door fix, rerun campaigns and endings | judges, then update the private copy
open blockers: huggingface.co blocked (Kokoro is used instead)
features passing: 0
judge rounds used: none
tries used per open task: none
game link: https://claude.ai/artifact/Hz33iAkdL1haVnYiVUJqrs (private)
save files: this repo, branch main

## Private copy on claude.ai
- Artifact "DEAD TIDE", slug `8988dff1-fd35-4309-b164-2fa506ca6ba4`, version `1798803815-b00d` (commit ecea5a4), visible to the owner only.
- To update: `publish_files` with slug + base_version and ONLY the files that changed since that commit (`git diff --name-only ecea5a4`), paths kept the same. Max 256 files / 64 MiB a call. Leave out `tools/`, `*.md`, `features.json`, `setup.sh`.
- .glb files are served as downloads that the page loads with fetch: fine for the owner, but visitors on a public link would not get them (LIMITS.md).

## Where we are (1 January 2027, 17:45 UTC)
- All five nights can be won by the test player with the real controls. Title to ending ran without an error on seeds 5, 9 and 12. All five endings run (`endings.mjs`).
- Fixed today: fog inside the tower on Night 2, torch burning out close up, castaway as a real enemy, Bloated joins its push, Crowe's door rule.
- Running: three fixers (graphics memory over budget, hands in walls, left/right sound and hum) and two picture inspectors working in a frozen copy (`scratchpad/snap`). Their reports decide the next fixes.
- `node tools/test/prove.mjs` gathers every result into `proof/checklist.json`; `--mark` writes it into features.json. Pictures looked at go in `proof/seen.json`.
- `tools/test/winnable.sh` plays ten careful and ten careless runs of every night without a browser -> out/winnable.txt.
- Next: fix what the inspectors report, full judge panel (A6), update the private copy, final report, STATUS DONE, turn the schedule off.
- `node --check` on a .js file here can miss errors: check a copy named .mjs. Do NOT resume workflow wf_882ea587-bfd.
