status: BUILDING
last checkpoint (UTC): 2027-01-01T16:48:43Z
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

## Where we are (wave 2 running, workflow wf_882ea587-bfd)
- Full campaign title to ending: seeds 5 and 12 done without an error (ending 3 both times, before the Crowe fixes).
- After the wave: apply my Night 5 door fix (only the player's own hand lets Crowe in; spot door.let when the door is broken), rerun `SEED=5 MAX=700 node tools/test/play.mjs 0 --to=5` for three seeds, endings.mjs for all five kinds, merge out/proof/*.json into features.json, judges, update the private copy.
- node --check on a .js file here can miss errors: check a copy named .mjs.

- 14:55 UTC: browser queue was jammed (about 120 waiting runs for 2 slots). `tools/test/lock.sh` now gives up after 30 min (exit 75, prints NOT RUN). My Night 5 test copy with the door fix is `scratchpad/snap2`; run `SEED=5|9 MAX=200 node tools/test/play.mjs 5` there when the slots are free.

- 16:40 UTC: wave 2 builders were cut off by the usage limit at about 15:22 (no reports; their work and out/proof/*.json are saved). Do NOT resume that workflow. Main session: merge, boot check, campaigns, then a smaller wave 3 for what their proof files list as open.
