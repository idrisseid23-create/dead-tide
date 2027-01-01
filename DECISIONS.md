# Decisions
- Saves go to branch `main`: a fresh clone shows main first, so a later session always finds STATE.md.
- A scheduled task wakes the same session every 2 hours to carry on.
- Models are compressed with quantization only, not Meshopt, so they load even if WASM is blocked.
- The player's own collision is plain JavaScript over a triangle tree. Rapier (WASM) handles loose props and ragdolls, with cannon-es as the fallback.
- The published page's own rules could not be tested; the local server copies the documented ones, with and without WASM.
- Build order: Night 1 fully playable, then each night in turn (the owner asked for this on 2027-01-01).
