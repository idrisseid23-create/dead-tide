"""Every spoken line in DEAD TIDE. This file is where lines are written; voices.json is made from it.

Run:  /opt/dt-tools/voice/bin/python tools/voice/lines.py        (writes ../../voices.json, keeps finished results)

Markup inside a line (never shown in subtitles):
  [0.6]   silence, seconds          [s0.8] speed x0.8 from here     [p-1] pitch, semitones, from here
  [q0.5]  shaking voice 0..1        [w0.6] whisper amount 0..1      [b] breath in   [o] breath out   [c] cough
  {shown|spoken}  subtitle word | how the voice should read it
A new phrase starts at every mark, so one line can change mood half way.
"""
import json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))

# speaker: voice mix, speed, pitch (semitones), treatment. From the table in PROMPT.md B9.
CAST = {
    'june':       dict(name='June', mix={'bf_emma': .6, 'bf_isabella': .4}, speed=.88, pitch=0, treatment='radio'),
    'elias':      dict(name='Elias', mix={'bm_lewis': .6, 'bm_george': .4}, speed=.9, pitch=0, treatment='tape'),
    'pell':       dict(name='Mr. Pell', mix={'bm_george': .8, 'am_onyx': .2}, speed=.85, pitch=-2, treatment='dry'),
    'silas':      dict(name='Silas', mix={'bm_fable': 1}, speed=.76, pitch=-.5, treatment='cellar', whisper=.22),
    'crowe':      dict(name='Captain Crowe', mix={'bm_daniel': 1}, speed=.75, pitch=-5, treatment='deep'),
    'annie':      dict(name='Annie', mix={'bf_lily': 1}, speed=.9, pitch=2.6, treatment='drip'),
    'passenger':  dict(name='The Passenger', mix={'bm_lewis': 1}, speed=.9, pitch=0, treatment='clean'),
    'keeper':     dict(name='Your voice', mix={'bm_lewis': .5, 'bm_fable': .5}, speed=.95, pitch=0, treatment='copyradio'),
    'captain_a':  dict(name='Ship', mix={'am_michael': 1}, speed=1, pitch=-1, treatment='ship'),
    'captain_b':  dict(name='Ship', mix={'bm_daniel': 1}, speed=1, pitch=-.5, treatment='ship'),
    'captain_c':  dict(name='Ship', mix={'bf_emma': 1}, speed=1, pitch=-1, treatment='ship'),
    'fake':       dict(name='Ship', mix={'bm_lewis': .5, 'am_michael': .5}, speed=.84, pitch=0, treatment='fakeship'),
    'survivor':   dict(name='Survivor', mix={'bm_fable': 1}, speed=1, pitch=.5, treatment='shiver', shake=.55),
    'newkeeper':  dict(name='Someone upstairs', mix={'bf_isabella': 1}, speed=.95, pitch=0, treatment='floor'),
    'castaway':   dict(name='Someone at the door', mix={'am_michael': .6, 'bm_fable': .4}, speed=1.02, pitch=.5, treatment='door', shake=.5),
    'castaway_f': dict(name='Someone at the door', mix={'bf_alice': .7, 'bf_emma': .3}, speed=1.02, pitch=0, treatment='door', shake=.5),
    'whisperer':  dict(name='The body', mix={'bm_daniel': .5, 'am_eric': .5}, speed=.72, pitch=-1, treatment='close', whisper=.85),
    'whisperer_f':dict(name='The body', mix={'bf_isabella': 1}, speed=.72, pitch=-1, treatment='close', whisper=.85),
    'joss':       dict(name='Joss', mix={'bm_fable': .5, 'am_liam': .5}, speed=.85, pitch=-.5, treatment='close', whisper=.3),
    'dead_a':     dict(name='The dead', mix={'bm_george': .5, 'am_adam': .5}, speed=.74, pitch=-2, treatment='hollow', whisper=.38),
    'dead_b':     dict(name='The dead', mix={'bf_alice': 1}, speed=.74, pitch=-1, treatment='hollow', whisper=.38),
    'dead_c':     dict(name='The dead', mix={'am_puck': .5, 'bm_lewis': .5}, speed=.78, pitch=-1, treatment='hollow', whisper=.38),
    'tangle':     dict(name='Five men', mix={'bm_george': 1}, speed=.85, pitch=-1, treatment='hollow', whisper=.35),
    'nell':       dict(name='Nell Ward', mix={'bf_alice': .6, 'bf_lily': .4}, speed=.86, pitch=-.5, treatment='page'),
    'dunmore':    dict(name='R. Dunmore', mix={'bm_george': .5, 'am_fenrir': .5}, speed=.88, pitch=-1, treatment='page'),
    'voll':       dict(name='A. Voll', mix={'bm_lewis': .6, 'am_echo': .4}, speed=.9, pitch=0, treatment='page'),
    'board':      dict(name='Lights Board', mix={'bm_daniel': .7, 'bm_george': .3}, speed=.98, pitch=0, treatment='page'),
}

LINES = []
def L(id, text, night=0, when='', speaker=None, pack=None, **set_):
    """Add one line. `when` says where it is used. `speaker` defaults to the first word of the id."""
    LINES.append(dict(id=id, text=text, night=night, when=when, speaker=speaker or id.split('.')[0], pack=pack, set=set_))

# ------------------------------------------------------------------ the opening (night 0)
L('pell.open.count', '[s0.85]One... [0.5] two.', when='opening 0:00, black screen, under his breath', whisper=.35)
L('pell.open.light', "I don't get off. [0.5] Light's out. [0.35] That wants fixing first.", when='opening 0:15')
L('pell.open.coat', "Coat's on the hook. [0.3] Wear it. [0.3] They look for it.", when='opening 0:45, at the dock head')
L('june.open.hello', "There you are. [0.3] I thought the set had gone. [0.4] June Hallam. I do the list.", when='opening 2:45, lamp just lit')
L('june.open.beam1', "You've a ship to the east of you, not far off. [0.3] Turn the lamp by its wheel, and put the light just ahead of her.", when='opening, practice ship')
L('june.open.beam2', "Ahead of her, dear. Not on her. [0.3] She follows it.", when='opening, beam is on the ship itself')
L('june.open.beam3', "Past each buoy, and hold. [0.3] Ten seconds is plenty.", when='opening, first buoy')
L('june.open.done', "There. She's clear of the Teeth. [0.3] You've done this before.", when='opening, practice ship guided')
L('june.open.climber', "What's that on your wall? [0.4] Put the light on it. Hold it there till it lets go.", when='opening 3:45')
L('june.open.good', "Three seconds. [0.3] That's all it ever takes.", when='opening, Climber gone')
L('june.open.bell', "Keeper? [0.7] I didn't ring anything.", when='opening 4:30, the bell')

