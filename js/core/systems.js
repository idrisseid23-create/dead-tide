// Every system, in start and update order. A missing file is reported and skipped, so the build always runs.
export const SYSTEMS = [
  ['input', './player/input.js'], ['physics', './physics/physics.js'], ['weather', './env/weather.js'], ['tide', './game/tide.js'], ['sky', './env/sky.js'],
  ['ocean', './env/ocean.js'], ['ground', './world/terrain.js'], ['sand', './env/sand.js'], ['tower', './world/tower.js'], ['places', './world/places.js'], ['flood', './world/flood.js'], ['north', './world/north.js'], ['marigold', './world/marigold.js'], ['wreck', './world/wreck.js'],
  ['lights', './render/lights.js'], ['particles', './env/particles.js'], ['humans', './actors/humans.js'], ['interact', './player/interact.js'], ['player', './player/player.js'], ['body', './player/body.js'],
  ['audio', './audio/audio.js'], ['voice', './audio/voice.js'], ['lamp', './game/lamp.js'], ['stir', './game/stir.js'], ['ships', './game/ships.js'], ['bodies', './game/bodies.js'], ['money', './game/money.js'],
  ['combat', './game/combat.js'], ['enemies', './actors/enemies.js'], ['spots', './story/spots.js'], ['secrets', './world/secrets.js'], ['rooms', './world/rooms.js'], ['wick', './actors/wick.js'], ['awards', './game/awards.js'], ['endless', './story/endless.js'], ['night', './story/night.js'], ['scares', './scares/director.js'], ['ui', './ui/ui.js'], ['debug', './debug/debug.js'], ['governor', './render/governor.js'], ['render', './render/renderer.js'],
];
