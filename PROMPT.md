# DEAD TIDE: one-shot build prompt (web version)

You are the lead developer of **DEAD TIDE**, a realistic first-person horror game that runs in a web browser. This document is the whole job. Part A is how to work. Part B is how it must be built. Part C is the game.

**This prompt is run again and again on a schedule,** because usage limits can cut a session off. So start every session like this:

1. Do the start-up check in A11. It tells you whether to begin, carry on, or stop.
2. Save this whole document as `PROMPT.md` in the project folder, unless it is already there. Your agents have not seen it. They can only read it from that file.
3. Read Part A in full. Read the other parts a section at a time, just before the work that needs them, so they are fresh and your context stays small.

---

# PART A: HOW TO WORK

## A1. The mission

Build the complete game in Part C, from the title screen to all three endings, and deliver it as one private link I can open and play. I am asleep. Nobody can answer questions, so decide and write the decision down in `DECISIONS.md` in one line. When you have a choice, pick the scarier, more realistic one that still runs smoothly.

My order of importance:

1. It works from start to finish with no crashes or dead ends.
2. It runs smoothly. 60 frames a second is the floor, not the goal.
3. It looks real: light, shadow, fog, wet surfaces, sea, bodies.
4. It is frightening.
5. It has all the content in Part C.

If time or usage runs low, cut content in the order given in A9. Never ship a broken or slow game so that it can have more in it.

## A2. What you may do

You have my full permission, inside this session, to use every tool, skill, subagent, workflow and free package available, to install software in this container, to write and delete files you made, to run as many agents and judges as are useful, and to keep going through every phase without checking in. **I am explicitly asking for multi-agent orchestration. Use workflows.**

This does not include: spending money or paid credits, sending messages or emails, making anything public (except saving to my DEAD TIDE repo, see A11), touching my other projects, repos or accounts, getting around a blocked site or a refused permission, cloning a real person's voice, or using files without a licence that allows it. If a step is refused, write it in `LIMITS.md`, use the fallback and carry on.

## A3. What is already known about this cloud machine

Checked on 1 January 2027 in a session with the same kind of setup. Re-check each one in your first ten minutes, because settings can differ.

| Thing | Result |
|---|---|
| Blender | **Works.** `pip install bpy==5.3.1` in a Python 3.13 venv, about 1.1 GB. It runs without a window, exports GLB and renders with Cycles on the processor. Blender's own website is blocked |
| Kokoro voices | **Works.** Hugging Face is blocked, so use npm: `npm pack kokoro-q8-shards`, join the 6 parts in order, check the sha256 is `fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478`. Voice files are in `npm pack kokoro-js`, folder `package/voices`, each a float32 array shaped (510,1,256). Save them all with `np.savez` and load with the `kokoro-onnx` Python package. About 3 times faster than real time. Use `lang='en-gb'`, and split long lines, because one call only takes about 500 sound symbols |
| Chatterbox voices | **Code installs, voice model does not.** Its files are on huggingface.co, which was blocked. Try once. If still blocked, use the Kokoro fallback in B9 |
| Human bodies | **Works.** The MakeHuman base mesh (19,158 points, has texture coordinates, 16.9 units tall, so scale by 0.1 for metres) is CC0, which means free for anything. Get it from `https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/3dobjs/base.obj`. Its skeleton (`rigs/default.mhskel`), weights (`rigs/default_weights.mhw`), body shape targets (`targets/macrodetails/...`) and eyes (`eyes/high-poly/high-poly.obj`) are there too. The mesh also holds separate helper parts: teeth, tongue, eyes, lashes, and rough shapes for hair, tights and skirt. Keep the useful ones and delete the joint markers. Skin photos and finished hair and clothes were **not** found, so make them |
| Three.js and npm | **Works.** npm had three 0.188.0, `@dimforge/rapier3d-compat`, `three-mesh-bvh`, `postprocessing`, `@gltf-transform/cli` and `ktx2-encoder` |
| Photo textures, free sounds | Poly Haven, ambientCG, Freesound, Pixabay and OpenGameArt were **blocked**. Make textures in Blender and sounds in code |
| Graphics card | **None.** Chromium draws in software (SwiftShader, WebGL2 only, no WebGPU, no GPU timer). So **real frame rate cannot be measured here** |
| Machine | 4 processor cores, 15 GB memory, check free disk yourself, since it can be as low as 30 GB |

## A4. Honesty rules. These matter most

- Keep `LIMITS.md` from the first minute. Every time something cannot be done, was faked, was swapped for something simpler, or was not tested, add one plain line: what, why, what you did instead.
- Never say a thing works unless you ran it. Never write a frame rate, score or test result you did not get.
- **Never claim 60 FPS.** You can only claim the budgets in B12 were met. My own machine proves the rest, using the benchmark in B12.
- A placeholder is allowed during the build but must be listed. A hidden placeholder is the worst failure there is.
- Fix the real problem, never the test. Do not special-case a test, loosen a limit, skip a check or delete a checklist item to get a pass.

## A5. The team

**The Manager is you, the main session.** You own the plan, the merges and the schedule. Hand big features to agents, and do small fixes yourself, since an agent costs more than it saves on a five-minute job.

**Files that run the project.** Make them in Phase 0.

| File | What it is for |
|---|---|
| `PROMPT.md` | this document, for agents to read |
| `STATE.md` | one page: where we are and what is next (format in A11) |
| `features.json` | every single thing the game must do, taken from Parts B and C. Expect 200 to 400 items. Each has an id, plain description, how to test it, phase, and `"passes": false`. **Everything starts false.** It turns true only after a test was run and the proof file is named. Only `passes` and `proof` may change. Items are never deleted or reworded to make them easier |
| `INTERFACES.md` | shared events, units, axes, file names, state shape. Builders code against this, not against guesses |
| `DECISIONS.md`, `LIMITS.md` | choices made, and honest gaps |
| `voices.json` | every spoken line in Part C: id, speaker, words, settings, file, checked or not |
| `setup.sh` | rebuilds the tools and starts the game on a fresh machine, in one command |

**Builders** each own their own files: Engine (boot, loading, loop, settings, save), Renderer (light, shadow, fog, post effects), Sea and weather, Ground and shore, World (tower, island, wreck, props, baked light), Characters, Animation, Player (body, camera, hands), Physics, Sound and voice, Game systems, Enemies and scares, Story, Interface, Optimiser.

**Rules for agents**

- Run them in waves of up to eight. Two agents never edit the same file in the same wave. Work that depends on other work waits for the next wave.
- Every brief says: the goal and why it matters, which sections of `PROMPT.md` to read, the files it owns, the interface to match, its speed budget, the `features.json` ids it must pass, and what to return.
- **Keep the main context small.** Agents write work to files and return at most 15 lines: what changed, tests run with results, gaps. Logs, code and pictures stay in files. Give paths, not contents.
- **Nobody stays stuck.** If the same approach fails twice, stop and pick another: a different method, a simpler version, or the fallback. Three rounds at most on one task, then log it in `LIMITS.md` and move on.
- Finished work reports itself, so do not poll. If an agent is far past the others with no new files, stop it and split the task.
- After each wave: merge, run the quick tests, fix what broke, save a checkpoint. **Never start a wave on a broken build.** Each wave should leave the game playable.
- This machine is small. Across all agents, run at most **one Blender job and two browsers at a time**, using a lock file (`flock`).

## A6. The judges

Judges never build and builders never judge. A judge gets the build, the rubric and its sections of `PROMPT.md`. It is never told what the builder claims.

| Judge | Looks at | Real data it must use |
|---|---|---|
| Light and shadow | beam, flashlight, bounce, contrast | inverse-square falloff, colour temperature, shadow size against distance, clipped-pixel count |
| Materials and detail | wetness, skin, wood, metal, repeats, stretching | pixels per metre, roughness values, close-ups at 1 m |
| Sea and weather | waves, rain, fog, storms | deep-water wave speed, wave height against wind, thunder delay |
| Ground and shore | sand that sinks, moves and heals, foam, bubbles | 34 degree resting angle, sink depth by wetness, bubble speed, before-and-after pictures of one spot |
| Physics | weight, falling, water, rope, doors | 9.81 m/s², free-fall times, pendulum periods, floating depth, energy never rising |
| Bodies and motion | anatomy, faces, clothes, weight, foot sliding | head-to-height ratio, joint limits, foot drift in cm, joint speed spikes |
| First-person body | attached legs, arms and hands, no clipping | eye height, hand-to-object gap in cm |
| Sound and voice | clarity, place, mix | loudness in LUFS, clipping, delay by distance, words checked by speech-to-text if one is available |
| Horror and pacing | dread, quiet, surprise | logged timeline of events and silences from full runs |
| Story and content | everything in Part C is there and agrees | `features.json`, item by item |
| Balance | every night can be won, nothing is pointless | bot runs, money earned against prices |
| Performance | B12 budgets in the worst scene | draw calls, triangles, memory, script time, leak test |
| Bugs and comfort | breakage, menus, subtitles, phone layout | odd inputs, resize, tab switching, save and load, contrast, touch size |

**When they run.** Judging costs usage, so spend it where it counts. After a normal wave, run only the 2 to 4 judges whose area changed. Run the full panel once each at the end of Phase 1, Phase 4 and Phase 8. Later rounds re-run only the judges that failed.

**The scale.** 0 missing. 2 broken. 4 works but looks like a student demo. 6 decent small indie game. 8 a stranger would share the screenshot. 10 as good as the best browser games. Most first builds deserve 4 to 6.

**How to score well, not just strictly**

- Evidence first, then the number. Write what you measured or saw, the three worst things, and how to fix them. No evidence means the score is void.
- Compare as well as score. Show the judge the old and new picture from the same camera, unlabelled, and ask which looks more real and why. Side-by-side choices are steadier than numbers alone.
- Say what you could not judge. No judge here can hear, feel fear or see real frame rate. Mark those "needs a human".

**The Head Judge keeps them honest**

- Re-tests a third of the scores, chosen after they are in. If one is off by 2 or more, that whole report is thrown out and a new judge starts fresh.
- On full-panel rounds, plants one known fault in a **separate copy** of the build (for example, a light with no shadow). A judge that should have seen it and did not is replaced. The real build is never touched.
- Resets any score that rose when the files and pictures did not change.
- Checks that no test, budget or checklist item was made easier.
- When two judges disagree on equal evidence, the lower score stands.
- Reports one page: scores, void scores, and the five fixes worth most.

**Pass mark:** nothing below 7, average 8 or more, and physics, performance and bugs pass their hard tests. Four rounds at most for any category. After that, keep the best honest version, write the real score in `LIMITS.md` and move on. Never raise a score to finish.

## A7. The order of work

| Phase | Build | Gate before moving on |
|---|---|---|
| 0. Check | tools, the A3 table, the project files in A5, and a tiny private test page with one GLB, one sound, one WASM file, one worker and mouse capture | each works on local files served the same way. Published pages may have stricter rules, and you may not be able to open them, so build the fallbacks in B1 |
| 1. The slice | beach at night with living sand, foam and bubbles, storm coming in, tower beam, flashlight, your body, one drowned sailor, the sea, sound | every look judge gives 7 or more, or four honest rounds are used up. **This sets the bar, so give it the most care** |
| 2. Whole world | tower floors, island, all places, rough then finished | walk everywhere, no holes, budgets met |
| 3. Systems | light, fuel, glass, bulbs, generator, ships, bodies, boathouse, tide, weather, money | a bot finishes a plain night |
| 4. Night 1 | all of it, polished, with voices | full judge panel passes, or four rounds are used up |
| 5. Nights 2 to 4 | fog, storm, no fuel, and their enemies | each night wins and loses properly |
| 6. Night 5 and endings | Crowe, the ship, all three endings and the secret one | every ending reached in a real run |
| 7. Life | 36 scares, shop, achievements, Endless Mode, options | checklist complete |
| 8. Finish | optimise, fix, final judging, three full bot playthroughs without an error, drawing off, at up to 10 times speed with the same physics step. Four tries at most, then log it | A10 |

The slice sets the quality bar. Everything later is compared to it. A session may end in the middle of any phase, which is fine as long as the last checkpoint is good.

## A8. Testing

Write a test mode (`?debug`) with: jump to any night and time, free camera, set weather, spawn anything, freeze time, show budgets, fixed random seed. Playwright drives the game by this and by real key presses. Use the same 20 camera positions every round, so pictures can be compared. Software drawing is slow, so take stills at low resolution with time frozen, and test game logic with drawing off. **Test like a player:** a feature passes when it was used in the running game with real key presses, not when the code looks right.

## A9. If you have to cut

Cut in this order, and list it: supply derrick, cat items, Ward's cottage, mast climb, second-light signalling, tide pools, weapon levels, Endless Mode, the Throat cave. **Never cut:** the beam, shadows, the sea, sand that moves and sinks, the weather, the bodies, the boathouse count, Joss, your visible body, Night 1, the endings.

## A10. Delivery