# ------------------------------------------------------------------ June, night 1
L('june.n1.greeting', "Good evening, Black Rock. [0.3] A quiet list tonight. [0.3] Keep them off the Teeth and I'll keep you company.", 1, '0:00')
L('june.n1.list', "Two for you. [0.3] The Ardent Star, about eleven. [0.3] The Kittiwake, after four. [0.4] That's all I have.", 1, 'ship list')
L('june.n1.forecast', "Wind south-west, nine, rising. [0.3] Oh, it's a wicked one.", 1, 'forecast. It is flat calm')
L('june.n1.checks', "Three things before you light anybody in. [0.3] Is she on my list. [0.3] Are her lights right, green on your left when she's coming at you. [0.3] And when she sounds her horn, does it come back.", 1, '1:00, teaches the checks')
L('june.n1.ship1', "Here's your first. [0.3] Have a good look at her before you trust her.", 1, '1:00')
L('june.n1.bell1', "That's the beach bell. Somebody's come in. [0.4] You've ninety seconds before the sea wants them back.", 1, '2:00')
L('june.n1.body', "Turn them over. Eyes, mirror, pulse. [0.3] If nothing answers, put them in the boathouse. [0.3] Somebody ought to.", 1, '2:10')
L('june.n1.cellar', "Three knocks? [0.4] No, dear. The cellar's vacant. [0.3] It says so on the form.", 1, '3:30')
L('june.n1.push', "Something's on your wall. [0.3] I can hear it through the set.", 1, '5:30')
L('june.n1.ship2', "That'll be the Kittiwake. She's late. [0.3] They're all late.", 1, '6:15')
L('june.n1.lull', "I like this hour. [0.4] Nobody wants anything.", 1, 'quiet, after the push')
L('june.n1.island', "There's no island on your north side, dear.", 1, 'asked about the island, any night')
L('june.n1.signoff', "That's your morning, Black Rock. [0.3] Same time tonight.", 1, '9:50')
L('june.n1.re.a', "Good evening. [0.3] You've a nice clear voice. I'll know it again.", 1, 'answer to reply.n1.a')
L('june.n1.re.b', "June Hallam. I do the list. [0.3] I've always done the list.", 1, 'answer to reply.n1.b')
L('june.n1.re.c', "Mr. Thorne's gone down for a bit. [0.4] He said to look after you.", 1, 'answer to reply.n1.c')

# ------------------------------------------------------------------ June, night 2
L('june.n2.greeting', "I count more than are on my list. [0.4] You'll have to trust your ears.", 2, '0:00')
L('june.n2.list', "The Margaret Ross, about eleven. [0.3] The {Solan|Sohlan}, five o'clock or near it. [0.5] If anyone else calls, I didn't send them.", 2, 'ship list')
L('june.n2.forecast', "Visibility good. Wind westerly, five. [0.3] You'll see for miles.", 2, 'forecast. It is thick fog')
L('june.n2.horn', "Pump the horn, and pull. [0.3] If there's a ship there, it comes back to you. [0.4] If nothing comes back, there's nothing there.", 2, '1:15')
L('june.n2.ship1', "That's the Margaret Ross. [0.3] You'll not see her. [0.3] You'll hear him complaining.", 2, '1:20')
L('june.n2.voice', "I do like a voice at night. [0.4] Everyone here has gone so quiet.", 2, 'quiet')
L('june.n2.fakein', "Who was that? [0.4] I had nobody down for that. [0.5] Keeper, who did you just bring in?", 2, 'the fake was lit home')
L('june.n2.fakeout', "Good. [0.3] I didn't care for his voice.", 2, 'the fake was refused')
L('june.n2.door', "Is that your door? [0.5] I shouldn't think anyone's calling. You're forty-six miles out.", 2, 'the Passenger knocks')
L('june.n2.fuses', "Your lamp. [0.3] Keeper, somebody's at your fuses.", 2, 'the Passenger is in the service room', speed=.98)
L('june.n2.breath', "Listen. [1.4] No. [0.3] I thought that was my end.", 2, '8:25, after the voices breathe in')
L('june.n2.ship2', "Five o'clock. That's the {Solan|Sohlan}, or somebody who knows her name.", 2, '7:00')
L('june.n2.signoff', "Fog's lifting. [0.3] I'd leave the windows shut, all the same.", 2, '9:50')
L('june.n2.re.a', "I stopped at twelve.", 2, 'answer to reply.n2.a')
L('june.n2.re.b', "Good. [0.5] So is somebody else.", 2, 'answer to reply.n2.b')

# ------------------------------------------------------------------ June, night 3
L('june.n3.greeting', "Evening, Black Rock. [0.3] You sound a long way down tonight.", 3, '0:00')
L('june.n3.list', "The Corran, quarter past eleven. [0.3] And the Dunlin, six in the morning. [0.4] If she's still coming.", 3, 'ship list. The Dunlin that calls at 8:00 is a fake using her name')
L('june.n3.forecast', "Flat calm and clear. Stars out. [0.3] You've drawn a nice one.", 3, 'forecast. It is a storm')
L('june.n3.feet', "My feet are wet again. [0.5] Isn't that silly.", 3, 'before the truth')
L('june.n3.flood', "I can hear water. [0.6] Is that yours, or mine?", 3, '1:10, the cellar well floods')
L('june.n3.eye', "It's stopped. [0.4] Go down now, while it's stopped. [0.5] I don't know how I know that.", 3, '4:00')
L('june.n3.ten', "The bell won't leave off. How many is it? [0.6] No. [0.3] Don't tell me the number.", 3, '4:20')
L('june.n3.wind', "Here it comes again. [0.3] Come in, dear. [0.3] Leave the rest.", 3, '6:50')
L('june.n3.stairs', "There's something on your stairs. [0.4] There's a few of them, and they can't agree.", 3, '7:15')
L('june.n3.dunlin', "That's the Dunlin's name. [0.5] I couldn't tell you if that's the Dunlin.", 3, '8:00')
L('june.n3.marigold', "[q0.35]Black Rock, this is Marigold. [0.6] We can't see your light. [0.5][q0.55] Keeper, please. [0.7][q0.35] There are forty-one of us.", 3, '9:00')
L('june.n3.truth', "[w0.35]...Oh. [1.6][w0.1][q0.3] Then who have I been talking to all these years?", 3, '9:20, answer to reply.n3.a')
L('june.n3.coming', "[q0.3]Thank you. [0.5] I'll tell them. [0.4] I'll tell them you said.", 3, 'answer to reply.n3.b')
L('june.n3.silence', "Keeper? [1.2] No. Never mind. [0.3] I expect you're busy.", 3, 'no reply given')
L('june.n3.signoff', "That's your morning, Black Rock. [0.6] The sea is flat. [0.8] I'm still here.", 3, '9:50')
L('june.n3.stay', "I'll stay on, if it's all the same to you. [0.6] I don't know how to get off.", 3, '9:45, after the truth')

