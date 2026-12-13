// The game's HUD (order 2.12): the quiet one, in brass, the design the
// reviewers and Jake chose (docs/look/gates/2.12-screen/RESULT.md).

import type { Input } from '../../core/input.ts';
import type { Bus } from '../../game/contract.ts';
import type { HudApi } from '../hud.ts';
import { QuietHud } from './quiet.ts';

export function createHud(parent: HTMLElement, input: Input, bus: Bus): HudApi {
  return new QuietHud(parent, input, bus);
}
