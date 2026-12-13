// The lessons (order 4.7): each verb the rider has, as the journal's Lessons
// page says it once he has used it, so a lesson can be read again. A verb is
// learned the first time its button is pressed (a saved flag, `verb:<id>`),
// whatever taught it. The words say what it is for and how it is done on a
// phone, on keys and on a pad (src/core/input.ts, src/ui/screen/quiet.ts).

import type { Btn } from '../../core/input.ts';

export interface Lesson {
  id: string;
  word: string;
  icon: string;
  /** the buttons whose first press learns it */
  btns: Btn[];
  what: string;
  touch: string;
  keys: string;
  pad: string;
}

export const LESSONS: Lesson[] = [
  { id: 'strike', word: 'Strike', icon: 'sabre', btns: ['attack', 'fire'], what: 'Cut with the blade, or loose with the bow drawn. Struck in time, three blows make a run.', touch: 'The large button at the right thumb.', keys: 'Left mouse button.', pad: 'RT.' },
  { id: 'guard', word: 'Guard', icon: 'shield', btns: ['block'], what: 'Hold to take a blow on the guard. Begun as the blow lands, it turns it aside.', touch: 'Guard, on the right edge, on foot.', keys: 'Right mouse button.', pad: 'LT.' },
  { id: 'aim', word: 'Aim', icon: 'aim', btns: ['aim'], what: 'With the bow in hand, draw and hold to aim over the shoulder.', touch: 'Hold the strike with the bow in hand.', keys: 'Right mouse button (a setting makes it a click to aim and a click to let go).', pad: 'LT.' },
  { id: 'dodge', word: 'Dodge', icon: 'dodge', btns: ['dodge'], what: 'A quick step out of the way. A blow met by a dodge misses.', touch: 'Dodge, on the right edge, on foot.', keys: 'Ctrl, Alt or V.', pad: 'B.' },
  { id: 'jump', word: 'Jump', icon: 'jump', btns: ['jump'], what: 'Up and over: a ditch, a fence, a rock in the way. In the saddle the horse takes it.', touch: 'Jump, at the foot of the screen.', keys: 'Space.', pad: 'A.' },
  { id: 'burst', word: 'Burst', icon: 'sprint', btns: ['burst', 'sprint'], what: 'Ask the horse for the next gait. It spends his wind; let him have it back at a walk.', touch: 'Burst, at the foot, in the saddle.', keys: 'Shift.', pad: 'A.' },
  { id: 'ease', word: 'Ease', icon: 'ease', btns: ['ease'], what: 'Draw him back a gait. Held at a stand, it gets you down.', touch: 'Ease, on the right edge, in the saddle.', keys: 'Ctrl (held at a stand: get down).', pad: 'B.' },
  { id: 'whistle', word: 'Whistle', icon: 'whistle', btns: ['whistle'], what: 'Call the horse. He comes if he can hear you and is not afraid.', touch: 'Whistle, on the right edge.', keys: 'R.', pad: 'Down on the cross.' },
  { id: 'use', word: 'Use', icon: 'interact', btns: ['interact'], what: 'Speak, take, mount, open: whatever the prompt names.', touch: 'Tap the prompt.', keys: 'E.', pad: 'X.' },
  { id: 'crouch', word: 'Stay low', icon: 'crouch', btns: ['crouch'], what: 'Go quietly in the grass. Beasts notice you later.', touch: 'Not on a phone: the grass is enough.', keys: 'C.', pad: 'LS pressed.' },
  { id: 'move', word: "The weapon's move", icon: 'star', btns: ['move', 'skill1'], what: 'The move of the stance you are in. It needs time to come back.', touch: 'The button above the strike.', keys: '1.', pad: 'RB.' },
  { id: 'stance', word: 'Stance', icon: 'swap', btns: ['stance'], what: 'Each weapon has two stances. A tap of the badge changes which move it makes.', touch: 'Tap the badge by the left thumb.', keys: 'Q, tapped.', pad: 'Y, tapped.' },
  { id: 'wheel', word: 'The weapon wheel', icon: 'bow', btns: ['swap'], what: 'Hold to see every weapon you carry; let go on the one you want.', touch: 'Hold the badge.', keys: 'Q, held.', pad: 'Y, held.' },
  { id: 'target', word: 'Next enemy', icon: 'aim', btns: ['target'], what: 'Turn your eye to the next enemy near you. His name and health go up at the top.', touch: 'Flick the looking thumb.', keys: 'Tab.', pad: 'RS pressed.' },
  { id: 'gesture', word: 'Gesture', icon: 'talk', btns: ['gesture'], what: 'A tap greets. Held, thanks, a point and the raised whip go round; let go on one. A rider answers.', touch: 'Tap a name over a head.', keys: 'G.', pad: 'Right on the cross.' },
  { id: 'eagle', word: 'Eagle', icon: 'eagle', btns: ['eagle'], what: 'Send the eagle up to look over the land.', touch: 'The eagle, top right.', keys: 'F.', pad: 'Up on the cross.' },
  { id: 'drink', word: 'Drink', icon: 'flask', btns: ['potion'], what: 'A flask of kumis gives back health. Carry more from the camp.', touch: 'The flask by the badge.', keys: 'H.', pad: 'Left on the cross.' },
];