# ------------------------------------------------------------------ June, night 4
L('june.n4.low', "At dead low water it lies heavy. [0.4] Four minutes, Elias said. Not five. [0.6] Turn it off.", 4, '2:45')
L('june.n4.rowing', "I can hear you rowing. [0.7] You're right above me.", 4, '3:10, rowing out. Apart from the 2:45 line the radio is dead silent tonight')
L('june.n4.bell', "That's your beach bell. [0.3] I know you can't. [0.4] I'm only telling you.", 4, '5:00')
L('june.n4.relit', "There you are. [0.4] I saw it come on. [0.5][q0.25] I actually saw it.", 4, '6:45')
L('june.n4.list', "One ship. The Hester Grey, quarter to six. [0.4] I'm sorry it's the same time as the bell.", 4, 'ship list, given at 7:15')
L('june.n4.signoff', "One more night, isn't it. [0.5] I've stopped pretending I don't know the date.", 4, '9:50')
L('june.n4.re.a', "I know. [0.3] Mind the step when you come aboard. [0.4] It's further down than it was.", 4, 'answer to reply.n4.a')
L('june.n4.re.b', "I don't know, dear. [0.5] Nobody's ever rung in to say.", 4, 'answer to reply.n4.b')

# ------------------------------------------------------------------ June, night 5 and the endings
L('june.n5.greeting', "No ships tonight, dear. [0.7] Just ours.", 5, '0:00. This is also the ship list')
L('june.n5.ship', "There she is. Every light on. [0.5] I'm the third porthole from the back. [0.5] I'm waving.", 5, '2:00')
L('june.n5.readfirst', "These are the ones you brought in. [0.4] I'll read them slowly. [0.3] They like to hear it.", 5, 'before the names')
L('june.n5.readlast', "That's all of them you had time for.", 5, 'after the names')
L('june.n5.nolist', "I don't have a list, dear. [0.5] Nobody gave me one.", 5, 'no names were written')
L('june.n5.door', "That's the Captain at your door. [0.4] He always did knock.", 5, '5:00')
L('june.n5.eye', "[q0.3]Don't look north. [0.4] Please. [0.4] Look at the lamp. Just look at the lamp.", 5, '9:00')
L('june.n5.re.a', "I'd like to. [0.5] I'll have to finish the list first.", 5, 'answer to reply.n5.a')
L('june.n5.re.b', "I was never going anywhere.", 5, 'answer to reply.n5.b')
L('june.end1.morning', "Good morning, Black Rock. [0.5] You'll be staying, then.", 5, 'Ending 1')
L('june.end2.calling', "Ring her bell, and I'll read. [0.4] Slowly, now. [0.3] They've waited.", 5, 'Ending 2, the roll begins')
L('june.end2.last', "[q0.2]That's the last one. [0.8] I've run out of list.", 5, 'Ending 2, the roll is done')
L('june.end2.signoff', "All accounted for. [0.8] Good night, Black Rock.", 5, 'secret Roll Call ending', treatment='roomradio')

# ------------------------------------------------------------------ June, the names (Night 5 and Ending 2). n is the number in the Book
NAMES = ['Edmund Crowe', 'Harold Finch', 'Owen {Pugh|Pew}', 'June Hallam', 'Magnus Reid', 'Colin Baptiste', 'Wat Skerry', 'Amos Lyle', 'Teddy Marsh', 'Peter Voss', 'Leonard Quill', 'Maud Ellery',
    'Joss Tarrant', 'Billy Orme', 'Frank Deeley', '{Ivo|Eevo} Kessel', 'Sid Garrow', 'Noel {Achter|Akter}', 'Arthur Penhale', 'Davy Croft', 'Bernard Moyle', 'Patrick Tully', 'Gus Lind', 'Raymond Sato', 'Hugh Pell', 'Clement Rudd',
    'Annie Crowe', 'Doctor Evelyn Sarn', 'Bridget Lowe', 'The Reverend Thomas Ainslie', 'Constance Vane', 'Dorothy Vane', 'Cyril Botham', 'Anton {Weiss|Vice}', 'Lewis Holt', 'Martin Holt', 'Professor Alaric Stroud', 'Gilbert Nash', 'Ned Farrow', 'Ida Brandt', 'Callum Reeve']
for i, n in enumerate(NAMES, 1):
    t = n + '.'
    if i == 4: t = 'June Hallam. [0.9] Oh. [0.3] That one\'s me.'
    L(f'june.name.{i:02d}', t, 5, f'the roll, number {i} in the Book', pack='june_names', speed=.8)

# ------------------------------------------------------------------ June, things that can happen on any night
L('june.sys.dim', "You've gone dim, dear. [0.3] Is everything all right up there?", 0, 'light under 60%')
L('june.sys.dark', "[q0.3]I can't see your light. [0.4] Black Rock, I can't see your light.", 0, 'light at 0%')
L('june.sys.back', "There. [0.3] That's better.", 0, 'light back over 60%')
L('june.sys.fuel', "You'll want to look at your fuel.", 0, 'fuel under 10 litres')
L('june.sys.gen', "Your engine's missing a beat. I can hear it on the line.", 0, 'generator fault')
L('june.sys.guided1', "She's past the Teeth. Well done.", 0, 'real ship guided')
L('june.sys.guided2', "Clear water. [0.3] She says thank you. [0.3] She didn't, but she meant to.", 0, 'real ship guided')
L('june.sys.guided3', "That's one more who'll see the morning.", 0, 'real ship guided')
L('june.sys.wrecked', "She's stopped answering. [0.7] I'll leave the line open.", 0, 'real ship lost')
L('june.sys.refused', "Nothing there now. [0.4] Nothing there before, I shouldn't think.", 0, 'fake refused')
L('june.sys.fakein', "That one wasn't mine, dear.", 0, 'fake lit home, any night')
L('june.sys.bell1', "There's your bell.", 0, 'beach bell')
L('june.sys.bell2', "Bell again. [0.3] I'm sorry.", 0, 'beach bell')
L('june.sys.bell3', "Beach bell, dear. [0.3] I've started the clock.", 0, 'beach bell')
L('june.sys.rescued', "You were gone a good while. [0.5] I kept the line open.", 0, 'after the rope rescue')
L('june.sys.tide', "Your tide's turning. [0.3] Come up out of there.", 0, 'the pipe whistles', speed=.98)
L('june.sys.strike', "That hit you. I heard it hit you. [0.5] Get your engine going.", 0, 'lightning strikes the tower', speed=.98)

