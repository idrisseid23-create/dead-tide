"""The fixed lamps of the tower, shared by the light bake and (through assets/models/tower_light.json) by js/world/tower.js.
room: [(anchor in the GLB, colour, candela, flicker, halo)]. The scale is the one in js/render/lights.js: a 60 W bulb is 12 cd."""
WARM, AMBER, NIGHT, LAMP, FIRE = '#FFC58C', '#E0903A', '#6C93E8', '#FFF1C9', '#FF7A30'
LAMPS = dict(
    kitchen=[('light_kitchen', WARM, 11, 'bulb', .6)], workshop=[('light_workshop', WARM, 12, 'bulb', .6)],
    radio=[('light_radio', WARM, 6, 'bulb', .5), ('radio_light', AMBER, 1.1, 0, .2)], bunk=[('light_night', NIGHT, 4.2, 0, .3)],
    watch=[('light_watch', WARM, 5.5, 'bulb', .5), ('light_watch_hang', WARM, 4.5, 'bulb', .5)], service=[('light_service', WARM, 9, 'gen', .6)], lamp=[('lens_centre', LAMP, 26, 0, 0)])
STOVE = [('stove_light', FIRE, 5.5, 'fire', .4)]                               # baked on its own, because on Night 4 it is the only light