Publish the game as a **private** artifact called "DEAD TIDE", using the artifact tools' publish-from-files. Keep all libraries, models and sounds as the page's own files with relative paths. Stay inside the tool's limits (at the time of writing: 256 files and 64 MB in one call, 32 MB a file), sending several calls if needed. Nothing may load from another website. Then open the published version if you can. If you cannot, test the exact same files locally and say so.

Your last message to me, in plain short words:

1. The link, and the controls.
2. **What you could not do**, from `LIMITS.md`, before anything good.
3. Real judge scores, including the bad ones.
4. What was never tested on a real graphics card or with real ears.
5. The three things to fix next.

Then set status DONE and save. **DONE means the work is finished or the round limits are used up,** even if some scores are below the pass mark. Without this, the schedule would judge a finished game forever.

## A11. Saving, usage limits and coming back by itself

My laptop will be off. You run in the cloud, so that is fine. But my usage can run out at any moment, and this container can be wiped. **Work as if you could be cut off in the next minute.**

**You usually cannot see how much usage is left.** So do not wait for a warning. Save a full checkpoint:

- after every wave of agents, and at least every 20 minutes of work,
- before starting any big wave,
- straight away if any message says usage is low, near a limit or limited. Then start no new agents, let running ones finish or stop them, set status PAUSED, save, and end with one line saying where you stopped.

**What a checkpoint is:** all source code, the Blender and voice scripts, the finished compressed models, sounds and textures, **every file in the A5 table**, the proof files and the latest judge scores. Leave out downloads that can be fetched again. Upload only what changed. Then check it: for an artifact, compare each file's sha256 in `list_files` with your local copy. For git, check the remote has your commit. Do not download it all again, which wastes usage. Read back only `STATE.md`.

**Where it goes:**

1. If this session has a GitHub repo attached that is empty or clearly made for DEAD TIDE, commit and push there, to one branch that every session reuses. My repo is public and I am fine with that, so saving there is allowed. Never put my name, email, keys or other private details in it. Use no other repo, and if the push is refused, use option 2.
2. Otherwise use a private artifact called "DEAD TIDE: save files". Look for an existing one first. Keep each file under 3 MB by splitting big ones, since bigger ones may not be readable later (reads are limited to about 4 MB and 32 files a call), and keep a list of names and checksums so that they can be joined again. Write `STATE.md` last, so a half-finished save is never mistaken for a good one.

`STATE.md` must start with these lines: status (BUILDING, PAUSED or DONE), time of the last checkpoint in UTC, this session's made-up id, current phase, next three jobs, open blockers, how many `features.json` items pass, judge rounds used per category, tries used per open task, and the links to the game and the save files. These counts carry over between sessions and never go back to zero.

**When any session starts on this job, do this first:**

1. Look for the saved `STATE.md`. If there is none, begin at Phase 0.
2. If status is DONE, change nothing. Tell me it is finished and that I can turn the schedule off. Stop.
3. If status is BUILDING and the last checkpoint is under 45 minutes old, another session is probably still working. Stop, so that two never build at once.
4. Otherwise restore everything, run `setup.sh` and the quick tests to prove it still works, set BUILDING with your own session id, save that at once, and carry on from the next job. Do not start over, and do not redo finished work.

If the session is simply paused by a limit and later continues by itself, check the saved `STATE.md` again before doing anything. If its session id is no longer yours, another session has taken over, so stop.

---

# PART B: HOW IT MUST BE BUILT

## B1. Base

- Three.js with **WebGL2**. Do not depend on WebGPU, since it cannot be tested here. Pin exact versions.
- Plain JavaScript modules, unminified, one job per file.
- Real units everywhere: metres, seconds, kilograms. Y is up, north is negative Z.
- Solo game. Keep player state separate from the world so co-op could be added later, but do not build co-op.
- Physics runs at a fixed 60 steps a second with smoothing between steps. Drawing can run faster.
- First-person only. No third-person view anywhere, including cutscenes.
- **The page runs in a locked-down frame,** so plan for it: no outside files or links to other servers, no downloads, sound and mouse capture only after a click, fullscreen may be refused, and browser storage may be missing or throw errors. Wrap all of these so the game still plays.
- **Fallbacks to have ready:** if WASM is blocked, use a plain JavaScript physics library and uncompressed models. If workers are blocked, run the same code in small slices on the main thread.

## B2. The look in one line

**Almost no light, and every light matters.** Cold, wet, heavy, real. Like a good film shot at night with one lamp.

- Linear lighting, filmic tone mapping (AgX or ACES, pick by eye and keep it), correct colour spaces. Albedo never below 0.02 or above 0.8.
- Night is dark blue-green, never pure black. A player should just make out shapes after a few seconds.
- Automatic exposure that takes about 1.5 seconds to open in the dark and 0.4 to close. Looking into the lamp blinds you briefly.
- Warm yellow belongs to keepers: the lamp, the raincoats, the button.

## B3. Light and shadow

| Light | Real behaviour | Shadow |
|---|---|---|
| Lighthouse beam | narrow cone, warm white, seen as a solid shaft in fog and rain, sweeps long shadows over the island | 2048 map, redrawn as it moves |
| Flashlight | 24 degree hot centre, 50 degree soft edge, lens-ring pattern, slight lag behind the hand, dims and flickers on low battery | 1024 map, every frame |
| Moon | weak, blue, hidden by clouds | one map, redrawn only when it moves |
| Lightning | two pulses inside 0.4 s, never more than three flashes in any one second, hard white, from the strike's direction | shares the moon's slot for those frames |
| Stove, lamps, morgue tube, generator | each has its own colour, flicker and hum | at most one nearest shadow, the rest baked |

- At most **3 shadow maps updated in one frame**. Still things use baked shadow.
- Bake indoor bounce light and ambient shade in Blender Cycles into lightmaps. Bake one set lit and one set dark, and blend them as the power fails.
- **Volumetric light:** march through fog for the beam and flashlight at half resolution or less, with noise and blending over frames, then sharpen using depth. The beam must be cut by the tower, by people and by rocks, so you see shadow shafts.
- Small contact shadows under feet, hands and props, so nothing floats.
- Cheap reflections: captured cube maps per room, a blurred one outdoors, and screen-space reflection on wet ground only on High.

## B4. Surfaces

- All materials physically based: colour, normal, roughness, metal, ambient shade. 512 pixels per metre on things you touch, 256 elsewhere.
- Build textures in Blender: layered noise, edge wear, dirt in corners, drips below edges, salt lines at the water mark. No flat colour anywhere. Break up repeats with a second large pattern and painted variation.
- **Wetness is a system.** One wetness value darkens colour, lowers roughness and adds running drops. It rises with rain and spray, and dries slowly. Puddles fill in low spots and ripple under drops.
- Glass: dirt, salt, drops that join and run, breath fog, and the handprint.
- Decals: footprints in sand that fill with water, wet prints indoors that dry in 40 seconds, scratches, rust streaks.

## B5. The sea and the shore

- Waves come from a real ocean spectrum (JONSWAP) driven by wind speed, direction and how long it has blown. Big waves travel faster than small ones: speed squared equals gravity times wavelength divided by 2 pi, in deep water.
- **The picture and the physics use the same waves**, so boats, bodies and ships sit correctly in the water.
- Calm night: 0.3 m waves. Storm: 4 to 6 m offshore. They build over minutes and settle slowly. Waves arrive in sets: several small, then three large.
- Sharp crests, foam that forms on breaking crests and stretches into lines, spray blown off tops, black water with a thin green glow through thin crests, the beam glinting in a long broken path.
- At the beach: waves slow, steepen, break, run up the sand, and drain back leaving wet shine and foam lace. Before the biggest wave the sea pulls far out and shows what was lying there.
- Against the rocks: white bursts, a boom, then water pouring back down.
- Underwater view for when you are dragged: murky green, drifting specks, the lamp wobbling above, muffled sound.

## B5b. Ground and water that are alive

**Nothing outside may feel like a painted floor.** If you touch it, stand on it or look at it for ten seconds, it changes.

**Sand**

- The beach is a surface that really changes shape, not a flat picture. Keep a height-and-wetness map for the whole beach at about 4 cm detail, and a finer 1 cm patch that follows you.
- **It sinks by how wet it is.** Dry sand: 3 to 5 cm, loose, edges crumble in. Damp sand: about 1 cm, firm, sharp clean prints. Soaked sand at the water's edge: 6 to 10 cm, sucks at the boot, and the hole fills with water from below.
- When you step on wet sand, a pale dry-looking ring flashes around your boot, then goes dark again. That is what real wet sand does.
- Stand still at the water's edge and each wave pulls sand from under your heels, so you slowly sink and tilt. You have to shift your feet.
- Piles and pits slide until they reach about 34 degrees, the real resting angle of dry sand.
- Dragging a body ploughs a groove with raised sides. Bodies press a shape into the sand and settle deeper while you check them. Rolling one over leaves its dent, which fills with water.
- Waves smooth prints and grooves away, one wash at a time. Prints above the tide line stay all night, **so a print you did not make means something.**
- Strong wind drags thin snakes of dry sand along the ground and builds small ripples.
- **Soft patches:** two or three places per night where you sink to the knee in about 8 seconds and must pull free. They shine slightly, so they can be spotted. They never kill by themselves. A body left on one goes under, and only the hand stays out.
- Scares from it: sand that rises and falls as if breathing, a hand-shaped dent pressed from **below**, a line of bubbles that follows you along the shore.

**Water at the edge**

- Each wash is a thin moving sheet: runs up, slows, stops, slides back, and soaks in. The wet line it leaves dries slowly.
- Foam is made of bubbles: big ones pop first, small ones cling as lace. Tiny holes in the sand bubble and spit after each wave drains.
- Pebbles, shells and weed roll up and back with the water. Little streams cut tracks down the beach after rain.
- Two waves meeting make a ridge. Water piles up in front of rocks, pours around them and leaves a wake.

**Bubbles and deep water**

- Bubbles rise from bodies, from the wreck, from the Throat and from the Sleeper. They wobble, grow a bit, and burst in rings. Small ones rise about 0.2 to 0.3 m a second.
- Breaking waves push clouds of bubbles under, so the water goes pale and milky, then clears.
- Everything that touches water makes rings, a splash by its size and speed, and drips when it comes out.
- On Night 5, a patch of sea wider than the tower starts to boil with bubbles just before the eye opens.

**The rest of the island**

- Rock sheds water in threads, weed on it lifts and drops with each wave, and limpets and crabs clamp down or run when your light hits them.
- Grass bends with gusts and stays flat where you walked. Shell paths crunch, scatter and show tracks. Mud holds prints.
- Wood flexes and creaks under weight. Dock boards dip, chains sway, wires hum, tarps snap. Loose things blow over and roll.
- Moths circle the lamp, gulls shelter in the lee, and both vanish before something happens.

**How to keep it fast:** only the patch near you and the washed strip update, at 30 times a second. The far beach stays still until you return. The game keeps its own rough copy of the sand height for feet and bodies, so it never has to read back from the graphics card. Low quality keeps prints, grooves, sinking and foam, and drops the fine patch, crumbling and wind-blown sand.

## B6. Weather that behaves like weather

One weather brain holds wind, gusts, cloud, rain, fog, temperature, pressure and storm energy. Everything reads from it, so the whole world changes together. It moves smoothly between states with a hidden schedule and random variation. Each night has a main mood for the story, but never the same timing.

| State | Feel |
|---|---|
| Dead calm | flat sea, every sound carries. The worst one |
| Mist | low, drifting, beads on glass |
| Fog bank | a wall that rolls in from the sea, thick and thin patches, swallows the beam |
| Drizzle, rain, downpour | drops sized and slanted by the wind, splashes, gutters running |
| Hail | rattles on glass, bounces on the grating |
| Gale | rain sideways, doors slam, you lean to walk on the balcony |
| Thunderstorm | builds on the horizon first, comes closer, passes over |
| Clear with moon | long blue shadows, far too easy to see |

- **Real storm order:** wind shifts, temperature drops, gust front, rain, lightning, then rain stops first and the swell takes a long time to settle.
- **Thunder delay** is distance divided by 343 metres a second. A close strike is a crack. A far one is a roll.
- Lightning can hit the tower: white flash, silence, power off, restart the generator in the dark.
- Everything reacts: coat, hair, rope, cloth, grass, smoke, lamp flicker, door rattle, creaking tower, wind whistle by gap size.
- Cold: your breath shows, glass fogs from inside, wipe it with your sleeve.
- The island remembers: rock stays wet, puddles last, wreckage and weed wash up after storms.
- **Weather that lies.** June's forecast is always from 1962. Sometimes the wind stops all at once, because something is near. On some calm nights the fog moves against the wind. Climbers time their moves to thunder. One flash shows ten people on the beach, and the next shows none.

## B7. Your body