# the one question a night. Player's words are question.*; these are the ten answers
L('june.answer.1', "At my desk. Where else would I be. [0.4] It's a bit damp, but you get used to it.", 0, 'Where are you, June?')
L('june.answer.2', "There's always someone on watch. [0.4] They don't say much, lately.", 0, 'Are you on your own out there?')
L('june.answer.3', "Eleven minutes past two. [0.6] It's been a long shift.", 0, 'What time do you have?')
L('june.answer.4', "Mr. Thorne. Lovely manners. [0.4] He asked me the date once, and after that he stopped asking me things.", 0, 'Who was here before me?')
L('june.answer.5', "He's on nights, same as me. I wish he'd get some sleep. [0.7] No. [0.3] No, I don't wish that.", 0, 'Do you know Silas Ward?')
L('june.answer.6', "Gannet Light. Pretty, isn't it. [0.5] Only I've a note here that says it came down.", 0, 'What is the light to the north?')
L('june.answer.7', "I only know what's on the form, dear. [0.3] And the form says vacant.", 0, "What's in the cellar?")
L('june.answer.8', "Forty on the list. Forty-one plates at supper. [0.5] I never did get to the bottom of that.", 0, 'How many are aboard your ship?')
L('june.answer.9', "I have been sending. [0.4] I'll keep sending. [0.5] It's what I'm here for.", 0, 'Can you send for help?')
L('june.answer.10', "Morris? He's seventeen. He comes down to hear me read the football. [0.6] Is he keeping well?", 0, 'Do you know Mr. Pell?')
L('june.ship.yes', "Yes, I have her. She's one of mine.", 0, 'asked about a ship that is on the list')
L('june.ship.no', "No. [0.3] There's nobody of that name on my list.", 0, 'asked about a ship that is not on the list')
L('june.ship.unsure', "That's a name I have. [0.5] I couldn't swear to the ship.", 0, 'asked about a fake that uses a listed name (from Night 3)')

# Endless Mode: build a list from the greeting, ship names and the close
L('june.endless.hello1', "Good evening, Black Rock. [0.3] Still there. [0.3] So am I.", 6, 'Endless, start of a night')
L('june.endless.hello2', "Evening, keeper. [0.3] I've lost count of these. [0.3] Have you?", 6, 'Endless, start of a night')
L('june.endless.hello3', "Black Rock. [0.4] You don't sound as if you've slept.", 6, 'Endless, start of a night')
L('june.endless.list', "For you, tonight.", 6, 'Endless, before ship names')
L('june.endless.close', "And that's the list.", 6, 'Endless, after ship names')
L('june.endless.none', "Nobody down for tonight. [0.4] You'll get callers all the same.", 6, 'Endless, no real ships')
L('june.endless.forecast1', "Wind light, and falling. [0.3] A gentle night for it.", 6, 'Endless forecast, always wrong')
L('june.endless.forecast2', "South-west nine. [0.4] It's always south-west nine.", 6, 'Endless forecast, always wrong')
L('june.hum', '(humming)', 3, 'five slow notes, the accordion tune', special='hum')

# ------------------------------------------------------------------ the twelve real ships (js/audio/voice-ships.js says when and how)
SHIPS = [  # slug, name, captain's voice, what she is, night, game hour, spoken name
    ('provider', 'Provider', 'a', 'trawler', 0, None, 'Provider'),
    ('ardent', 'Ardent Star', 'b', 'coaster', 1, 1.0, 'Ardent Star'),
    ('kittiwake', 'Kittiwake', 'c', 'fishing boat', 1, 6.25, 'Kittiwake'),
    ('margaret', 'Margaret Ross', 'a', 'freighter', 2, 1.0, 'Margaret Ross'),
    ('solan', 'Solan', 'b', 'trawler', 2, 7.0, 'Sohlan'),
    ('corran', 'Corran', 'c', 'ferry', 3, 1.25, 'Corran'),
    ('dunlin', 'Dunlin', 'a', 'coaster', 6, None, 'Dunlin'),
    ('hester', 'Hester Grey', 'b', 'tanker', 4, 7.75, 'Hester Grey'),
    ('venture', 'Northern Venture', 'a', 'supply ship', 6, None, 'Northern Venture'),
    ('sula', 'Sula Bay', 'c', 'survey ship', 6, None, 'Soola Bay'),
    ('jeannie', 'Jeannie Muir', 'b', 'trawler', 6, None, 'Jeannie Muir'),
    ('wilhelmina', 'Wilhelmina', 'a', 'freighter', 6, None, 'Wilhelmina'),
]
HAILS = ["Black Rock, this is the %s. We're coming past you.", "Black Rock, %s here. Inbound, and behind my time.", "This is the %s, Black Rock. Show me where the rocks are."]
for k, (slug, name, cap, kind, night, h, say) in enumerate(SHIPS):
    shown = name if name == say else '{%s|%s}' % (name, say)
    L(f'ship.{slug}.hail', HAILS[k % 3] % shown, night, f'{name}, {kind}, calling in', speaker='captain_' + cap, pack='ships')
    L(f'june.list.{slug}', f'The {shown}.', 6, 'one name for a built list', pack='june_any')
GRUMPY = ["You're late with that light, Black Rock. I've a crew here who'd like to see breakfast.", "I can see it. I can see it. [0.2] Hold it still.", "Nineteen hours on my feet, and now I'm steering by a torch. [0.2] Get on with it.",
    "If I lose paint on those rocks, I'm sending you the bill.", "Is there a person up there, or does it do that by itself?", "Your light's filthy. [0.2] When did you last clean that glass?"]
for c in 'abc':
    for i, t in enumerate(GRUMPY, 1): L(f'captain.{c}.grumpy{i}', t, 0, 'a real captain complains' + (', best when the glass is dirty' if i == 6 else ''), speaker='captain_' + c, pack='ships')
    L(f'captain.{c}.clear', "Right. That's us clear. [0.2] Good night to you.", 0, 'guided past the last buoy', speaker='captain_' + c, pack='ships')
    L(f'captain.{c}.lost', "Where's the light gone? [0.2] Black Rock, where's the light gone?", 0, 'the beam has left her', speaker='captain_' + c, pack='ships', speed=1.1)
    L(f'captain.{c}.struck', "We're touching. [0.25] We're touching bottom.", 0, 'on the Teeth', speaker='captain_' + c, pack='ships', speed=1.1)

