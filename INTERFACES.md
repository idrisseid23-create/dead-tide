# INTERFACES: the contract every builder codes against

## Units and axes
Metres, seconds, kilograms. **x = east, y = up, z = south** (north is -z). Sea level y = 0. Tower centre (0,0). Kitchen floor is y = 7.2 (`MAP.TOP`).
Headings (`yaw`): radians, 0 = north (-z), positive = clockwise seen from above (east = +PI/2). Direction = (sin yaw * cos pitch, sin pitch, -cos yaw * cos pitch). Pitch: up positive.

## Modules
Plain ES modules, unminified, no build step. Bare imports resolved by the import map in index.html: `three`, `three/addons/*` (only files in vendor/addons), `rapier`, `three-mesh-bvh`, `cannon-es`.
Each system file: `export default function create(ctx) { return { async init(){}, fixed(dt){}, update(dt){}, reset(){} } }` (all methods optional, plus its public API). `core/systems.js` lists them in order; a system is reached as `ctx.sys.<name>`. Look other systems up at call time and tolerate their absence (`ctx.sys.audio?.play(...)`).
- `init` loads and builds. `fixed(dt)` is always 1/60 s: physics and game logic. `update(dt)` is per drawn frame: visuals only. `reset()` is called when a night (re)starts.
- **No allocation in fixed/update.** Reuse vectors.
- All game logic must work with drawing off (`ctx.flags.nodraw`) and at 10x speed. Never use setTimeout, Date or Math.random for gameplay: use `ctx.time.now`, `ctx.after(seconds, fn)` and `ctx.rng`.

## ctx
`THREE, scene, camera, renderer, bus, state, cfg, map, time{now,dt,frame}, rng (function 0..1 with .int(a,b) .pick(arr) .chance(p)), flags{debug,nodraw,speed,seed,touch}, settings, save, assets, sys, after(s,fn) -> cancel(), quality (the current level object from core/quality.js)`

## Systems (name -> file)
| name | file | public API |
|---|---|---|
| physics | physics/physics.js | `addStatic(mesh or {geometry,matrixWorld}, {surface,room})`, `addStaticBox(cx,cy,cz,hx,hy,hz,yaw,{surface})`, `removeStatic(h)`, `moveCapsule(pos(feet Vector3),move Vector3,radius,height,out{grounded,surface,normal})`, `ray(origin,dir,max,out{hit,dist,point,normal,surface})`, `addBody(object3d,{shape,size,mass,...}) -> handle`, `ragdoll(human,opts)`, `impulse(handle,vec,point)`, `setActive(h,bool)`, `waterAt(x,z)` |
| weather | env/weather.js | writes `state.weather`; `set(name,seconds)`, `strike(distance,bearing)` |
| sky | env/sky.js | sky dome, stars, moon, clouds, dawn colour; `state.env.moonDir`, `state.env.ambient` |
| ocean | env/ocean.js | `height(x,z) -> y` (same waves as the picture), `normal(x,z,out)`, `runup() -> metres up the beach`, `splash(x,z,size)` |
| ground | world/terrain.js | terrain mesh, paths, rock, grass |
| sand | env/sand.js | `height(x,z)`, `press(x,z,yaw,shape,depth)`, `groove(x0,z0,x1,z1,w,d)`, `wetness(x,z)`, `inSand(x,z)`, `softAt(x,z)` |
| particles | env/particles.js | `burst(type,pos,opts)`: spray, drip, breath, dust, bubbles, sparks, mist, steam; rain |
| tower | world/tower.js | `rooms[] {id,y,r}`, `roomAt(pos) -> id or 'outside'`, `anchor(name,out)`, `object(name)`, `setRoomLight(id,0..1)`, `openDoor(id,0..1)` |
| places | world/places.js | dock, shed, boathouse, horn, mast, graves, cottage, hole, pools, throat, derrick, bell; same `anchor/object` |
| wreck | world/wreck.js | Marigold (wreck on Night 1-4, sailing ship on Night 5), far island, second light |
| humans | actors/humans.js | `spawn(name,{pos,yaw,lod}) -> Human` (below) |
| player | player/player.js | movement, look, health, `damage(n,from)`, `teleport(x,y,z,yaw)`, `carry(kind|null)`, `freeze(bool)`, `shake(n)` |
| body | player/body.js | the visible body, hands, held items; `reach(pos|null,hand)`, `hold(item)`, `swing()` |
| interact | player/interact.js | `add({id,pos:Vector3|fn(out),radius=1.6,label,hold=0,when:()=>bool,use(){},needLook=true}) -> remove()`, `use(id)` (bots and tests), `near -> current` |
| input | player/input.js | `state.input` {mx,mz,lookX,lookY,sprint,crouch,use,usePressed,firePressed,lockPressed,flashPressed,slot,book,pause} for keyboard, mouse, drag-look, pad, touch |
| lights | render/lights.js | flashlight SpotLight, beam SpotLight, moon, lightning, nearest practical; `practical({pos,color,intensity,flicker,room}) -> handle{intensity}` |
| render | render/renderer.js | HDR target, fog and volumetrics, bloom, exposure, tone mapping, grade, `render()`, `fade(to,seconds,color)`, `flash(n)` |
| governor | render/governor.js | quality governor and benchmark |
| audio | audio/audio.js | `play(name,{pos,gain,rate,bus,loop}) -> handle{stop,gain,pos}`, `amb(name,gain)`, `duck(seconds)`, `hush(seconds)`; HRTF, room echo, delay by distance, synth effects |
| voice | audio/voice.js | `say(lineId,{pos,wait}) -> Promise` resolves when finished; subtitles; `level(speaker)` 0..1 for jaws; never overlaps itself: queues |
| lamp | game/lamp.js | owns `state.lamp`: fuel, dirt, bulbs, faults, level, beam aim, lock, shaft; `beamHits(pos,radius) -> 0..1 power`, `beamOnDeep()` |
| tide | game/tide.js | `state.tide` |
| stir | game/stir.js | `state.stir` |
| ships | game/ships.js | `spawn({name,fake,...})`, `state.ships` |
| bodies | game/bodies.js | `spawn(who,kind)`, checks, drag, boathouse, dawn count |
| money | game/money.js | `earn(n,why)`, `spend(n)`, shop list and effects |
| enemies | actors/enemies.js | `spawn(type,opts)`, `push(n)`, `state.enemies`, `hit(ray,damage)` |
| night | story/night.js | clock, night scripts, opening, dawn, checkpoints, endings; `start(n,{at})`, `skipTo(h)` |
| scares | scares/director.js | the 36 events |
| ui | ui/ui.js | dot, prompt, subtitles, menus, logbook, shop, options, title |