- **You can see yourself.** Look down and there is a chest, yellow raincoat, legs and boots that step where you step. It casts your shadow and shows in reflections, in full.
- One real full-body model with the head hidden from your own camera only. The camera sits at the eyes, 1.62 m up, and is not glued hard to the head bone, so it does not make you sick.
- Feet plant on stairs, rocks and sand using inverse kinematics, which means the legs bend to reach the real ground. No foot sliding.
- Hands really touch things: fingers on the door handle, the beam wheel, the fuel can, the body's shoulder, the pen. Both hands for heavy things. The black flashlight is in the right hand with a yellow sleeve, like the cover image.
- Two cheats allowed and required: hands draw slightly nearer so they do not poke through walls, and arms pull in when close to one.
- Coat cloth swings a little, gets wet, shines and drips. Hands get dirty, shake when cold or scared, and can be warmed at the stove.
- Small head sway, breathing, leaning, landing weight. All of it can be turned down in Options.
- Health shows on you, not on a bar: shaking hands, wet dark edges of the view, heavy breathing.
- Speeds: walk 1.7 m/s, hurry 3.0 (the default), sprint 5.0 for 8 seconds, stairs 2.4, carrying fuel 2.2, dragging a body 1.5. Starting and stopping take real time.

## B8. Characters

**Bodies**

- Start from the MakeHuman base mesh and shape targets. Make 6 to 8 different men and women with different ages, builds and faces. Remove the helper parts of the mesh that are not skin.
- Up close: about 25,000 triangles each, with 6,000, 1,500 and flat-card versions for distance.
- **Skin, built in Blender:** grey base with blue, green and faint purple under it, mottled veins, water-wrinkled fingertips, sand stuck on the wet side, salt crust, darker eye sockets, pale cloudy eyes with a wet highlight. Pore-level detail normals. Fake light passing through thin skin on ears and fingers.
- Wet hair as clumped strips stuck to the head, and weed in it.
- **No blood, wounds, bones or organs anywhere.** It is frightening because of stillness, wetness, pose and where the eyes point.
- Real proportions: about 7.5 heads tall, correct joint limits, weight resting properly on the ground. No T-poses, no interpenetration.

**Clothes, 1962:** wool jumpers, oilskins, stewardess dress, boiler suits, braces, waistcoats. Cut from the body mesh, with folds baked from a Blender cloth simulation, soaked and clinging. Joss's navy and dirty-white striped shirt must match the cover.

**Faces that move:** Silas, Pell, Crowe, Annie, the Passenger and Joss need jaw, lips, brows, eyelids and eyes. Jaw follows the loudness of the voice line, with shapes for open, wide and closed. Silas almost never blinks. The Passenger's mouth is a few millimetres off.

**Each enemy has its own way of moving.** Climbers move in quick bursts and then freeze. The Tangle heaves as one mass. The Diver is slow and heavy with delayed arms, as if still underwater. Crowe never hurries. Annie is never shown hurt.

**Animation:** there is no motion library here, so hand-key in Blender and layer procedural motion over it: breathing, balance, look-at, foot and hand placement, twitches. Blend between moves, never snap. Dead bodies use a real ragdoll with joint limits and stiffness, heavy and limp, then settle and sleep.

## B9. Voices and sound

**Voices, all made before the game runs and saved as files.** Every line in Part C must be recorded. Use only made-up voices.

| Character | Kokoro start point | Treatment |
|---|---|---|
| June | 60% bf_emma, 40% bf_isabella, speed 0.88 | 1962 radio: 350 to 3,000 Hz, light crackle |
| Elias | 60% bm_lewis, 40% bm_george, 0.9 | cassette wobble and hiss, worse on each tape |
| Pell | 80% bm_george, 20% am_onyx, 0.85 | lower pitch, dry, close |
| Silas | bm_fable, slow | breathy, long gaps, cellar echo |
| Crowe | bm_daniel, 0.75, 4 to 6 semitones down | underwater echo, faint bell |
| Annie | bf_lily, slightly higher | small, close, water drips |
| Passenger | bm_lewis, very clean | no room echo at all, which feels wrong |
| You, the keeper | 50% bm_lewis, 50% bm_fable | only ever heard when something copies your voice |
| Ship captains | am_michael, bm_daniel, bf_emma | radio filter, engine noise |
| Survivor | bm_fable, normal speed | shivering, coughs |
| New keeper, Ending 1 | bf_isabella | heard through a floor |

**Lines still to be written.** In Phase 0, write these in the same dry, plain style and add them to `voices.json`: 12 real ship names, 6 grumpy captain lines, 6 fake-ship lines that end up asking about the light, 10 June answers, 3 Survivor truths about Night 5, and June's ship list for each night.

- If huggingface.co is open, feed each Kokoro voice to Chatterbox as its reference clip for lines that need fear or tears. If it is blocked, build emotion by splitting lines, changing speed and pitch by phrase, adding gaps, breaths and shaking in code, and write "Chatterbox not used" in `LIMITS.md`.
- Check every file: no clipping, no NaN values, no cut-off words. ffmpeg's vibrato filter produced pure noise here, so make tape wobble by resampling.
- Mono Ogg or MP3, about 64 kbps for voice. Test that the browser plays it.

**Sound:** real 3D sound with HRTF, which makes it seem to come from a place around your head. Walls muffle. Each room has its own echo. Far things arrive late. Wind, rain and sea are layered and follow the weather brain. Footsteps change by surface and wetness. At least 5 versions of anything you hear often, never the same one twice running. Silence is a tool: pull sounds away before a scare. Mix around -20 LUFS, with no more than three loud jump scares in the whole game.

Make effects with physical modelling in code: filtered noise for sea and wind, struck-metal modes for bells, grains for shingle. List any that still sound fake.

## B10. Physics

Use Rapier for solid things and your own code for water and ropes.

| Thing | How it must behave |
|---|---|
| Gravity | 9.81 m/s². A fuel can dropped from the 21.6 m lamp room lands in 2.1 s |
| Masses | body 75 kg, soaked body 85, full can 22, mug 0.35, club 1.2 |
| Floating | push up equals the weight of water moved, sampled at 8 or more points, plus drag. Bodies float low, face down, arms trailing |
| Dragging | pull by wrist or collar with a soft joint. It resists, slides better on wet rock, leaves a groove in sand |
| Doors | hinge with weight, latch and wind push. Can be opened by degrees to peek |
| Rope, chain | swings, sags, goes tight. The cellar chain moves when knocked |
| Rowing boat | each oar stroke pushes, it drifts and turns in the current, rocks when you move |
| Hanging lamp | real pendulum: 1 m long swings in 2.0 s |
| Hits | force at the point of contact, body part reacts, then stagger. No sponge feel |
| Cloth | coats, sheets and curtains: simple simulation near you, baked motion far off |
| Flood | water level rises by volume, floats loose things, slows you with depth |

Player movement uses a capsule with step-up of 0.35 m and a 46 degree slope limit. No getting stuck, no falling through. Anything resting for a second goes to sleep. Nothing explodes: clamp speeds and test 50 objects dropped in a pile.

## B11. Enemies' brains

Small state machines, easy to read: notice, wait, move, act, retreat. Sight, sound and light all matter. They use a baked walking map indoors and wall paths outside. They make fair warning sounds first. They take turns, so you are never mobbed by surprise. They must never teleport in view.

## B12. Speed: 60 FPS is the floor

**Target:** 60 or more at 1080p on an ordinary laptop with built-in graphics on Low or Medium, 60 or more at 1440p on a mid gaming card on High. Phones: Low, 30 to 60.

**Hard budgets, measured in a worst-case test scene (Night 3 beach, ten bodies, with a full storm forced on by `?debug`)**

| | Low | Medium | High |
|---|---|---|---|
| Draw calls, all passes | 200 | 350 | 600 |
| Triangles, all passes | 350k | 800k | 1.8M |
| Graphics memory | 250 MB | 450 MB | 900 MB |
| Shadow maps updated a frame | 1 (flashlight, swapping with the beam every other frame; moon baked) | 2 | 3 |
| Render scale | 0.6 to 0.8 | 0.8 to 1 | 1 |
| Game code a frame, drawing excluded | 5 ms | 5 ms | 5 ms |
| Skinned characters near you | 4 | 6 | 10 |

Also, on every level: at most 6 full-screen passes, 16 to 32 fog steps per pixel at reduced size, screen pixel ratio capped at 1.5, and 30 on-screen layers of rain and mist at the very most, because see-through layers on top of each other are what usually kills built-in graphics.

**How to get there**

- Merge still things by room and material. Instance repeated things. Share materials and texture sheets.
- Only draw what can be seen: rooms and doorways indoors, and hide the whole island while in closed rooms. The tower is stacked rooms, so this is easy and huge.
- Levels of detail on everything, faded so you do not see the swap.
- Compress meshes (Meshopt) and textures (KTX2 if the encoder works, otherwise WebP), with mipmaps.
- Volumetrics, reflections and ambient shade at half size or less. One combined post-effects pass.
- Far enemies think 5 times a second and animate at 15. Near ones get everything.
- Reuse objects. **No new memory in the frame loop**, so there are no cleanup stutters.
- Put sea maths, pathfinding and decoding in Web Workers if the published page allows them.
- Compile every shader (`compileAsync`) and upload every texture behind the loading screen. First-time stutter counts as a bug.
- **Quality governor:** watches real frame times and smoothly lowers render scale first, then volumetric steps, shadow size, rain count and reflections. Raises them again slowly. It must never flicker between levels.
- First play starts after 35 MB or less. The rest loads during the title, the boat ride and the dawns. Aim for 120 MB in total.
- Leak test: play three nights in a loop, and memory must level off.

**Since no graphics card exists here,** build a one-button **Benchmark** into the title menu: it flies through the 5 heaviest scenes for 60 seconds on my machine, then shows average, lowest 1% and worst frame for each, plus my graphics card name, and sets the best quality for me. Give it a Copy Results button so I can paste the numbers back to you.

## B13. Interface, comfort, saving

- Almost nothing on screen. A small dot, and a prompt only when something can be used. Light level is a real dial in the lamp room and a small one on your wrist.
- Logbook, tapes, shop and menus are real objects in your hands where possible.
- Controls: WASD, mouse, Shift sprint, C crouch (never use Ctrl or Alt, because Ctrl+W closes the tab), E use, F flashlight, click swing, Space lock beam, 1 to 4 items, Tab logbook, Esc pause. Controller too. Phone touch controls are a bonus, Low quality only.
- Mouse capture starts on a click. If the page refuses it, hold the left button and drag to look, and swing with the right button. Test both ways. Losing it pauses the game properly.
- Subtitles on by default with speaker and key sounds. Options: text size, head sway, flashes, jump-scare volume, film grain, view width 60 to 95, brightness with a proper test picture, hold or tap.
- Save in the browser at each dawn and at the night checkpoint. The game must still work if saving is blocked. Say clearly that a save stays on this device.
- Title screen: the cover scene, live. Joss half in the water on wet sand, arm stretched up, your flashlight on him, the beam passing over. After two minutes, his arm is somewhere else.
- A short warning on first launch: horror, drowned bodies, flashing lights.

---

# PART C: THE GAME

## 1. The pitch and the loop

**DEAD TIDE [HORROR]. They only climb in the dark.**

You are the new keeper of a lighthouse on a rock in black water. The last keeper, Elias, is gone and his coffee is still warm. For five nights you keep one beam of light alive. It has to guide ships, burn off the drowned things climbing your walls, and keep something huge asleep in the deep. It can only point at one of them.

And bodies wash up. A rusty bell rings by itself on the beach. You have 90 seconds to go down with your flashlight, roll the body over, check it is really dead, and lock it in the boathouse. In the morning you count them. You put in six. Now there are seven.

- **Players:** one. First person the whole time, and you can see your own body.
- **Length:** five nights of 12 minutes, a 90 second dawn after each. The dawn clock stops while you count bodies, search the boathouse or have the shop open. A bit over an hour. It saves at every dawn, with a checkpoint at 5:00 (3 am). On Night 4 the checkpoint is at 2:45 instead.
- **You win by:** lasting to 8 am with the light still on.
- **The feeling:** you are always needed in two places, and you can always see the place you are not in.
- **The turn:** the dead are not attacking. They are trying to get out of the water, and you keep knocking them back in.

**The clock used everywhere below:** a night is 10 game hours, 10 pm to 8 am, and lasts 12 real minutes. **Times in the night tables are game hours and minutes since 10 pm**, so 4:15 means 2:15 am. One game hour is 72 real seconds. Anything written in seconds is real seconds. All prices and balance numbers are starting guesses: test them with bots and change them if a night is unfair, then list what you changed.

### A new player's first 5 minutes

| Time | What happens |
|---|---|
| 0:00 | Black screen. Oars. Pell counts under his breath: "One... two." You are alone in the boat. |
| 0:15 | You look up. The tower is dark. Pell ties up at the end of the dock and will not stand. "I don't get off. Light's out. That wants fixing first." |
| 0:45 | You put on a yellow raincoat from a hook at the dock head and pick up the black flashlight. Both are yours for good. |
| 1:15 | The kitchen. A chair pushed back. A mug of coffee, steaming. An open logbook: "They only climb in the dark." |
| 1:45 | Up the stairs. 26 seconds of climbing, past every room you will soon know too well. |
| 2:15 | Lamp room. Throw the big switch. The lamp thuds on, and for one second the beam crosses the sea and shows heads in the water. Dozens, all facing you. Then it has moved on and there is only water. |
| 2:45 | June on the radio, calm and kind, teaches you the beam with one real ship. |
| 3:45 | The first Climber starts up the wall. Hold the beam on him for 3 seconds. He lets go without a sound. |
| 4:30 | The beach bell rings. Nobody is near it. June: "Keeper? I didn't ring anything." |