# fakes. Pleasant, in no hurry, and they all come round to the light
L('fake.n2.off', "Black Rock, [0.3] is your light off yet?", 2, '2:30, the first fake')
L('fake.1', "Good evening. Lovely night for it. [0.5] We were only wondering how long you'll be keeping the light on.", 0, 'fake ship talks')
L('fake.2', "No complaints here, Black Rock. None at all. Everybody's very comfortable. [0.5] Is it just the one lamp you have?", 0, 'fake ship talks')
L('fake.3', "You sound tired, keeper. We could come back when it's dark. [0.6] When is it dark?", 0, 'fake ship talks')
L('fake.4', "We know the way in. We've always known the way in. [0.5] You needn't light us. [0.5] You needn't light anything.", 0, 'fake ship talks')
L('fake.5', "All well aboard, thank you. [0.4] Would you turn the light a little to the left. [0.6] A little more. [0.7] A little more.", 0, 'fake ship talks')
L('fake.6', "It's only that it hurts to look at. [0.5] You understand. [0.5] Would you mind the light?", 0, 'fake ship talks')
L('fake.hail.isobel', "Black Rock, this is the Fair Isobel. We're all quite well.", 2, 'fake name, not on any list')
L('fake.hail.return', "Good evening, Black Rock. This is the Good Return.", 0, 'fake name, not on any list')
L('fake.hail.marygold', "Black Rock, this is the Mary Gold. [0.4] You'll have heard of us.", 0, 'fake name, not on any list')
L('fake.hail.dunlin', "Black Rock, this is the Dunlin. I believe you have us on your list.", 3, '8:00, a listed name and the wrong ship')

# ------------------------------------------------------------------ Annie
L('annie.n1.dad', "Have you seen my dad? [0.6] He's very tall.", 1, '4:00, end of the dock')
L('annie.n1.re.a', "He's got a hat with a badge on. [0.4] He said wait by the boats.", 1, 'answer to reply.annie.a')
L('annie.n1.re.b', "I did come in. [0.5] Then I went back for him.", 1, 'answer to reply.annie.b')
L('annie.hook', "That one's my hook.", 0, 'touching the small coat hook')
L('annie.n2.coat', "Dad said find the yellow coat.", 2, 'on the stairs below you')
L('annie.n3.window', "You're not him. [0.6] You're the coat, though.", 3, 'kitchen window')
L('annie.n4.bed', "That's my bed. Nobody's slept in it. [0.4] I checked.", 4, 'last cabin of the wreck')
L('annie.n4.why', "Dad said the keeper wears it so people in the water can see someone is coming.", 4, 'the wreck, looking at your coat')
L('annie.n5.step', "He's coming now. [0.4] He's slow on stairs.", 5, 'front step')
L('annie.button', "He said hold on. [0.7] So I held on.", 0, 'you give her the button')
L('annie.end2.tall', "You're very tall.", 5, 'Ending 2, she sees the Captain')

# ------------------------------------------------------------------ Pell
L('pell.dawn.coin', "Coin first.", 0, 'opening the shop')
L('pell.dawn.face', "Don't tell me its face.", 0, 'you talk about a body')
L('pell.dawn.one', "One.", 0, 'he counts you, dawns 1 to 3')
L('pell.dawn.onetwo', "One. [1.1] Two.", 4, 'he counts you, dawn 4. He will not say it again')
L('pell.dawn.still', "You're still here, then.", 1, 'dawn 1')
L('pell.dawn.damp', "It's all damp. [0.3] Price is the same.", 0, 'shop open')
L('pell.dawn.works', "It works. [0.3] I'd not ask it twice.", 0, 'buying a weapon')
L('pell.dawn.short', "That's not enough. [0.3] You know it's not.", 0, 'not enough money')
L('pell.dawn.coat', "That one's spoken for.", 0, 'the small yellow coat')
L('pell.dawn.key', "Found it. [0.4] Same place I find everything.", 0, 'your own front door key')
L('pell.dawn.tuesday', "That's a good can. Full. [0.5] Somebody filled it on a Tuesday. [0.4] Take it, will you.", 0, 'the Jar of Tuesday')
L('pell.dawn.miscount', "You've counted wrong. [0.3] Count again. I can wait till the sun's up.", 0, 'wrong number in the book')
L('pell.dawn.leave', "Sun's up. [0.3] That's me.", 0, 'casting off')
L('pell.dawn2.fog', "Came out by the smell of your stove. [0.4] There were others rowing.", 2, 'dawn 2')
L('pell.dawn3.june', "She used to read me the football.", 3, '10:00, he will not look at you')
L('pell.dawn4.can', "That's all there is. [0.4] There's more out there, if you've the stomach.", 4, 'the evening of Night 4, he points at the wreck')
L('pell.hugh', "[q0.3]Hugh. [1.5][q0.15] Half, today. Everything. [0.5] Don't thank me.", 0, 'you logged his brother')
L('pell.hugh.dock', "That's as far as I go.", 0, 'next dawn, one foot on the dock')
L('pell.oil', "I was seventeen. [0.5] It was only oil.", 4, 'dawn 4, if Hugh is logged')
L('pell.end1.contract', "Same as the last one. [0.4] Sign at the bottom.", 5, 'Ending 1')
L('pell.end2.empty', "There's nobody in the water. [0.9][q0.2] Sixty years. There's nobody in the water.", 5, 'Ending 2, dawn')
L('pell.end3.one', "One. [1.2] Just the one, then.", 5, 'Ending 3, last shot')

# ------------------------------------------------------------------ Silas
L('silas.goodnight', "Good night.", 0, 'through the trapdoor, when you knock back', treatment='trapdoor')
L('silas.n4.stairs', "No, no. Leave it on. [0.8] I've only forgotten how to look at it.", 4, '6:45, on the stairs')
L('silas.n4.hear', "Is it still on? [0.7] Don't tell me. [0.6] I can hear it.", 4, 'after 6:45')
L('silas.n4.sleep', "You sleep. [0.5] I'll do it. [0.6] I'm very good at it.", 4, 'if you stand still too long')
L('silas.n4.chain', "I laid your chain out tidy. [0.6] I didn't like to leave it in a heap.", 4, 'by the open trapdoor')
L('silas.n4.eleven', "Eleven minutes. [0.9] I only closed them for eleven minutes.", 4, 'asked about 1962')
L('silas.n4.roll', "Ring her bell and call the roll. [0.7] They only ever wanted calling in.", 4, '9:30')
L('silas.n4.re.a', "Ward. [0.5] Silas Ward. [0.6] I had the light before. I have it still, some of the time.", 4, 'answer to reply.silas.a')
L('silas.n4.re.b', "What year is it? [0.8] No. Don't. [0.6] I've kept count on the wall, and I like my number.", 4, 'answer to reply.silas.b')
L('silas.oneofus1', "One of us has to be awake. [0.7] That's all it ever was.", 5, 'the bunk room scratch, said aloud')
L('silas.oneofus2', "One of us. [0.5] Not both. [0.6] I'd never ask for both.", 5, 'later the same night')
L('silas.n5.table', "Your mug's gone cold. [0.7] He'll not be coming up to fill it, then.", 5, '0:00, kitchen table')
L('silas.n5.sheets', "They're only getting up. [0.6] You'd want to get up.", 5, '0:45, the boathouse')
L('silas.n5.enough', "They know you. You asked their names. [0.7] When he knocks, lift the bar.", 5, '4:30, 10 or more laid to rest and the clapper found')
L('silas.n5.warn', "They'll not trust a keeper who never asked.", 5, '4:30, fewer than 10 laid to rest')
L('silas.n5.turning', "Put it on. [0.3] Put it on. [0.4] It's turning over.", 5, 'light at 0', speed=.92)
L('silas.n5.sit', "If they came in, I could sit down. [0.8] I've not sat down properly since the Tuesday.", 5, 'quiet, before 5:00')
L('silas.end1.chain', "I don't mind the chain. [0.6] You'll not mind it either.", 5, 'Ending 1')

