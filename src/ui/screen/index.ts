// The game's HUD, whichever design is up (order 2.12): V1's until the
// reviewers have chosen, or one of the three candidates behind ?layout.

import type { Input } from '../../core/input.ts';
import type { Bus } from '../../game/contract.ts';
import { Hud, type HudApi } from '../hud.ts';
import { SCREEN } from './layout.ts';
import { QuietHud } from './quiet.ts';

export function createHud(parent: HTMLElement, input: Input, bus: Bus): HudApi {
  return SCREEN === 0 ? new Hud(parent, input, bus) : new QuietHud(parent, input, bus, SCREEN);
}