## Human (actors/humans.js)
`{ root:Object3D, skinned[], bones:{}, play(clip,{fade,loop,speed}), look(pos|null), jaw(0..1), eyes(pos|null), lids(0..1), pose(name), ragdoll(on), setLOD(n), dispose() }`
Models: `assets/models/<name>.glb`, Y up, feet at origin, facing **-Z**, metres. Bone names (glTF): `hips spine chest neck head jaw eyeL eyeR lidL lidR shoulderL armL foreL handL (…R) thighL shinL footL toeL (…R)` and fingers `f1L_1..3` (thumb) to `f5L_1..3`. Names: joss maud sailor1..6 silas pell crowe annie passenger june diver keeper(the player) climber bloated hermit tangle wick.
Materials share names across models: skin, eye, hair, cloth, oilskin.

## Events (bus.emit(name,data))
`night:start{n}` `night:hour{h}` `night:end{n}` `dawn:start` `dawn:end` `bell` `body:spawn/touch/check/laid/lost{body}` `ship:spawn/guided/wrecked/refused{ship}` `lamp:level{v}` `lamp:off` `lamp:on` `bulb:out{i}` `gen:fault` `fuel:low` `beam:lock{on}` `enemy:spawn/down/gone/glass{e}` `player:hurt{n}` `player:caught` `player:rescued` `player:dead` `step{surface,wet,pos,run}` `lightning{dist,bearing}` `thunder` `tide:low` `tide:whistle` `tide:high` `knock{n}` `voice:start/end{line,speaker}` `subtitle{speaker,text,dur}` `sound:key{text}` `scare{id}` `big{id}` `achievement{id}` `shop:buy{id}` `ending{id}` `paused{on}` `quality{name}`

## State (core/state.js is the truth; serialisable except where noted)
See that file. Only the owning system writes its part. `state.perm` is kept between runs, `state.run` for one run, the rest is rebuilt each night.

## Files and names
Textures `assets/tex/<material>_<col|nrm|orm>.webp` (orm = AO, roughness, metal in r,g,b). Sounds `assets/audio/<voices|fx>/<id>.mp3`. Blender scripts `tools/blender/`, run with `/opt/dt-tools/bpy/bin/python` under `flock /tmp/dt-blender.lock`. Voice: `/opt/dt-tools/voice/bin/python`.
Browser tests: `flock /tmp/dt-browserA.lock` or `...B.lock` around each run. Server: `node tools/serve.mjs <port>`.

## Ground truth helpers
`js/core/map.js` has every position. `js/world/ground.js` has `groundHeight(x,z)`, `coast(x,z)` (metres inside the coast, negative at sea), `pathAt(x,z)` 0..1, `beachAt(x,z)` 0..1, `surfaceAt(x,z)`. Pure functions, no drawing. Everything stands on these.