# ------------------------------------------------------------------ Captain Crowe
L('crowe.keeper', "Keeper.", 5, 'any floor')
L('crowe.n5.door', "Keeper. [1.0] I can see your light. [0.9] Why can I never reach it?", 5, '5:00, at the front door')
L('crowe.forty', "I had forty souls aboard. [0.9] One was my daughter.", 5, 'on the stairs')
L('crowe.break', "Then I will come up.", 5, '6:00, the door breaks')
L('crowe.stairs', "I brought them to the door. [0.9] You held the door.", 5, 'on the stairs')
L('crowe.lamp', "I only want to see it close.", 5, '8:30, the lamp room')
L('crowe.end1', "You did keep it on, then.", 5, 'Ending 1')
L('crowe.end2.in', "They are cold. [0.8] That is all they are.", 5, 'Ending 2, under the lintel, hat off')
L('crowe.end2.coat', "You found the coat, then.", 5, 'Ending 2, to Annie')
L('crowe.end2.here', "Here.", 5, 'Ending 2, his own name is read')

# ------------------------------------------------------------------ the Passenger, castaways, the Survivor
L('passenger.n2.knock', "Dreadful evening. [0.5] Might I come up and see the lamp?", 2, '3:10, at the door')
L('passenger.n2.wet', "I'm afraid I've been in the water again. [0.5] Might I come up and see the lamp?", 2, '5:30, if you refused his ship')
L('passenger.n2.cellar', "You should let him out. [0.8] No. [0.4] You shouldn't.", 2, '3:30, as the cellar knocks')
L('passenger.ship', "The Patience. [0.5] The same as you.", 2, 'asked for his ship. He always says yours')
L('passenger.dry', "Am I not? [0.5] How careless of me.", 2, 'asked why he is not wet')
L('passenger.wait', "I don't mind waiting. [0.5] I've been waiting quite comfortably.", 2, 'left standing')
L('passenger.away', "Of course. [0.5] Another evening.", 2, 'turned away')
L('passenger.thanks', "Thank you. You're very kind. [0.5] I know the way.", 2, 'let in')
L('passenger.tired', "Aren't you tired?", 2, 'on the stairs, or through the slot')
L('passenger.fuse', "One at a time. [0.6] There's no hurry at all.", 2, 'at the fuse box')
L('passenger.caught', "Oh. [0.5] You were using that.", 2, 'the beam finds him')
L('castaway.1', "Please. Is someone there? [0.3] She rolled over. I've been in the water. [0.3] I can't feel my hands.", 3, 'a real castaway knocks')
L('castaway.1.ship', "The Bright Morning. Out of Mallaig. [0.3] There were four of us.", 3, 'asked for his ship')
L('castaway.1.in', "Thank you. [0.3] Thank you. [0.4] God, it's warm.", 3, 'let in')
L('castaway.2', "Hello? Hello, is there anyone in? [0.3] I saw the light. I've been swimming at the light.", 3, 'a real castaway knocks', speaker='castaway_f')
L('castaway.2.ship', "The Girl Kirsten. She's a creel boat. [0.3] Please. I'm so cold.", 3, 'asked for her ship', speaker='castaway_f')
L('castaway.2.in', "Thank you. [0.4] I won't be any trouble. I only want to sit by it.", 3, 'let in', speaker='castaway_f')
L('survivor.cough', '(coughing)', 4, 'the sign that he is alive', special='cough')
L('survivor.carry', "[b]Don't put me back. [0.4] Please. [0.3] Don't put me back in.", 4, 'carried up the path')
L('survivor.stove', "[b]Is that a stove? [0.6] I thought I'd died. [0.5] They were all so quiet.", 4, 'set down by the stove')
L('survivor.truth.1', "She comes at midnight, with every light on. [0.5][b] She isn't lost. [0.4] She knows exactly where you are.", 4, 'true: the ship comes at 2:00')
L('survivor.truth.2', "The ones you've laid out don't climb. [0.5][b] I was in with them. [0.4] They were asking each other who'd been fetched.", 4, 'true: each one laid to rest is one less')
L('survivor.truth.3', "The big one asks first. [0.4][c][0.3] He'll not break your door if you open it. [0.5] He always asks first.", 4, 'true: Crowe knocks at 5:00')
L('survivor.thanks', "I'll sit here. [0.4][b] I'll not get in your way.", 4, 'dawn 4')

# ------------------------------------------------------------------ the dead
L('whisperer.keeper', "Keeper.", 0, 'the Whisperer, once, then still', pack='dead')
L('whisperer.keeper.f', "Keeper.", 0, 'the Whisperer, a woman', speaker='whisperer_f', pack='dead')
L('joss.n5.hold', "Hold on.", 5, '3:40, his hand on your wrist', pack='dead')
L('dead.oneofus1', "One of us.", 0, 'outside the door, or from the fog', speaker='dead_a', pack='dead')
L('dead.oneofus2', "Is it one of us?", 0, 'outside the door, or from the fog', speaker='dead_b', pack='dead')
L('dead.oneofus3', "It's got the coat. [0.5] Is it one of us?", 0, 'outside the door, or from the fog', speaker='dead_c', pack='dead')
L('dead.here1', "Here.", 5, 'Ending 2, answering to a name', speaker='dead_a', pack='dead')
L('dead.here2', "Here.", 5, 'Ending 2, answering to a name', speaker='dead_b', pack='dead')
L('dead.here3', "Here.", 5, 'Ending 2, answering to a name', speaker='dead_c', pack='dead')
L('dead.here4', "Present.", 5, 'Ending 2, answering to a name', speaker='dead_a', pack='dead', pitch=1)
L('dead.warm', "It's warm in there.", 4, 'outside, while the lamp is off', speaker='dead_c', pack='dead')
L('dead.breath', '(hundreds of voices breathe in together)', 2, '8:20', speaker='dead_a', pack='dead', special='crowdbreath')
L('tangle.1', '(five voices) Left. No, up. Who has the rope?', 3, '7:15, coming up the stairs', pack='dead', special='tangle')
L('tangle.2', '(five voices) Mind my arm. That\'s my arm.', 3, 'wedged in the stairwell', pack='dead', special='tangle')
L('tangle.3', '(five voices) Is it lit? Is it still lit?', 3, 'near the lamp', pack='dead', special='tangle')
L('tangle.hum', '(five men humming, a note each)', 3, 'on the stairs, when they are not arguing: the accordion tune', pack='dead', special='tanglehum')
L('tangle.free', "That's me. [0.5] That's only me.", 3, 'one man is cut free', speaker='dead_c', pack='dead')
L('newkeeper.end1', "I'm told the cellar's vacant.", 5, 'Ending 1, heard through the floor', pack='dead')