This opening runs before the Night 1 clock, and only the first time. Its ship is practice and pays nothing. Its bell leads to no body, only a pressed shape in the sand. Then it cuts to Night 1, 0:00. After that a run starts at the kitchen door.

### The minute-by-minute loop

There is no single loop to grind. Four jobs overlap, and each one makes the others worse.

1. **Look** (5 to 15 seconds). Sweep the beam. Count what is in the water.
2. **Choose.** Ship, wall, deep or beach. Whatever you leave gets worse.
3. **Go.** Every job worth doing is away from the lamp. The stairs take 26 seconds and the light is not with you.
4. **Come back to something changed.** A wet footprint. A chair moved. A window open.
5. **Quiet.** After every rush the game forces at least 20 seconds with no threat. That is when you hear the cellar.

What stops it repeating: each night changes the rule you relied on. Night 2 takes your sight, Night 3 takes the bottom of the tower, Night 4 takes the light itself, Night 5 takes back the bodies.

## 2. Where it is, and what is under it

**Black Rock** is a made-up island 46 miles off the north-west corner of Scotland, at about 58°48′N, 7°20′W. Nothing is there on a real map, just cold deep Atlantic.

- **When:** 5 to 9 November 2022. Night 5 is sixty years to the night since the Marigold sank.
- **Weather:** 6°C air, 10°C water. Sunset about 4:20 pm, sunrise close to 8 am. Dawn colours start at about game hour 9.
- **The sea:** nearly black, with a slow swell that never fully stops. On still nights it moves as if it is breathing. It is.

### Timeline

| Year | What happened |
|---|---|
| 1811 | A navy chart marks the rock. A pencil note: "Moved since last survey?" |
| 1874 | The tower is lit. Ships stop vanishing. The builders find the rock is warm when they dig the cellar. |
| 1931 | Gannet Light, the next light along, is knocked down. Its beam is still seen most nights. |
| 1962, 9 Nov | The tank at Black Rock is three-quarters empty. Keeper Silas Ward, on his third night awake, sleeps for eleven minutes. The light dies. The **Marigold** is pulled down with all 41 aboard. |
| 1963 | Salvage diver Len Ruddock goes down for the ship's safe. His air line comes up cut clean. His suit does not. |
| 1964 | The Lights Board finds Silas in the cellar, awake. They chain it from the outside and write "vacant" on the form. |
| 1964 to 2021 | Eighteen keepers. None lasts a full year. Every one writes that the cellar knocks. |
| 2022, Aug | Elias Thorne takes the job because nobody asks him questions. |
| 2022, 4 Nov | Elias vanishes. You arrive the next day. |

### The truth about the Sleeper

Black Rock is not a rock. It is the middle of an enormous animal's back. The hump you see to the north is its head. The second light across the water is part of it too: a glowing lure on a stalk, like a deep-sea anglerfish has, copying a lighthouse.

It hunts in the dark, and bright light makes it close its eyes and sleep. It took the Marigold's people and has been chewing on them ever since, never finishing. The lighthouse stands in the one spot it cannot reach: **the middle of its own back.** So the dead climb. They are not hunting you. Drowning people grab whoever is closest and climb them. That is all they have ever done.

**Who knew:** Silas (all of it), Ned Farrow, a passenger and retired keeper (most of it), Professor Stroud, a passenger who came to study "the warm rock", the Lights Board (enough to chain a door), Pell (that the dead move, and why the tank was empty) and Elias (worked it out by tape 6).

**Pell's guilt:** in 1962 he was 17 and stealing lamp oil to sell. Silas slept, but Pell is the reason the lamp died in eleven minutes. His big brother Hugh was working in the Marigold's engine room. He pays you for bodies because he is looking for Hugh.

## 3. The map

The island is about 102 m east to west and 90 m north to south. Sea level is height 0. The top of the rock, where the tower stands, is 7.2 m up. Use it as one real place with real slopes, cliffs on the north and west, and sand only on the east.

**Positions in metres.** Tower centre is (0, 0). First number is east, second is south.

| Place | East, south |
|---|---|
| Front door | 0, 7 |
| Dock head | -6, 31 |
| Pell's boat | -6, 49 |
| Beach middle | 39, 12 |
| Boathouse | 35, -9 |
| Generator shed | -24, -3 |
| Fog horn house | 25, 31 |
| Radio mast | -13, 15 |
| Graves | -22, -25 |
| Breathing Hole | -7, -18 |
| Ward's cottage | 18, -21 |
| Tide pools | 12, -39 |
| The Throat | -13, -40 |
| Derrick | 7, 22 |
| Marigold wreck | 99, 99 |

### How far everything is

From the tower's front door, at the normal hurry speed of 3 m/s. Add **26 seconds** if you start in the lamp room.

| Place | Path | Time |
|---|---|---|
| Radio mast | 18 m | 6 s |
| Supply derrick | 20 m | 6 s |
| Dock head | 29 m | 10 s |
| Generator shed | 30 m | 10 s |
| Breathing Hole | 30 m | 10 s |
| Ward's cottage | 38 m | 13 s |
| Fog horn house | 40 m | 14 s |
| Boathouse | 45 m | 15 s |
| Beach | 45 m | 15 s |
| Graves | 46 m | 15 s |
| Pell's boat, end of dock | 49 m | 16 s |
| Tide pools (low tide) | 55 m | 18 s |
| The Throat (low tide) | 57 m | 19 s |
| Marigold wreck | 118 m by rowing boat from the dock | 54 s each way |

Beach to boathouse is 21 m: 7 seconds empty-handed, 14 dragging a body. **So lamp room to beach and back is about 80 seconds of nobody at the lamp.** That one number is the game.

Paths are crushed white shell, 2.4 m wide, so you can follow them in the dark and hear anyone else walking on them. Off the path is wet black rock that slows you by 20%.

**Low tide windows** (game hours): Night 1, 7:30 to 9:00. Night 2, 6:00 to 7:30. Night 3, none. Night 4, 3:00 to 7:00. Night 5, 0:00 to 2:00. A pipe whistles on the dock 20 seconds before the water returns.

### The tower's shape

- Outside 9 m across at the base and 6.8 m at the top, walls 0.8 m thick. It tapers in a smooth curve. Old white paint over stone, two faded rust-red bands, long drips under every window.
- Seven rooms stacked 3.6 m apart with 3.3 m of clear height, a cellar below, and the lamp room floor at 21.6 m. From the sea to the lamp is 29 m, close to 100 feet.
- Stone stairs 1.1 m wide curve up the wall, half a turn per floor, about 62 m of climbing in total. Each landing has a doorway 1.1 m wide and 2.8 m high, so each room can be closed off and hidden from drawing.
- Captain Crowe is 2.7 m tall. He fits, bent forward, and fills the stairs completely. You cannot get past him.
- **The weight shaft** is a hole 1 m across down the middle of every floor, with an iron rail. It once held the clockwork weight that turned the lens. You hear downstairs through it, haul fuel up it on a winch, and, once repaired, **send the beam down inside the tower**. That is how you fight Crowe indoors.
- Each room has two windows, 0.9 by 1.3 m, set deep in the wall.

### Inside the tower

**Cellar (4.5 m below the kitchen; 7.4 m across, 3.6 m high).** A trapdoor in the kitchen floor, chained from the outside with a padlock as big as a fist. Below: black brick, a dirt floor that is warm, and an open well 1.5 m across. Silas's chair faces the well. No light except what you bring. Sound: slow dripping, and something that is almost breathing. Text hint: "It smells like a coin held in your mouth." **Do:** listen at the trapdoor, and later talk to Silas. **Find:** 21,900 tally marks, one per day, and a bowl of seawater he uses as eye drops. **Goes wrong:** if you knock back on Night 1 or 2, the knocks come at random times after that, not at the set three. **Secret:** the well drops to the Throat cave. **Nights:** 1 to 3 chained, with three knocks. 4, the door is open when you row back. 5, Silas is at the kitchen table.

**Kitchen and front door (floor at 0; 7.4 m across).** Cream paint going green, black iron stove with orange light in its door, oilcloth table, four chairs, and Elias's mug still steaming. Front door is black oak with iron bands, 1.3 m wide and 2.9 m high, 400 health, and has a slot at eye height. **Do:** eat soup once a night (+25 health), bar the door, check visitors through the slot. **Find:** tape 1, the door rules. **Goes wrong:** Climbers who get in do not go for you. They go to the stove and hold out their hands. Then they see you. **Secret:** the mug never goes cold, until Night 5. **Nights:** 1 calm. 2, the Passenger knocks. 3, flooded to the ceiling. 4, lit only by the stove. 5, Crowe comes through here.

**Workshop (floor at 3.6 m; 7.0 m across).** Brown and oily. Workbench, vice, weapon rack, a wall of outlined tools where one outline is a shape you do not recognise. One bare bulb that sways when things climb outside. Sound: metal ticking as it cools. **Do:** mend bulbs, board windows, fix the weight-shaft mirrors (three parts: one is in the vice, one in the wreck, one in the Throat). **Find:** tape 2 inside a paint tin, wire, nails. **Goes wrong:** windows here are the lowest that Climbers can break. **Secret:** the peg for the axe has fingernail marks behind it. **Nights:** 1 safe. 2, tools rearranged by size. 3, ankle-deep water and floating jars. 4, mirror part two arrives from the wreck. 5, wall of Climbers at both windows.

