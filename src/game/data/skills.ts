// Two skills per weapon class. `move` is the presentation hook (see SkillDef).
// Levels to 20 (order 8.8): a stance's own move opens by the level the story brings a rider to the chapter that
// shows it (Whirlwind 2, Impaler's 6, Herder's and Falcon's 7), so nobody meets a lesson he cannot use; the rest
// rise with the levels.

import type { SkillDef } from '../contract.ts';

const list: SkillDef[] = [
  {
    id: 'sk_whirlwind', name: 'Steppe Whirlwind', weapon: 'sabre', move: 'whirlwind', unlockLevel: 2,
    cooldown: 8, staminaCost: 30, power: 1.6, icon: 'sabre',
    desc: 'Spin with the blade out, cutting everything around you. Keeps a pack at a blade\'s length.',
  },
  {
    id: 'sk_riposte', name: 'Falcon\'s Riposte', weapon: 'sabre', move: 'riposte', unlockLevel: 7,
    cooldown: 10, staminaCost: 25, power: 2.4, icon: 'sabre',
    desc: 'Dash through your enemy and cut as you pass. Strikes from behind count as backstabs.',
  },
  {
    id: 'sk_impale', name: 'Impale', weapon: 'spear', move: 'impale', unlockLevel: 6,
    cooldown: 9, staminaCost: 30, power: 2.2, icon: 'spear',
    desc: 'A driving lunge that pierces everything in a line. At the gallop it is a charge.',
  },
  {
    id: 'sk_sweep', name: 'Herder\'s Sweep', weapon: 'spear', move: 'sweep', unlockLevel: 7,
    cooldown: 11, staminaCost: 35, power: 1.5, icon: 'spear',
    desc: 'A wide arc of the shaft that knocks enemies back, as you would turn a stubborn flock.',
  },
  {
    id: 'sk_cleave', name: 'Mound-Breaker', weapon: 'axe', move: 'cleave', unlockLevel: 5,
    cooldown: 10, staminaCost: 35, power: 2.6, icon: 'axe',
    desc: 'An overhead slam that shakes the ground and staggers all nearby. Splits stone.',
  },
  {
    id: 'sk_warcry', name: 'Uran', weapon: 'axe', move: 'warcry', unlockLevel: 12,
    cooldown: 30, staminaCost: 20, power: 0, icon: 'horn',
    desc: 'Shout your clan\'s war cry: nearby enemies stagger, and your attack rises for a while.',
  },
  {
    id: 'sk_volley', name: 'Parthian Fan', weapon: 'bow', move: 'volley', unlockLevel: 3,
    cooldown: 7, staminaCost: 25, power: 0.9, icon: 'bow',
    desc: 'Three arrows loosed in a fan. Works best turned in the saddle, shooting behind you.',
  },
  {
    id: 'sk_piercing', name: 'Eagle\'s Eye', weapon: 'bow', move: 'piercing', unlockLevel: 9,
    cooldown: 12, staminaCost: 30, power: 3.0, icon: 'bow',
    desc: 'Hold your breath, draw to the ear, and loose one arrow through everything in its path.',
  },
  {
    id: 'sk_barrage', name: 'Hail of Darts', weapon: 'javelin', move: 'barrage', unlockLevel: 7,
    cooldown: 9, staminaCost: 30, power: 1.0, icon: 'javelin',
    desc: 'Three javelins thrown in quick succession, each from a different hand.',
  },
  {
    id: 'sk_thunder', name: 'Tengri\'s Spear', weapon: 'javelin', move: 'thunderspear', unlockLevel: 14,
    cooldown: 16, staminaCost: 45, power: 3.2, icon: 'javelin',
    desc: 'A heavy throw that lands like a thunderclap, hurling enemies off their feet.',
  },
];

export const SKILLS: Record<string, SkillDef> = Object.fromEntries(list.map((s) => [s.id, s]));