# ------------------------------------------------------------------ Elias's tapes. level: how worn the tape is
L('elias.tape1', "Day one. [0.4] Elias Thorne, keeper. [0.5] Tower's sound. View's good. [0.3] Somebody left a cat. [0.6] I'm told the cellar's vacant, so I don't know why it's chained from the outside.", 1, 'kitchen drawer', worn=.1)
L('elias.tape2', "Day nineteen. [0.5] It knocks at ten past one. Three times. [0.6] I've started saying good night to it. [0.7] Last night it waited till I did.", 1, 'workshop paint tin', worn=.2)
L('elias.tape3', "June's forecast said gale nine. [0.3] Flat calm here. [0.6] I looked it up. Gale nine was right. [0.8] For the ninth of November, {1962|nineteen sixty-two}.", 2, 'radio room', worn=.32)
L('elias.tape4', "[s0.95]I didn't burn one tonight. I was tired. [0.5] I just watched him come up. [0.6] He got to the glass, and he put his hand on it, and he looked at the lamp. [0.5] Not at me. [0.7][q0.35][s0.88] He was crying. [0.7] You wouldn't think you could tell.", 2, 'bunk room pillow', worn=.45)
L('elias.tape5', "[w0.35][s0.9]Forty-one. [1.0][q0.25] I've been knocking the same forty-one people into the sea since August.", 3, 'watch room', worn=.58)
L('elias.tape6', "[w0.75][s0.94]The rock's warm. [0.5] The well breathes. [0.7] It isn't under us, it's what we're standing on. [0.7] And it can't reach. [0.5] That's why they come here. [0.5] It's the only place it can't scratch.", 3, 'service room', worn=.72, whisper=.75)
L('elias.tape7', "They only climb in the dark. [0.5] I thought that was when they were strong. [0.7] It's when they're frightened. [0.9] I've put the kettle on. [0.5] There's a diving suit in the boathouse. [0.6] Someone should go down and say sorry.", 4, 'in a dead hand, Night 4. Then a helmet screwed shut, then eleven seconds of breathing', worn=.3, special='tape7')

# ------------------------------------------------------------------ pages from the log. The player reads these; the sound is there for "read aloud"
L('page.silas1', "Third night. [0.5] Tank reads one quarter. [0.5] I filled it Tuesday. [0.8] I did fill it.", 0, 'Silas Ward, 9 Nov 1962', speaker='silas', pack='pages', treatment='page', whisper=.1, speed=.84)
L('page.silas2', "[q0.5]Eleven minutes. [0.9] I only closed them for eleven minutes.", 0, 'Silas, later, shaky', speaker='silas', pack='pages', treatment='page', whisper=.2, speed=.8)
L('page.dunmore', "Counted six in the boathouse. [0.6] Counted again. [0.7] I shan't count a third time.", 0, 'Keeper R. Dunmore, 1971', speaker='dunmore', pack='pages')
L('page.voll', "The lad in the stripes came back. Same arm out. [0.5] I put a blanket on him. [0.7] Morning, it was folded.", 0, 'Keeper A. Voll, 1988', speaker='voll', pack='pages')
L('page.board', "The occupant does not sleep and does not appear to age at the proper rate. [0.4] Recommend the door be secured and the post re-advertised.", 0, 'Lights Board memo, 1964', speaker='board', pack='pages')
L('page.elias', "They only climb in the dark.", 0, 'Elias, last page', speaker='elias', pack='pages', treatment='page')
L('page.nell', "He says if one of them is awake, it sleeps. [0.5] He has decided it will be him. [0.7] I could not make him come to bed.", 0, "Nell Ward's letter, cottage", speaker='nell', pack='pages')
L('page.joss', "Cook owes me four shillings. [0.6] Tell the little one I can swim. [0.4] I just said I couldn't so she would stay by me.", 0, "Joss's note, in his boot", speaker='joss', pack='pages', treatment='page', whisper=0, speed=.92)

# ------------------------------------------------------------------ the keeper. The player picks these words in silence.
# The recording is ONLY for when something copies your voice (radio left on, scare 28). Never play it as the player talking.
L('reply.n1.a', "Good evening, June.", 1, 'pick, 0:00')
L('reply.n1.b', "Who is this?", 1, 'pick, 0:00')
L('reply.n1.c', "Where's Elias?", 1, 'pick, 0:00')
L('reply.annie.a', "What does he look like?", 1, 'pick, 4:00')
L('reply.annie.b', "You shouldn't be out here.", 1, 'pick, 4:00')
L('reply.n2.a', "How many more?", 2, 'pick, 0:00')
L('reply.n2.b', "I'm listening.", 2, 'pick, 0:00')
L('reply.door.a', "Which ship are you from?", 2, 'pick, at the door slot')
L('reply.door.b', "Why aren't you wet?", 2, 'pick, at the door slot')
L('reply.door.c', "Go away.", 2, 'pick, at the door slot')
L('reply.door.d', "Come in.", 2, 'pick, at the door slot')
L('reply.n3.a', "It's {2022|twenty twenty-two}, June.", 3, 'pick, 9:20')
L('reply.n3.b', "I can hear you. Hold on.", 3, 'pick, 9:20')
L('reply.n4.a', "I'm going out for the fuel.", 4, 'pick, 2:45')
L('reply.n4.b', "What happens at five minutes?", 4, 'pick, 2:45')
L('reply.silas.a', "Who are you?", 4, 'pick, after 6:45')
L('reply.silas.b', "How long have you been down there?", 4, 'pick, after 6:45')
L('reply.n5.a', "Are you coming in, June?", 5, 'pick, 0:00')
L('reply.n5.b', "Stay on the line.", 5, 'pick, 0:00')
L('copy.help1', "[q0.2]Help me. [0.9] I'm down here. [0.7] I'm in the cellar.", 3, 'scare 28: your own voice calls from the cellar', treatment='copycellar')
L('copy.help2', "Hello? [1.0] It's only me. [0.8] You can open it.", 3, 'scare 28', treatment='copycellar')
L('copy.help3', "Help. [1.4] Help. [1.4] Help.", 3, 'scare 28, each one exactly the same', treatment='copycellar')
L('copy.radio', "Good evening, Black Rock. [0.6] Good evening. [0.5] Good evening, Black Rock.", 2, 'the radio was left on')
QUESTIONS = ["Where are you, June?", "Are you on your own out there?", "What time do you have?", "Who was here before me?", "Do you know Silas Ward?", "What is the light to the north?", "What's in the cellar?", "How many are aboard your ship?", "Can you send for help?", "Do you know Mr. Pell?"]
for i, q in enumerate(QUESTIONS, 1): L(f'question.{i}', q, 0, f'pick: one question a night, answered by june.answer.{i}')
L('question.ship', "Is that ship one of yours?", 0, 'pick: answered by june.ship.yes, .no or .unsure')