**Radio room (floor at 7.2 m; 6.7 m across).** Green metal radio the size of a wardrobe, amber dials (#E0A03A), headphones, a wall map with pins. Walls padded with old blankets. It is the quietest room, so small noises feel close. **Do:** hear the ship list at the start of each night, ask June about one ship a night, tune to hidden stations. **Find:** tape 3, the Marigold's passenger list. **Goes wrong:** leave the radio on and something answers in your voice, using lines you picked earlier. **Secret:** the radio is not plugged in. The plug is taped to the back with "don't" on it. **Nights:** 1 friendly. 2, June hears ships you cannot see. 3, the truth. 4, dead silent, then one sentence. 5, she reads the names.

**Bunk room (floor at 10.8 m; 6.3 m across).** Four iron beds, grey blankets, and a fifth bed with no mattress bolted to the floor with straps. Light: one blue night lamp. Sound: bed springs. **Do:** take the coat off or put it on, sleep at dawn. **Find:** tape 4 under a pillow. **Goes wrong:** one bed is warm when you touch it. **Secret:** scratched under bed five: "ONE OF US HAS TO BE AWAKE." **Nights:** 1, four made beds. 2, one slept in. 3, all wet. 4, blankets tied into a rope out of the window. 5, five people-shaped dents.

**Watch room (floor at 14.4 m; 5.9 m across).** The keeper's desk, a wall clock, the Book of the Forty-One on a stand, and nineteen framed keepers' photos. Each photo has dark rings under the eyes, worse along the row. Elias is the last. The twentieth frame is empty. **Do:** write names, read old logs. **Find:** tape 5 and all log pages. **Goes wrong:** the clock skips back a minute if you stare at it. It never changes the real timer. **Secret:** each night the empty frame holds a slightly clearer picture of you, in the yellow coat. **Nights:** the photos turn to face the sea, one more each night. On 5 they all face you.

**Service room (floor at 18 m; 5.6 m across).** Right under the lamp. Spare bulbs in straw, rags, an empty emergency can (Pell took the fuel), fuse box, the winch, and a 10-litre hand-feed tank that runs the lamp for one game hour during a generator fault. Red-painted walls and a deafening hum. **Do:** take bulbs, reset fuses, winch up fuel. **Find:** tape 6 behind the fuse box. **Goes wrong:** this is where the Passenger comes. He stands at the fuse box with his back to you, being very careful with each switch. **Secret:** one fuse is labelled "HIM" and controls nothing. **Nights:** 1 and 2 stock up. 3, fuses blow. 4, the fuse box ticks as it cools. 5, last room before the lamp, and the best place to slow Crowe.

**Lamp room (floor at 21.6 m; 5.2 m across, 4.5 m high).** Eight glass panes, 3 m tall. A glass lens 1.8 m across like a giant insect eye, on a brass wheel. Warm white light (#FFF1C9) and bitter cold everywhere it does not touch. Sound: the lamp's hum drops in pitch as power falls, so you can hear trouble. **Do:** aim, lock the beam, change bulbs, wipe glass, read the ship list. **Goes wrong:** you cannot see out while the light is bright and close, only your reflection, and how many reflections there are. **Secret:** the brass is worn by hands in a grip nobody uses, as if held from the outside. **Nights:** 1, the handprint at sunrise. 2, white fog. 3, rain and lightning. 4, dark. 5, the final fight.

**The balcony (level with the lamp room, a ring 1.1 m wide).** Iron grating you can see straight down through. Rail 1.1 m high. Storm wind really pushes you. **Do:** clean outside glass, use binoculars, fire flares. **Find:** Wick, always facing the north. **Goes wrong:** fingers through the grating. **Secret:** look straight down at 3 am on any night. Someone in a yellow coat is at the door, looking up.

### Outside

**The dock (4.8 by 18 m, on tarred black posts).** Grey planks, one lamp on a pole, and Pell's boat at the far end. Water slaps underneath. Text: "Diesel and old rope." **Do:** shop at dawn, take the rowing boat (Night 4, or any night with boat parts), meet fake ships' passengers. **Find:** your raincoat hook. There are two hooks. The other coat is small. **Goes wrong:** hands come up between planks if the beam is off the dock for two minutes. **Secret:** lie flat and look through the gap in plank nine. An eye looks back once per run. **Nights:** 1 Annie sits at the end at 2 am. 2 lost in fog. 3 smashed in half. 4 you row from here. 5 forty-one pairs of wet shoes in a neat row.

**Generator shed (6 by 4.8 m, height 6.6 m).** Rusty red corrugated iron, harsh white work light, a green engine that shakes the floor. So loud you cannot hear anything coming. That is the point. **Do:** pour fuel (6 s), pull the starter (three tugs, 4 s), fix faults. **Find:** three free 25-litre cans a night, tape 7's empty case. **Goes wrong:** the door swings shut. When the engine cuts out you hear that the breathing was not the engine. **Secret:** Pell's 1962 initials, H.P. and M.P., cut in the old oil tank with a tap at the bottom that does not belong. **Nights:** 1 easy. 2, wet prints going in, none out. 3, lightning fault. 4, one can. 5, someone has filled it for you.

**The beach (33 by 12 m, curved, brown-grey sand #6B6152).** The only soft place on the island. Seaweed like hair, black shells, foam that glows faintly. A rusty bell on a leaning post rings by itself. Almost no light, just your flashlight circle and the beam if someone spares it. Sound: each wave drags back with a hiss of pebbles. **Do:** check bodies. **Find:** washed-up tins, wire, coins. **Goes wrong:** normal waves reach 3.6 m up the sand, and anything in the water can reach 1.8 m past that. **Secret:** small bare footprints walk into the sea and never out. **Nights:** 1, **Joss**, the sailor on the cover. 2, bodies heard before seen. 3, ten at once. 4, a check by flashlight only. 5, no bodies. Just forty-one dents in the sand.

**The boathouse, used as the morgue (10 by 7.2 m, height 1.8 m).** Tarred boards, a slipway into the water, chain hoist, and 24 places: 12 wooden slabs in two levels, 12 on the floor. White sheets, so you see only shapes and feet. A single cold tube light (#BFD8D2) that takes a second to wake up. Text: "Salt, and under the salt, something sweet." **Do:** lay, tag and lock. Count at dawn. **Find:** old tags on nails. **Goes wrong:** Late Ones sit up. From outside you hear sheets sliding. **Secret:** slab 24 already has a sheet. It is empty until you have died once. **Nights:** 1, three. 2, one sheet is breathing and it is only the draught. 3, water floats them together in a corner. 4, all turned to face the door. 5, every one of them stands up.

**Fog horn house (5.4 by 5.4 m, height 4.2 m).** Round white hut with a red trumpet 3.6 m long aimed at the sea. Air tank, big iron lever. **Do:** pump 5 s, pull. It gives an echo off anything solid. Ships echo. Fakes do not. **Goes wrong:** everything hears you. Climbers turn to the sound for 15 seconds, which you can use. **Secret:** three long pulls at low tide, and something three times deeper answers. **Nights:** 1 locked. 2, vital. 3, flooded mouth, gargles. 4, clears the beach before you row. 5, stuck on, crying by itself.

**Radio mast (21 m tall, height 7.8 m).** Red and white lattice, one red blinking light. **Do:** climb 6 m up to reset the wire after storms (8 s). **Goes wrong:** you are the easiest thing on the island to see. **Secret:** a child's drawing tied on at the top: a ship, a tower, a big smile under both. **Nights:** blinks 1 and 2, snaps on 3, leans on 4, on 5 it blinks in time with the second light.

**The graves (Keepers' Plot; 9 by 7.2 m, height 7.8 m).** Nine slate stones inside a knee-high wall. Grass so dark it looks wet. **Do:** read the stones, leave a found thing on one. **Find:** the padlock key is under Ned Farrow's empty grave, spare way into the cellar on Night 4. **Goes wrong:** a hole is dug a bit deeper each night. **Secret:** after you have died once, its stone reads "KEEPER" and tomorrow's date. **Nights:** 1, eight graves and a shallow dent. 5, a finished grave with a ladder in it, leading up.

**Ward's cottage (7.8 by 6 m ruin, height 6 m).** No roof. A dresser, one unbroken plate, wallpaper with blue birds. Silas's wife Nell lived here. **Do:** shelter, since Climbers ignore you while you sit by the cold fireplace without a light. **Find:** Nell's letters. **Goes wrong:** shelter works for 20 seconds, then you hear someone sit down beside you. **Secret:** place the blue-bird cup back on its hook and the cottage window is lit for the rest of the night. **Nights:** the table gets laid, one more place each night.

**The Breathing Hole (crack 1.8 m wide, height 7.5 m).** A crack in the rock that blows warm mist **every 11 seconds**. **Do:** drop things in, or listen. **Find:** Diver's air line, cut clean. **Goes wrong:** the gap between breaths is your alarm. 11 seconds is asleep. 7 is stirring. If it stops, get the beam on the deep. **Secret:** drop in a pocket watch and it is handed back on a later run, wound. **Nights:** 11, 11, 7, 20 (deep asleep), 4.

**Tide pools (21 by 9 m shelf, low tide only).** Knee-deep green pools, pink weed, crabs all facing the same way. The water is skin-warm. **Do:** salvage ($10 to $25 a find), catch fish for Wick. **Goes wrong:** one pool is much deeper than the others, and has a face at the bottom who is just waiting. Hermits hide here under coats. **Secret:** the pool shapes, seen from the balcony, are a row of old tooth scars. **Nights:** open 1, 2, 4 and 5, for the low tide windows above.

**The Throat (sea cave, 36 m long, 3.6 m wide, low tide only).** Entrance on the north cliff. Ribbed pink-grey walls that are not stone. Your flashlight makes them flinch. It ends under the cellar well. **Do:** collect Elias's boots and mirror part three (Night 2), or crawl right through to the cellar (Night 4). **Goes wrong:** the tide shuts it. If the whistle goes you have 20 seconds and it takes 8 to run out. **Secret:** scratch marks climb the well wall, thousands, all pointing up, and near the top they stop, because someone filed them smooth. **Nights:** 1, entrance only. 2, half way. 4, all the way. 5, closed like a mouth.

**Supply derrick (7.5 m tall crane, height 6.6 m).** Lowers a basket from the yard to the dock in 5 seconds. **Do:** send cans or bodies, ride down. **Goes wrong:** the basket comes up with something wet in it. **Secret:** winch it up empty at 5 am for a free can with a 1962 label.

### Across the water

**The Marigold (wreck on the Teeth reef, 116 m from the dock).** A rusted black bow 27 m long, tilted 15 degrees, 9 m above water at dead low tide. Inside: a tilted corridor, mess room with plates still set, radio cabin with June's chair, hold with two fuel drums. Everything furred with white weed. Sound: knocking inside the hull in the rhythm of a card game. **Do:** take fuel, up to six tags, the ship's bell clapper, mirror part two. **Goes wrong:** the Diver patrols the hold. **Secret:** the last cabin is dry, lit and has a child's bed made up. **Nights:** 1 and 2, only a tooth shape in the sea. 3, lightning shows people on deck. 4, you board. 5, it is gone from the reef, because it is coming here.

**The second light (Gannet Light, due north).** A pretty white flash every 11 seconds. It was demolished in 1931. **Do:** flash your beam at it three times. It copies you. **Goes wrong:** a ship guided by it is lost. Every copied signal adds 10 to the Sleeper's stir. **Nights:** each night brighter and closer. On 5 it bends down.

**The island to the north.** A low dark hump with what look like trees. 2,000 m away on Night 1, 1,600 on Night 2, 900 on Night 3, 700 on Night 4, 400 on Night 5. Nobody mentions it. June only says: "There's no island on your north side, dear."

## 4. The story, night by night

Times are game hours and minutes since 10 pm (one game hour is 72 real seconds). All player replies are picked from two or three set lines, never typed.

### Night 1: First Watch

*Almost peaceful. Every body tonight really is dead.*

| Time | Beat |
|---|---|
| 0:00 | June: "Good evening, Black Rock. A quiet list tonight. Keep them off the Teeth and I'll keep you company." |
| 1:00 | First ship. Real. Teaches the three checks. |
| 2:00 | First bell. **Maud Ellery**, stewardess, hands folded, peaceful. |
| 3:10 | Three knocks from the cellar. Slow. Polite. |
| 4:00 | Annie on the end of the dock, back to you. "Have you seen my dad? He's very tall." Water runs from her sleeves and never stops. |
| 4:45 | Second bell. An ordinary sailor. |
| 5:30 | First real push: two Climbers. |
| 7:15 | Third bell. **Joss Tarrant.** The cover image, exactly: striped shirt, half in the water, one arm stretched up the sand. His eyes point past you. Follow them and they are on the lamp. His fist is shut on a yellow coat button. |
| 7:50 | As you walk away with the job done, one finger curls. If you turn back, he is still. |
| 10:00 | Sunrise. The glass turns gold, and there is a handprint on it. On the outside. 100 feet up. Small. |

### Night 2: Fog

*You can hear ships. You cannot see them.*

| Time | Beat |
|---|---|
| 0:00 | Fog cuts your view to about 18 m. June: "I count more than are on my list. You'll have to trust your ears." |
| 1:15 | Fog horn lesson: a real ship echoes. |
| 1:40 | First bell. An ordinary body, if anything is. |
| 2:30 | First **fake ship**. No echo. Then a pleasant voice on the radio: "Black Rock, is your light off yet?" |
| 3:10 | If you lit it home, the **Passenger** knocks. If you refused, he comes anyway at 5:30, and wetter. "Dreadful evening. Might I come up and see the lamp?" |
| 3:30 | Three knocks from the cellar. The Passenger, if he is at the door, says: "You should let him out. No. You shouldn't." |
| 5:00 | Second bell. The first **Grabber**. |
| 6:00 | Low tide. Elias's boots in the Throat, laces tied, socks folded inside. |
| 8:20 | Third bell. Silence from the fog, then hundreds of voices breathe in together. |
| 10:00 | Fog lifts. Wet footprints go all the way round the tower, at every height. |

### Night 3: Storm

| Time | Beat |
|---|---|
| 0:30 | Rain, lightning. In one flash the island is much nearer. |
| 1:00 | Water surges up the cellar well. The kitchen fills over three game hours until the workshop above is ankle-deep. Opening the front door drains it to knee height in 20 seconds, and lets in whatever is waiting. |
| 2:00 | First bell, one body. |
| 3:00 | Three knocks, from **under water**. |
| 4:00 | The storm's eye. Dead calm. Stars. The bell rings without stopping. **Ten bodies** lie on the sand in a straight line. You have until 7:00, which is 216 seconds. Alone you can save about five or six. You must choose. |
| 7:00 | The wind returns, and whoever is left is gone. |
| 7:15 | **The Tangle** comes up the stairs, using the walls. |
| 9:00 | June, different. "Black Rock, this is *Marigold*. We can't see your light. Keeper, please. There are forty-one of us." |
| 9:20 | You may answer: "It's 2022, June." Long quiet. "...Oh. Then who have I been talking to all these years?" She stays on the line. Her name goes in the Book. |
| 10:00 | The sea is flat. Pell will not look at you. "She used to read me the football." |

### Night 4: No Fuel

Pell brings one can. "That's all there is. There's more out there, if you've the stomach." He points at the wreck.

| Time | Beat |
|---|---|
| 0:30 | You have 45 litres, and the lamp burns 10 a game hour. Anyone can do that sum. |
| 1:00 | First bell. |
| 2:45 | June: "At dead low water it lies heavy. Four minutes, Elias said. Not five. Turn it off." |
| 3:00 | **You pull the big switch in the lamp room yourself.** No light, and no fuel burned. The engine idles, so throwing the switch back is enough later. Full dark. The hum stops, and you hear how much it was covering. |
| 3:10 | You run for the boat and row, alone. Behind you the tower stands dark and empty. |
| 4:15 | Aboard the Marigold. Plates set. Two 25-litre drums. Six bodies in their bunks, and the Diver walking the hold below. |
| 5:00 | Far off behind you, the beach bell rings. You cannot go. That body will be somewhere on the island when you land. |
| 6:10 | You land. The cellar door is open. The chain is undone link by link, laid out neatly. |
| 6:45 | Light back on, with 15 seconds to spare. Silas is in the stairwell, covering his face. "No, no. Leave it on. I've only forgotten how to look at it." |
| 6:50 | About 15 litres left, which is 108 real seconds. Haul a drum from the boat to the shed and pour it. |
| 7:45 | Third bell, and a real ship at the same time. |
| 8:45 | Fourth bell. Tape 7 is in the dead person's hand, dry. |
| 9:30 | Silas: "Ring her bell and call the roll. They only ever wanted calling in." |

### Night 5: The Marigold

| Time | Beat |
|---|---|
| 0:00 | No bell. The mug is cold. Silas sits at the table. June: "No ships tonight, dear. Just ours." |
| 0:45 | In the boathouse every sheet sits up. Named people walk out past you, quietly, to stand on the beach facing the sea. Unnamed ones do not know where to go. They climb. |
| 2:00 | The ship comes in with every light on. Forty-one shapes at the rail. Those you laid to rest have their hats off. |
| 2:30 to 5:00 | Waves. |
| 3:40 | A wave takes your legs and something takes your ankle. Then a hand closes on your wrist. Joss, in his striped shirt, hauling you **up** the sand. Happens the first time you are outside near the water after 3:00, or the first time you are dragged. Only if you laid him to rest. |
| 5:00 | Knocking at the front door. Three times. Slow. Polite. **Captain Crowe:** "Keeper. I can see your light. Why can I never reach it?" **Open the door, or hold it.** |
| 6:00 | If you held it, he breaks it. A ship's bell with every step. 30 real seconds a floor. |
| 8:30 | He reaches the lamp room. |
| 9:00 | To the north, the island opens its eye. |
| 10:00 | Dawn, one way or another. |

### Elias's tapes

Small grey cassettes, found in order, one place each. Play them on the radio or carry on walking while they run.

1. **Kitchen drawer, Night 1.** "Day one. Elias Thorne, keeper. Tower's sound. View's good. Somebody left a cat. I'm told the cellar's vacant, so I don't know why it's chained from the outside."
2. **Workshop paint tin, Night 1.** "Day nineteen. It knocks at ten past one. Three times. I've started saying good night to it. Last night it waited till I did."
3. **Radio room, Night 2.** "June's forecast said gale nine. Flat calm here. I looked it up. Gale nine was right. For the ninth of November, 1962."
4. **Bunk room pillow, Night 2.** "I didn't burn one tonight. I was tired. I just watched him come up. He got to the glass, and he put his hand on it, and he looked at the lamp. Not at me. He was *crying*. You wouldn't think you could tell."
5. **Watch room, Night 3.** "Forty-one. I've been knocking the same forty-one people into the sea since August."
6. **Service room, Night 3.** "The rock's warm. The well breathes. It isn't under us, it's what we're standing on. And it can't reach. That's why they come here. It's the only place it can't scratch."
7. **Beach body, Night 4.** "They only climb in the dark. I thought that was when they were strong. It's when they're *frightened*. I've put the kettle on. There's a diving suit in the boathouse. Someone should go down and say sorry." Then a brass helmet being screwed shut. Then eleven seconds of breathing.

### Pages from the log

- **Silas Ward, 9 Nov 1962:** "Third night. Tank reads one quarter. I filled it Tuesday. I did fill it."
- **Silas, later, shaky:** "Eleven minutes. I only closed them for eleven minutes."
- **Keeper R. Dunmore, 1971:** "Counted six in the boathouse. Counted again. I shan't count a third time."
- **Keeper A. Voll, 1988:** "The lad in the stripes came back. Same arm out. I put a blanket on him. Morning, it was folded."
- **Lights Board memo, 1964:** "The occupant does not sleep and does not appear to age at the proper rate. Recommend the door be secured and the post re-advertised."
- **Elias, last page:** "They only climb in the dark."
- **Nell Ward's letter, cottage:** "He says if one of them is awake, it sleeps. He has decided it will be him. I could not make him come to bed."
- **Joss's note, in his boot:** "Cook owes me four shillings. Tell the little one I can swim, I just said I couldn't so she would stay by me."

### June's other lines

- Night 1: "Wind south-west, nine, rising. Oh, it's a wicked one." (It is flat calm.)
- Night 2: "I do like a voice at night. Everyone here has gone so quiet."
- Night 3, before the truth: "My feet are wet again. Isn't that silly."
- Night 4: "I can hear you rowing. You're right above me."
- Night 5: she reads each name you wrote. If you wrote none: "I don't have a list, dear. Nobody gave me one."

### How clues lead to each ending

| Ending | What points to it |
|---|---|
| 1. Keep it lit | The bunk room scratch, Nell's letter, the empty photo frame, Silas's tally. |
| 2. Let them in | Dead at the stove, tape 4, tape 5, Joss's fist, Annie's "he's very tall", Silas's "call the roll". |
| 3. Lights out | The second light copying you, the fake ships' question, the Passenger's kind voice: "Aren't you tired?" |

## 5. Every character

**Mr. Pell (Morris), 77.** Grey oilskins, face like a dried apple, two fingers missing on the left hand. *Voice:* low, flat, no wasted words. *Lines:* "Coin first." "Don't tell me its face." Each morning he points at you and counts: "One." On the fourth morning: "One. Two." He will not say it again. *Routine:* arrives at each dawn for 90 seconds, leaves the moment the sun is fully up. *Secret:* he stole the oil. If you log his brother Hugh, he takes off his cap, everything is half price that dawn, and next morning he puts one foot on the dock.

**June Hallam, 29, Marigold's radio operator.** Heard, never seen until Ending 2: neat cardigan, hair moving as if underwater. *Voice:* warm, slightly amused, always near the microphone. *Secret:* she kept sending for help until the water reached the desk. She thinks it is still that night.

**Elias Thorne, 44.** Photo only: kind eyes, unshaven. *Voice:* dry and friendly on tape 1, whispering by 6, calm again on 7. *Secret:* he walks the sea bed in the Diver's suit and comes back each night to keep the coffee hot. In one in four Diver meetings, the face in the helmet is his.

**Annie Crowe, 8.** Yellow raincoat, hood up, bare feet, water always running from her sleeves. Never injured, never used for gore. *Lines:* "Dad said find the yellow coat." "You're not him. You're the coat, though." *Routine:* dock on Night 1, stairs below you on 2, kitchen window on 3, aboard the wreck on 4, front step on 5. *Secret:* the small handprint is hers.

**Why yellow matters.** Crowe told his daughter: "If there's trouble, look for the yellow coat. The keeper wears it so people in the water can see someone is coming." That night nobody came. So to the dead, yellow means rescue. **They reach for you because of the coat.** Wear it and they notice you from 18 m. Take it off and it drops to 10 m, but you get cold (lose 1 health every 4 seconds outside) and Annie will not speak to you.

**Joss Tarrant, 23, deckhand: the sailor on the cover.** Navy and dirty-white striped shirt, grey stained skin, dark eye sockets, cloudy eyes, mouth open, one long arm up the sand. He swam ashore in the dark with Annie on his back and was the only person to reach the beach. He put her down, pointed at the tower, and died with his arm still out, because nobody opened the door. Annie went back in to find her dad. The button in his fist is off her coat. *His moments:* found on Night 1. The one free rescue that hauls you out each night leaves a rope round your wrist, tied in a deckhand's knot. On Night 5 you finally see who it was. Give Annie the button and she says: "He said hold on. So I held on."

**Silas Ward, 31 in 1962.** Long, thin, paper-white, hair to his waist, eyes dry and cracked like old china. He pushes his eyelids with a finger when he remembers. *Lines:* "Is it still on? Don't tell me. I can hear it." "You sleep. I'll do it. I'm very good at it." *Routine:* three knocks a night, to tell the keeper he is still awake. It is a kindness. *Secret:* the Sleeper sleeps while a keeper stays awake on its back. The lamp does most of it. He does the rest. **He is alive and is not one of the 41.**

**Captain Edmund Crowe, 46.** 2.7 m tall now. Anchor chain grown into his right arm, beard of live eels, a ship's bell sounding at each step. *Lines:* "Keeper." "I had forty souls aboard. One was my daughter." *Secret:* he is not hunting. He is bringing his passengers to the door.

**Wick, the cat.** Black, one torn ear, pale green eyes. Stares at the exact spot of the next threat, 10 seconds early, even through walls. *Secret:* he is in the 1962 photo. So is the torn ear. He cannot be hurt.

## 6. The forty-one

"Special" people do not wash up. You meet them in the story. The other 33 can arrive on the beach or be found in the wreck.

**Crew (26)**

1. **Edmund Crowe**, captain. Special. Never learned to swim.
2. **Harold Finch**, first mate. Watch stopped at 2:11.
3. **Owen Pugh**, second mate. Pockets full of sugar lumps.
4. **June Hallam**, radio operator. Special. Pencil still behind her ear.
5. **Magnus Reid**, chief engineer. Burned hands. He stayed at the valves.
6. **Colin Baptiste**, second engineer. Wedding ring on a string round his neck.
7. **Wat Skerry**, bosun. Whistle in his teeth.
8. **Amos Lyle**, carpenter. Splinters under every nail, from the inside of a door.
9. **Teddy Marsh**, cook. Still holding a ladle.
10. **Peter Voss**, galley hand, 18. Apron strings tied by someone else.
11. **Leonard Quill**, steward. White gloves, spotless.
12. **Maud Ellery**, stewardess. Six life jackets looped over one arm, none on her.
13. **Joss Tarrant**, deckhand. **The sailor on the cover.** Yellow button in his fist.
14. **Billy Orme**, deckhand. Tangle. Laughing in every photo.
15. **Frank Deeley**, deckhand. Tangle. Net-maker.
16. **Ivo Kessel**, deckhand. Tangle. Could not read, hid it well.
17. **Sid Garrow**, deckhand. Tangle. Swallow tattoo on each hand.
18. **Noel Achter**, deckhand. Tangle. First night at sea.
19. **Arthur Penhale**, helmsman. Fingers set in the shape of the wheel.
20. **Davy Croft**, lookout. Saw it. Eyes will not close.
21. **Bernard Moyle**, stoker. Coal in the lines of his face.
22. **Patrick Tully**, stoker. Half a letter in his boot.
23. **Gus Lind**, stoker. Three playing cards, all queens.
24. **Raymond Sato**, oiler. Spectacles unbroken.
25. **Hugh Pell**, greaser. The boatman's brother. Same missing fingers, other hand.
26. **Clement Rudd**, night watchman. Every key on his ring is bent.

**Passengers (15)**

27. **Annie Crowe**, 8. Special. Looking for her dad.
28. **Dr. Evelyn Sarn**, physician. Small mirror in her bag, like yours.
29. **Bridget Lowe**, nurse. Her own pulse written on her wrist, stopping mid-number.
30. **Rev. Thomas Ainslie**, minister. Book swollen shut.
31. **Constance Vane**, widow. Fur coat that weighs more than she does.
32. **Dorothy Vane**, her sister. Holding a matching glove.
33. **Cyril Botham**, glass-eye salesman. His case is open. Some are missing.
34. **Anton Weiss**, violinist. Fingertips worn smooth by something rougher than strings.
35. **Lewis Holt**, twin. Tag says Martin.
36. **Martin Holt**, twin. Tag says Lewis.
37. **Prof. Alaric Stroud**, geologist. Jar of warm gravel.
38. **Gilbert Nash**, Lights Board inspector. Coming to sack Silas for missing oil.
39. **Ned Farrow**, retired keeper. A cellar key, polished by years of worry.
40. **Ida Brandt**, seamstress. Has sewn her own pockets closed.
41. **Callum Reeve**, 19, stowaway. Not on the passenger list, which stops at 40. His tag is a luggage label saying "FRAGILE".

**Count check:** 26 crew + 15 passengers = **41**. Silas, Elias, Ruddock the diver, Nell and any modern survivor are not in it.

### How many can one run hold?

| Where | Most you can name |
|---|---|
| Beach: Night 1 (3), Night 2 (3), Night 3 (1 + 10), Night 4 (4), Night 5 (0) | 21 |
| Bunks in the wreck, Night 4 | 6 |
| The Tangle, if cut apart with the axe | 5 |
| June (answer her), Annie (return the button), Crowe (Ending 2 only) | 3 |
| **Most that exist in one run** | **35 of 41** |

Nobody can get all 35 alone: most of the storm's ten and the 5:00 body on Night 4 will slip away. A careful player should expect about 16 beach and wreck names. **So nobody finishes the Book in one run.** Names stay in your Book forever, and bodies you have not named yet are picked 70% of the time. Completing it should take about 4 to 6 runs.

**Night 5 maths.** Of the 41, June and Annie never attack and Crowe is the boss. That leaves **38**. Each one you lay to rest **in this run** is one less. Names from old runs help the Book, not tonight's fight.

## 7. Every enemy

You have 100 health, which is never shown as a number. Weapons knock the dead down for a while. Only light ends it. "Beam time" means seconds at full power; at 60% light it takes about 1.7 times as long.

| Enemy | Health | Speed, m/s | Damage | Beam time |
|---|---|---|---|---|
| Climber | 100 | 2.6 on the ground; climbs at 0.8, 1.2 or 1.8 | 15 a grab | 3 s |
| Bloated | 140 | 1.4 | 10 burst, kills lights within 6 m for 8 s | 4 s, pops early |
| Tangle | 600 | 1.6 | 30, blocks stairs | 9 s |
| Diver | 400, helmet 240 first | 1.1 | 40 | none |
| Crowe | light only | 0.9 on stairs with a stop on each floor, 1.7 flat | 50 | 24 s in total |
| Passenger | 120 | 1.6 | 0. He turns off the lamp | 2 s |
| Hermit | 160 | 3.2 sideways | 20 | 3 s |
| Grabber | 80 | pulls you 0.8 | 5 a second | 1.5 s |

**Climbers.** Loose wrinkled skin like a wet glove, barnacles for fingernails. *Sound:* clicking on stone, like someone typing. *Do:* come in twos, up to five at once on Night 5, pause to look at the lamp, then move when the beam leaves. *Weak to:* beam, oil fires, barbed wire. *Warning:* drops of water falling **upward** past a window 5 seconds before. At the top they reach for the yellow coat, then you.

**The Bloated.** Swollen and see-through like a jellyfish, small fish turning inside. *Sound:* a full hot-water bottle being carried. *Do:* walks at lights. *Weak to:* anything from range. *Warning:* nearby lights flicker twice. Never club it.

**The Tangle.** Orme, Deeley, Kessel, Garrow and Achter, grown together in a fishing net. Five faces, not one looking the same way. *Sound:* five people trying to agree. *Do:* rolls upstairs, wedges the stairwell. *Weak to:* the axe (x3). Each 120 damage cuts one man free, and he lies down and gives you his tag. Burn it instead and you get no names. *Warning:* rope creaking inside the walls. An old axe is always in the workshop on Night 3.

**The Diver.** Brass helmet full of cloudy water, weed-covered suit, lead boots. *Sound:* hiss, clank, hiss. *Do:* walks straight at whoever is holding a light, never runs, never stops. Turn off your flashlight and stand still and he passes you. *Weak to:* harpoon (two hits break the helmet, and the water pours out). *Warning:* your flashlight beam starts to drift with bubbles. Harpoon not required, you can always avoid him.

**Captain Crowe.** *Do:* climbs the tower one floor every 30 seconds. Chain swing hits 3 m, wound up for 1.5 seconds with the bell going silent first. *Weak to:* only the beam. Once repaired, shaft mirrors in the workshop, bunk room and service room can each throw it at him once for 4 seconds. Each hit slows him by 8 seconds and counts towards the 24. You do it from the lamp room: aim the beam down the shaft and press E when his bell tells you he is passing a mirror floor. Once he is in the lamp room, you swing the lens onto him by its wheel while keeping out of reach of his chain. All beam time adds up to 24 seconds. If he spends 10 seconds at the lens before you reach 24, he puts the lamp out, and Ending 3 follows. With no mirrors, all 24 must come from the lamp room, so give each of his swings a gap long enough to do it. *Warning:* you have been hearing that bell since Night 1, far out at sea.

**The Passenger.** Good grey coat, hat, lovely manners. The skin is on slightly wrong: the mouth is a few millimetres to the left of where he speaks from. *Sound:* no footsteps. *Do:* knocks, waits 40 seconds, and if let in says thank you, walks upstairs and turns the lamp off one fuse at a time. *Weak to:* beam or any weapon, but from Night 3 a real castaway sometimes knocks too, and hitting them costs $100 and something worse: June goes quiet for a night. *Warning:* real people drip. He is dry. Or ask his ship's name. He always says yours.

**Hermits.** A crab the size of a dog wearing a dead sailor like a coat, legs through the sleeves. *Sound:* wet knuckles cracking. *Do:* lies among bodies, or stands in the dark trying to wave. *Weak to:* beam makes it drop the body, which you can then name. *Warning:* the shape is upright but the shoes do not touch the floor.

**The Sleeper.** Never fought. It has a hidden **stir** number from 0 to 100 (section 8).

**When they come** (game hours; starting guesses for the bots to tune):

| Night | Pushes | Ships besides the ones in the story tables |
|---|---|---|
| 1 | 5:30 | second real ship 6:15 |
| 2 | 2:00, 5:45, 7:45 | real ships 1:00 and 7:00 |
| 3 | 1:40, 3:20, 8:20 | real 1:15, fake 8:00 |
| 4 | 1:30, 7:20, 9:00 | none |
| 5 | waves from 2:30 to 5:00, then small groups | none |

From Night 2, one push a night includes a Bloated. Two Climbers in a push, never more than 5 active at once. On Night 5 every unnamed dead climbs once: with 16 laid to rest, 38 - 16 = 22 climbs.

**Being caught.** At 0 health, or with three of them holding you, you are dragged to the sea over 30 seconds, looking up at the lamp through black water. You can struggle, grab rocks and sometimes break free. Once a night you wake on the sand with a wet rope round your wrist, and the light has lost 20%. The second time, the screen goes dark and you restart from the last save: dawn, or the night checkpoint if you got that far.

## 8. Jobs and systems

### The light

Start at 100%. Take away:

| Problem | Cost | Fix |
|---|---|---|
| Dirty glass | 4% a game hour, 8% in storm, up to 40% | 8 panes, 3 s each, each gives back an eighth |
| Burnt bulb (3 in the lamp) | 20% each, about one every 4 game hours | 5 s with a spare |
| Generator fault | 30%, about one a night from Night 2 | 10 s, hold then tap on the beat of the engine |
| Low fuel | 6% for every litre under 10 | pour, 6 s |
| Empty tank | light is 0 | pour, then 3 pulls on the starter |

Example: five game hours of dirt (20) and one dead bulb (20) leaves 60%. You are on the line.

- **60% and up, safe glow.** Nobody starts climbing on their own. Only planned pushes come, at 0.8 m/s (27 s to the top), and they cannot break glass.
- **30 to 60%.** They climb freely at 1.2 m/s (18 s to the top).
- **Under 30%.** They climb at 1.8 m/s (12 s) and break windows.
- **0%.** The Sleeper swims at you.

**How often they climb on their own:** at 30 to 60% light, one new Climber every 25 seconds. Under 30%, one every 12. Never more than 5 active. **While the lamp is off on Night 4, nobody attacks it.** They come in quietly, stand around the stove with their hands out, and leave when the light returns.

**Fuel:** 50-litre tank, 10 litres a game hour, cans of 25. You start full with three free cans on Nights 1 to 3: 125 litres for a 100-litre night. Night 4 starts with 20 in the tank and one can, and nothing else: every spare can, the hand-feed tank, the derrick can and the Jar of Tuesday are gone that night, because Pell took back what he could. Night 5 starts full, with two cans waiting: exactly 100. Carrying a can slows you to 2.2 m/s.

**The beam:** about 5 m wide where it lands on the beach, turns 60 degrees a second. **You can lock it on a spot and leave.** That is what makes the job possible. A locked beam does not follow things that move. From up there the lens cannot point at its own walls or at the ground close by. So a **hinged brass mirror on the balcony rail** swings in by itself when you aim lower than 30 degrees down. It throws the beam down the outside wall on the side you face, as a strip about 5 m wide, and over the ground out to about 35 m. Without this, Climbers on the wall could never be hit.

### The stir (keeping it asleep)

- Nights 1 and 2: nothing. Night 3: up 0.7 a second. Night 4: only while the lamp is off. Night 5: up 1.5 a second. It starts each night at 0. On any night it also rises while the light is at 0%.
- Beam on the deep: down 10 a second. So on Night 3, about 7 seconds of beam every minute and a half is enough.
- At 100 with the lamp lit: the tower lurches, a bulb breaks, stir drops to 50. At 100 with the lamp dark on Nights 1 to 4: a huge blow, blackness, and you restart from the last save. On Night 5 that is Ending 3.
- At 0% light it climbs 1.6 a second, so about **60 seconds to live**. At dead low water on Night 4 it is only 0.35, which gives **286 seconds**: four minutes and a bit, not five.
- No bar on screen. You read it from the Breathing Hole, the lamp's hum and Wick.

### Ships

1. **List:** is the name on June's list?
2. **Lights:** red on the ship's left, green on its right. **When a ship is coming at you that is flipped: green on your left, red on your right.** A poster in the lamp room shows it. A fake coming at you has red on your left.
3. **Echo:** pull the fog horn, or listen to the ship's own horn. No echo means no ship.
4. **Talk:** real captains complain. Fakes ask about your light.

Fakes fail at least one check on Night 2 and only one subtle check later. To guide a real ship, hold the beam ahead of it past three buoys, 10 seconds each. To refuse one, keep the beam off it for 20 seconds. A wrecked real ship pays nothing and adds one extra body to worry about.

### Bodies

Roll (3 s), eyes (3 s), mirror (3 s), pulse (3 s). Then tag and drag (14 s), slab, log and lock (6 s). The bell gives you 90 seconds to **touch** the body. After that it is out on the island.

| What it is | Eyes | Mirror | Pulse | The giveaway | Do |
|---|---|---|---|---|---|
| Really dead | cloudy, still | clear | none | nothing | lay to rest |
| Grabber | follow the light, late | clear | none | fingers moved since you looked | club the wrist, or beam |
| Hermit | flat, painted-looking | clear | clicking | chest moves | beam or back off |
| Whisperer | normal | clear | none | says "keeper" once, then still | lay to rest, do not answer |
| Late One | normal | clear | none | no sign. Ever | tie with wire, or count at dawn |
| Survivor | shrink in light | **fogs** | weak | coughs if you wait | carry to the stove in 60 s |

Night 1 is always clean. Each run then has three that are not so dead. Night 2's second body is always a Grabber. Night 3 has one, picked from Grabber, Whisperer, Late One or Hermit. Night 4 has one: half the time the Survivor, otherwise from the same list. A Survivor is not one of the 41, so that run has one name fewer. A saved Survivor pays $75, sits by your stove and tells you one true thing about Night 5.

**Dawn count.** You write a number in the book. Right pays $20. One missing is a Late One, now hiding indoors for the next night. One extra is a Hermit under a sheet. You have to find which.

### Door, radio, weather, cold

- **Door:** bar it from inside (2 s). 400 health, and a stronger one costs money.
- **Radio:** one question for June a night.
- **Weather:** thick fog cuts sight to 18 m. Storm doubles dirt.
- **Tired eyes instead of a fear bar:** if you stand still with nothing to do for 40 seconds, your eyelids start to close. Move and they open. It gets a little faster each night. Nobody explains it. It is Silas's job starting to become yours.

### One full night, to check the balance (Night 2)

| Job | Seconds |
|---|---|
| Two real ships (60 each), one fake (30) | 150 |
| Two of the three bodies: down 41, check 12, drag 14, log 6, back 43 = 116 each | 232 |
| Two fuel stops added to those trips | 40 |
| Glass, two rounds | 48 |
| Three pushes, 20 each | 60 |
| The Passenger at the door | 25 |
| **Busy** | **555 of 720** |

That leaves **165 seconds** of listening, walking and dread. You are meant to miss one body, and then wonder where it went. Have a bot play this night and compare its real times with this table.

## 9. Buying stuff

Pell's boat is called the **Patience**. At dawn he lifts the lid off a fish crate lined with a white tablecloth. Everything in it is damp.

### Money in

| Pays | Amount |
|---|---|
| Night wage | $50 |
| Real ship guided | $60 |
| Fake refused | $40 |
| Body in the boathouse at dawn, or named in the wreck | $35 |
| Wreck brass | $80 |
| Right count, tide pool finds, Survivor | $20, $10 to $25, $75 (bonus, not counted below) |

| Night | A careful player earns |
|---|---|
| Start | $50 |
| 1 | 2 ships, 3 bodies: $275 |
| 2 | 2 ships, 1 fake, 2 bodies: $280 |
| 3 | 1 ship, 1 fake, 6 bodies: $360 |
| 4 | 1 ship, 2 bodies, 3 wreck, brass: $365 |
| **Before Night 5** | **$1,330** |

You can afford one big weapon and two or three upgrades. **You can never buy everything.** That is the choice.

### Weapons

| Item | Price | What it does | Look |
|---|---|---|---|
| Wooden club | free | 20 damage, knocks down 8 s | table leg, string grip |
| Baseball bat | $150 | 30, pushes back 3 m | "M. PELL 1959" burned in |
| Boxing gloves | $300 | 18, twice as fast, breaks any grab | cracked red leather, laces stiff with salt |
| Axe | $350 (free old one on Night 3) | 45, slow, x3 on Tangle and nets | red head, new handle |
| Flare gun | $450, 3 flares | 60, lights 6 m for 15 s, sets oil alight | orange, 1970s |
| Harpoon gun | $700, 4 bolts | 120, pins one enemy for 6 s, breaks the helmet | brass and black |
| Shotgun | $1,000, 4 shells | 240 close up | short, taped, smells of church |

**Ammo:** flare $30, bolt $40, shell $75 (2 a dawn at most). Health numbers mean downed, never killed: 45 seconds, then they get up. There is no gore from any hit.

**Weapon care, levels 1 to 3:** $80, then $160. Each level adds 10% damage. Level 3 adds a name you pick from a list, scratched into the side.

### Traps and doors

| Item | Price | Effect |
|---|---|---|
| Barbed wire roll | $40 | halves speed on one window or stair, 5 uses |
| Oil pan | $35 | slippery, then burns 6 s with a flare, 10 damage a second |
| Window boards | $25 | +150 health |
| Door level 2, 3 | $150, $300 | 400 to 700 to 1,100 health |
| Tin cans on string | $20 | rattles when crossed. Sometimes rattles anyway |
| Salt line | $60 | no Hermit crosses it for a night |

### Lamp and tower

| Item | Price | Effect |
|---|---|---|
| Spare bulb | $25 | you get 2 free a night |
| Tough bulbs | $180 | burn out half as often |
| Glass wax | $120 | dirt builds 40% slower |
| Brass gearing | $200 | beam turns 90 a second, not 60 |
| Wide lens | $260 | beam 40% wider |
| Extra tank | $220 | holds 75 litres |
| Fuel can | $60 | 25 litres, none for sale on the dawn before Night 4 |
| Fast rope down the shaft | $240 | lamp room to kitchen in 6 s, down only |
| Shaft mirrors | $150 | repairs without finding the parts |

### Tools, clothes and boat

The flashlight is full at nightfall and lasts 6 real minutes of use. It recharges in 20 seconds in a cradle in the kitchen or the lamp room. At zero it still gives a weak 2 m glow.

| Item | Price | Effect |
|---|---|---|
| Big flashlight battery | $60 | 6 minutes to 10 |
| First aid tin | $40 | +50 health |
| Brass binoculars | $90 | read ship names early |
| Wool jumper | $80 | no cold damage without the coat |
| Nailed boots | $110 | no slipping, no slowing off the path |
| Better oars | $90 | row in 41 s, not 54 |
| Boat lantern | $70 | hands will not touch the boat |
| Hull patch | $120 | row on any night, not only 4 |

### For the cat

Tin of pilchards $15 (Wick follows you for a night). Collar with a bell $30 (you always know where he is, and once a run you hear it when he is beside you). Wool blanket $25 (he sleeps by the lamp, and bulbs in that room last a bit longer, for no reason anyone can give).

### Things he should not have

- **Your own front door key, $5.** You never lost it.
- **Jar of Tuesday, $90.** Fuel, full to the brim, 1962 label. 25 litres. Pell cannot meet your eye.
- **Glass eye, $65.** Botham's. Leave it facing a door and it clouds over when something stands there.
- **A photo of tonight, $50.** Blurry. Shows where one body will go missing to.
- **Somebody's wedding ring, $40.** It is Baptiste's. Give it back to him for $100 and a name.
- **A small yellow coat, not for sale.** "That one's spoken for."

### What stays and what goes

**Resets each run:** cash, weapons, ammo, upgrades. **Kept on this device:** the Book of 41, tapes and pages you have heard, achievements, looks, endings, and your **Service Years**, a level from playing. Service Years open starting swaps, never straight power: start with a bat and no cash, or a can of oil and no club, a flare gun with one flare and no club, or a roll of wire and no spare bulbs. One opens after each finished run.

## 10. Scares

### The random events

"Chance" is per night it is allowed. "Once" means once per run at most.

| # | What happens | Chance | Night |
|---|---|---|---|
| 1 | One more wet coat on the hooks than there was this morning | 20% | 1+ |
| 2 | Your flashlight passes a window, and a second flashlight passes it back | 12% | 1+ |
| 3 | Four chairs in the kitchen all face the trapdoor | 15% | 1+ |
| 4 | Footsteps above you stop when you stop, one step late | 25% | 1+ |
| 5 | Barefoot prints climb the **inside** wall and across the ceiling | 15% | 2+ |
| 6 | The bell rings. No body, just the shape of one pressed in the sand | 10% | 2+ |
| 7 | A bulb you just changed has a fingerprint on the inside | 8% | 1+ |
| 8 | The speaking tube breathes in | 15% | 1+ |
| 9 | A head in the water is closer after every sweep of the beam, then gone | 20% | 1+ |
| 10 | Something taps the glass in time with your footsteps | 15% | 2+ |
| 11 | A body's hand is now holding the label you wrote | 10% | 2+ |
| 12 | The stair has one extra step tonight | 5%, once | 2+ |
| 13 | Every photo in the watch room has its eyes shut | 10% | 2+ |
| 14 | Pell's boat sits at the dock at 3 am, empty, engine warm | 6%, once | 2+ |
| 15 | From outside, you see someone in yellow working in the lamp room. You are alone here | 8% | 2+ |
| 16 | The radio plays what your last minute sounded like, doors and all | 10% | 2+ |
| 17 | Hair comes up through the kitchen sink, then goes back down | 10% | 2+ |
| 18 | One sheet in the boathouse is pulled up to cover your reflection | 7% | 2+ |
| 19 | A tooth in the fuel funnel. Too big | 6%, once | 2+ |
| 20 | Wick hisses at you, then at the space behind you | 8% | 2+ |
| 21 | All the windows have been opened by the same inch | 12% | 2+ |
| 22 | A Climber looks in, sees you, and waves like a neighbour | 5%, once | 2+ |
| 23 | Someone is sitting in bunk five, facing the wall, until you blink | 6%, once | 3+ |
| 24 | The sea goes silent for nine seconds | 15% | 2+ |
| 25 | The logbook has an entry in your words for an hour that has not happened | 8% | 2+ |
| 26 | Fish on the stairs, alive, one on every step, all facing up | 7%, once | 3+ |
| 27 | The beam catches a person standing on the water, far off, in yellow | 6%, once | 1+ |
| 28 | Your own voice calls for help from the cellar | 8% | 3+ |
| 29 | The door handle turns gently, is found locked, and is patted twice | 15% | 1+ |
| 30 | The moon is in the wrong place. It blinks | 3%, once | 3+ |
| 31 | The boathouse sheets are changed for clean ones. By nobody | 8% | 3+ |
| 32 | A wet hand slides into yours on the dark stair. It lets go at the next floor | 4%, once | 2+ |
| 33 | The empty frame has a picture of the back of your head, right now | 5%, once | 4+ |
| 34 | The mirror fogs before you hold it to the mouth | 5% | 2+ |
| 35 | **The body is wearing your clothes.** Yellow coat, black flashlight. Tag: "KEEPER", tomorrow's date | 1 run in 200 | 2+ |
| 36 | The knocks come four times | 1 run in 50 | any |

### How they avoid repeating

- A hidden "director" picks one small event every 50 to 90 seconds and at most one big one a night.
- It remembers your last three runs. Anything you saw in those is half as likely. The same event never plays twice in one night.
- It never fires during a rush. It waits for quiet.
- It watches where you look, and prefers the place you just stopped looking at.
- A quarter of the time it does nothing, but plays the lead-up anyway. You learn that Wick staring can mean nothing at all.
- **Only three loud jump scares in the whole game.** The Grabber's first grab, the Diver's face, the first broken window.

### How dread builds in between

Sounds get taken away, not added. First gulls, then wind, then the lamp's hum. On still evenings, mist climbs one floor higher up the tower each night. The cellar knock stays exactly the same all week, and by Night 4 you are relieved to hear it. Things are always left *tidy*: a folded blanket, a stacked chair, a chain laid in order. Whoever is in here with you is being considerate.

## 11. Endings, secrets and coming back

### Ending 1: Keep it lit

Hold the door, hit Crowe with enough beam, last until 8 am. He does not die. He looks at the lamp, says "You did keep it on, then," and walks back down, every step ringing. Morning. Pell brings a contract. The seasons pass in the lamp room window in 40 seconds. Your hands on the rail get thinner. You stop blinking. Downstairs, a new keeper's voice: "I'm told the cellar's vacant." A chain goes on. You knock three times, politely.

### Ending 2: Let them in

**Needs:** 10 or more laid to rest this run, the bell clapper from the wreck, and lift the bar yourself at 5:00. Crowe ducks under the door and takes his hat off. For the rest of the night the roles flip. Hermits and long pale feelers come out of the sea, and **the dead hold the windows for you** while you ring the bell and read the roll. Each name you know, a light comes on at the rail of the ship. Joss carries Annie up the stairs on his back. She sees the Captain. "You're very tall." "You found the coat, then." At dawn there are wet footprints going out of the door and none going into the sea. The rock is cold for the first time. Silas is asleep in his chair, finally, mouth open, snoring.

*Opened with fewer than 10 named?* They come in, but nobody knows their names and they panic. The lamp is knocked out and you go to Ending 3. Silas warns you: "They'll not trust a keeper who never asked."

**Secret version, Roll Call:** do it with all 41 in your Book. June walks in, sits at her radio and signs off: "All accounted for. Good night, Black Rock." She never appears in that save's Endless Mode again. The chair stays damp.

### Ending 3: Lights out

Let stir reach 100 with the light at 0 on Night 5 (about 60 seconds from calm), or pull the switch yourself. The eye opens, wider than the lighthouse is tall. It looks, for a long time, at you. Then the floor tilts. The sea falls away on every side, because the island is **standing up**. Last shot: Pell in his boat, counting. "One. Just the one, then."

### Achievements (30), saved on this device

| Achievement | How |
|---|---|
| First Watch | finish Night 1 |
| Trust Your Ears | finish Night 2 |
| High Water | finish Night 3 |
| Dead Low | finish Night 4 |
| Sixty Years to the Night | finish Night 5 |
| The New Silas | Ending 1 |
| Called In | Ending 2 |
| The Island Stands | Ending 3 |
| Roll Call | secret version |
| He Could Swim | lay Joss to rest |
| Hold On | return Annie's button |
| What Year Is It | tell June the truth |
| Brother | log Hugh Pell |
| Forty and One | log the stowaway |
| Wrong Tags | log both Holt twins in one run |
| Six of Ten | lay six of the storm's ten to rest |
| Halfway Down | 20 names in your Book |
| The Whole Ship | 41 names |
| Still Warm | save a Survivor |
| We Don't Want Any | turn away the Passenger |
| Good Evening | let the Passenger in |
| No Echo | refuse five fakes, total |
| Under | be dragged down, still see the dawn |
| The Count Is Wrong | find the extra body before Pell does |
| Good Night, Silas | knock back |
| Two Lights | signal Gannet Light |
| Elias | see the right face in the helmet |
| Pilchards | feed Wick five nights in a row |
| Tomorrow's Date | find yourself |
| The Long Watch | 10 nights in Endless |

### Endless Mode: The Long Watch

Opens after any ending. Nights keep coming, 9 minutes each, no story rush. Every night draws **two weather cards and one trouble card**: fog, storm, ice on the glass, dead calm, no moon; double bodies, lying radio, blind lamp on one side, all doors unlocked, the Diver is inside. Every fifth night Crowe comes for the door, and every tenth the eye opens. The cellar chain gets one link shorter each night. Score is nights, then names. What ends it is always the same. You sleep.

### Modifiers

- **Daily tide:** same layout and events for everyone that day, worked out from the date with no server. Examples: *Silas's Shift* (light cannot go over 70%), *Dry Night* (no water sounds, at all), *Quiet Hands* (no weapons).
- **Weekly name:** one sailor of the 41 is certain to wash up, with an extra page of his story.
- **9 November every year:** the Marigold crosses the horizon and nothing attacks while she passes.

**Reasons to come back:** the Book, three endings and a secret one, a different hidden three each run, and the picture in the frame, which slowly becomes yours.

## 12. Colours and music

| Colour | Hex | Used for |
|---|---|---|
| Deep water | #07110F | sea, sky low down |
| Wet rock | #1D2625 | island |
| Dead skin | #7C8781 | the 41 |
| Cold tube light | #BFD8D2 | boathouse |
| Lamp | #FFF1C9 | the beam, safety |
| Oilskin yellow | #E3B51C | coats and the button only |
| Wet sand | #6B6152 | beach |
| Rust | #7A3B22 | doors, bell, wreck |
| Port and starboard | #D1342B, #2FA36B | ship lights only |

**Yellow belongs to keepers.** No other object in the game may be yellow.

**Music:** almost none. One slow five-note accordion tune that Joss used to play. It is in the title screen, in June's humming, in the Tangle's voices, and only played in full in Ending 2. Write your own tune.

## 13. Lines that must not be crossed

No blood, wounds, bones or organs. The Bloated bursts into water and small fish. The axe cuts the net, not the men. Annie is never hurt, grabbed or shown as a body. Elias goes down to *help*. Nothing may look like self-harm, and being dragged under must never look like a choice. No romance, no jokes, no goofy tone.

---

# REMEMBER

- Start with the A11 check. Work from the last save, not from zero.
- Working first, then smooth, then real-looking, then scary, then more content.
- Nothing is done until it was tested in the running game and has proof in `features.json`.
- Save after every wave and at least every 20 minutes.
- Say plainly what you could not do. Never claim 60 FPS or a test you did not run.
- Keep going until A10 is finished or usage runs out. Do not stop to ask me anything.

