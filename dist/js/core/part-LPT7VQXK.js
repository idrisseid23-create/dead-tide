// js/core/state.js
var freshRun = (seed) => ({
  seed,
  night: 1,
  cash: 50,
  weapon: "club",
  weapons: { club: { lvl: 1 } },
  ammo: { flare: 0, bolt: 0, shell: 0 },
  items: {},
  upgrades: {},
  laid: [],
  lost: [],
  named: [],
  stored: [],
  flags: {},
  tapes: [],
  pages: [],
  deaths: 0,
  mirrors: { workshop: false, bunk: false, service: false },
  mirrorParts: { vice: false, wreck: false, throat: false },
  shipsGuided: 0,
  fakesRefused: 0,
  hidden: [],
  coat: true,
  scares: [],
  ending: null,
  endless: null
});
var freshPerm = () => ({ book: [], tapes: [], pages: [], achievements: {}, endings: {}, service: 0, runs: 0, fakesRefused: 0, pilchards: 0, lastScares: [], watch: false, seenWarning: false, openingDone: false, swaps: [], portrait: 0 });
function createState() {
  return {
    mode: "boot",
    // boot title opening night dawn ending dead
    paused: false,
    menu: null,
    // menu: name of the open menu or null
    perm: freshPerm(),
    run: freshRun(1),
    clock: { h: 0, rate: 1 / 72, running: false, checkpoint: false },
    env: { moonDir: [0.3, 0.7, -0.5], ambient: 1, dawn: 0, exposure: 1 },
    weather: { name: "calm", wind: 2, windDir: 4, gust: 0, cloud: 0.5, rain: 0, fog: 0, fogTop: 30, temp: 6, pressure: 1010, storm: 0, wet: 0.4, hail: 0, waveH: 0.3, moon: 0.5 },
    tide: { level: 0, low: false, whistle: false, pull: 0 },
    lamp: {
      on: false,
      level: 0,
      dirt: 0,
      panes: new Float32Array(8),
      bulbs: [1, 1, 1],
      spare: 2,
      fuel: 50,
      fuelMax: 50,
      cans: 3,
      hand: 10,
      fault: false,
      gen: true,
      breaker: false,
      beam: { yaw: 1.57, pitch: -0.1, locked: false, mirror: false, shaft: null, target: "sea" }
    },
    stir: 0,
    door: { hp: 400, max: 400, barred: false, open: 0 },
    player: {
      x: 0,
      y: 7.2,
      z: 9,
      yaw: 0,
      pitch: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      eye: 1.62,
      hp: 100,
      coat: true,
      flash: false,
      battery: 1,
      carry: null,
      held: "club",
      room: "outside",
      surface: "rock",
      moving: 0,
      grounded: true,
      crouch: false,
      wet: 0,
      cold: 0,
      fear: 0,
      stamina: 1,
      sink: 0,
      tired: 0,
      caught: 0,
      rescued: false,
      frozen: false,
      inWater: 0,
      sheltered: false,
      boat: false
    },
    input: { mx: 0, mz: 0, lookX: 0, lookY: 0, sprint: false, crouch: false, use: false, usePressed: false, fire: false, firePressed: false, lockPressed: false, flashPressed: false, slot: 0, book: false, pause: false },
    ships: [],
    bodies: [],
    enemies: [],
    flood: { y: 0, on: false }
    // y is the water height above the kitchen floor
  };
}

export {
  freshRun,
  freshPerm,
  createState
};