# Subtitles must not give away what the player has not worked out yet: who is at the door, which ship is a fake, whose voice is below.
NAMED = {**{f'passenger.{k}': 'Someone at the door' for k in ('n2.knock', 'n2.wet', 'n2.cellar', 'ship', 'dry', 'wait', 'away', 'thanks')}, 'passenger.tired': 'A kind voice',
    'annie.n1.dad': 'A child', 'annie.n1.re.a': 'A child', 'annie.n1.re.b': 'A child', 'silas.goodnight': 'The cellar', 'silas.n4.stairs': 'Someone on the stairs', 'crowe.n5.door': 'Someone at the door'}
SPEAKER_OF = {'reply': 'keeper', 'question': 'keeper', 'copy': 'keeper'}

def default_pack(l):
    """Which sprite file a line goes in. Lines used at the same time share a file, so little is loaded at once."""
    s, id, n = l['speaker'], l['id'], l['night']
    if s == 'june':
        if id.startswith('june.open') or n == 1: return 'june_n1'
        if n in (2, 3): return f'june_n{n}'
        if n in (4, 5): return 'june_n45'
        return 'june_any'
    if s == 'elias': return 'tapes_1' if n < 3 else 'tapes_2'
    if s == 'keeper': return 'keeper'
    if s in ('castaway', 'castaway_f', 'survivor'): return 'saved'
    return s

MARK = re.compile(r'\[[^\]]*\]')
def shown(t):
    t = re.sub(r'\{([^|}]*)\|[^}]*\}', r'\1', t); t = MARK.sub(' ', t)
    return re.sub(r'\s+([.,?!])', r'\1', re.sub(r'\s+', ' ', t)).strip()

def build():
    out, seen = [], set()
    for l in LINES:
        l['speaker'] = SPEAKER_OF.get(l['speaker'], l['speaker'])
        assert l['id'] not in seen, 'twice: ' + l['id']; seen.add(l['id'])
        c = CAST[l['speaker']]; s = dict(mix=c['mix'], speed=c['speed'], pitch=c['pitch'], treatment=c['treatment'])
        for k in ('whisper', 'shake'):
            if k in c: s[k] = c[k]
        s.update({k: v for k, v in l['set'].items() if k != 'name'})
        who = l['set'].get('name') or NAMED.get(l['id']) or c['name']
        out.append(dict(id=l['id'], speaker=l['speaker'], name=who, text=shown(l['text']), night=l['night'], when=l['when'], say=l['text'], settings=s, file=f"assets/audio/voices/{l['pack'] or default_pack(l)}.mp3", at=None, dur=None, cues=[], checked=False))
    return out

def save(rows, path=None):
    path = path or os.path.join(ROOT, 'voices.json'); tmp = path + '.tmp'
    with open(tmp, 'w') as f: f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]\n')
    os.replace(tmp, path)

def ships_js():
    rows = ',\n'.join('  ' + json.dumps(dict(id=s[0], name=s[1], captain=s[2], kind=s[3], night=s[4], h=s[5]), ensure_ascii=False) for s in SHIPS)
    return f'''// The twelve real ships, June's list for each night, and the fakes. Made by tools/voice/lines.py: edit it there.
// captain 'a' | 'b' | 'c' picks that ship's voice: say(`captain.${{captain}}.grumpy3`), .clear, .lost, .struck. Hail: say(`ship.${{id}}.hail`).
// night 0 = the practice ship in the opening, 6 = spare, for Endless Mode. h = game hours since 10 pm.
export const SHIPS = [
{rows},
];
export const LIST_LINE = {{ 1: 'june.n1.list', 2: 'june.n2.list', 3: 'june.n3.list', 4: 'june.n4.list', 5: 'june.n5.greeting' }};
export const ON_LIST = {{ 0: ['provider'], 1: ['ardent', 'kittiwake'], 2: ['margaret', 'solan'], 3: ['corran', 'dunlin'], 4: ['hester'], 5: [] }};
// The Night 3 fake uses a name that IS on the list. Only a subtle check gives it away.
export const FAKES = [{{ id: 'isobel', name: 'Fair Isobel', night: 2 }}, {{ id: 'dunlin', name: 'Dunlin', night: 3, listed: true }}, {{ id: 'return', name: 'Good Return', night: 6 }}, {{ id: 'marygold', name: 'Mary Gold', night: 6 }}];
// The five-note tune: [semitones above the first note, seconds]. June hums it in this key (first note 196 Hz). Everyone who plays it uses this.
export const TUNE = [[0, 1.2], [3, .9], [7, 1.2], [5, .9], [2, 2.3]], TUNE_HZ = 196;
'''

if __name__ == '__main__':
    rows = build(); path = os.path.join(ROOT, 'voices.json'); old = {}
    if os.path.exists(path): old = {r['id']: r for r in json.load(open(path))}
    for r in rows:
        o = old.get(r['id'])
        if o and o['say'] == r['say'] and o['settings'] == r['settings'] and o['file'] == r['file']: r.update({k: o[k] for k in ('at', 'dur', 'cues', 'checked', 'check') if k in o})
    save(rows); open(os.path.join(ROOT, 'js/audio/voice-ships.js'), 'w').write(ships_js())
    packs = sorted({r['file'] for r in rows}); print(len(rows), 'lines,', len(packs), 'files,', sum(len(r['text']) for r in rows), 'letters')
    if '-v' in sys.argv: print('\n'.join(packs))
