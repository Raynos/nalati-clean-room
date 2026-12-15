// The seam between the world director (src/play/director.ts: interactions,
// dialogue sessions, shops, doors, pickups, POI discovery, archery butts, the
// barrow; no three.js, no DOM) and the presentation (game.ts, HUD, views).

import type { DialogueLine, TimePhase } from '../game/contract.ts';
import type { Actor } from '../game/ai/types.ts';
import type { Zone } from '../world/layout.ts';
import type { Pickup } from './placements.ts';

/** A place and facing to put the player (travel, respawn). room null = surface. */
export interface Spot {
  x: number;
  y: number;
  z: number;
  /** Model yaw: atan2(dx, dz), 0 faces +z. */
  yaw: number;
  room: string | null;
}

/** What the director needs to know about the player, every frame. Plain data. */
export interface DirectorPlayer {
  x: number;
  y: number;
  z: number;
  /** Facing, model yaw. */
  yaw: number;
  mounted: boolean;
  /** Barrow room id (see dungeon-plan roomAt), null or '' on the surface. */
  room: string | null;
  alive: boolean;
  /** The sky's hour (0..24): some finds are readable only in the low sun (order 5.9). Optional. */
  hour?: number;
}

export type InteractKind =
  | 'npc' | 'rest' | 'board' | 'door' | 'exit' | 'pickup' | 'vista' | 'pole' | 'milk';

/** Icon keys the HUD maps to glyphs. */
export type PromptIcon = 'talk' | 'hand' | 'door' | 'fire' | 'board' | 'pick' | 'eye';

/** One thing the player can act on. Built once from data; positions never move. */
export interface Interactable {
  /** Unique: npc id, pickup id, 'campfire', 'bounty_board', 'barrow_door', 'gold_door', 'barrow_exit', vista poi id, 'ribbon_pole'. */
  id: string;
  kind: InteractKind;
  x: number;
  /** Ground (or floor) height at the spot. */
  y: number;
  z: number;
  /** Reach, metres from the player's feet. */
  radius: number;
  /** Barrow room id, or null on the surface. */
  room: string | null;
  /** Facing (NPCs: where they look when idle). */
  yaw: number;
  /** Not offered from the saddle. */
  foot: boolean;
  /** npc id for 'npc', pickup kind for 'pickup', poi id for 'vista'. */
  ref: string;
}

export interface Prompt {
  id: string;
  icon: PromptIcon;
  text: string;
}

export interface DialogueOption {
  /** Logic option id ('accept:<q>', 'vendor', 'activity:<a>', 'rest', 'bye') or director ids ('rest:<phase>'). */
  id: string;
  text: string;
  kind: 'accept' | 'turnin' | 'vendor' | 'activity' | 'rest' | 'choice' | 'bye';
}

/** The conversation the UI draws. One line at a time; options appear on the last line. */
export interface DialogueView {
  /** NPC the session belongs to, or null (scripted lines, outros, the fire). */
  npc: string | null;
  /** Display name of the current line's speaker ('You' for the player). */
  speaker: string;
  /** Speaker's title ('' for the player and non-NPCs). */
  title: string;
  /** Speaker id of the current line (npc id, enemy id or 'player'). */
  who: string;
  line: string;
  index: number;
  total: number;
  /** Only filled on the last line. */
  options: DialogueOption[];
  /** The NPC sells things (a 'vendor' option is or was offered). */
  vendor: boolean;
}

export interface ShopView {
  npc: string;
  name: string;
}

/** A straw archery butt. (x, y, z) is the centre of the face; it faces `yaw`. */
export interface Target {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Face radius, metres. */
  r: number;
  /** A mark on the long lane, shot at the gallop (order 4.5), not a camp butt. */
  lane?: boolean;
}

/** A world pickup and its live state (stable objects; flags refreshed on quest/pickup events). */
export interface PickupState extends Pickup {
  /** Ground height. */
  y: number;
  /** Already taken (Logic.pickedUp): views hide it. */
  taken: boolean;
  /** Offered now (not taken and its quest wants it, or always for caches). Views may draw only these. */
  shown: boolean;
}

/** Everything the director asks of the presentation. Only travel is required. */
export interface DirectorHost {
  /** Move the player (fade, teleport, set the physics mask for room vs surface). */
  travel(to: Spot): void;
  /** Pass the clock to the start of `phase` (the host animates the sky and emits 'time:phase'). */
  restUntil?(phase: TimePhase): void;
  /** A door opened (play the grind, remove its collider). Ids: 'barrow_door', 'gold_door'. */
  onDoor?(id: string): void;
  /** A pickup was taken (play a sound, hide the prop). */
  onPickup?(p: PickupState): void;
  /** The player fell into the chasm: deal `damage` (fraction of max HP) and put them at `respawn`. */
  onFall?(respawn: Spot, damage: number): void;
  /** The player stood at a vista and asked to look (camera flourish). */
  onVista?(poi: string): void;
  /** The player chose to ride an activity (race / kokpar / courier). */
  startActivity?(activity: string): void;
  /** Altyn Khan broke out of the mound: the actor (if any) is already moved to `khan`; the player is travelled separately. */
  onKhanBurst?(khan: Spot): void;
  /** Set the rider on his feet (arcade: a door into the ground taken from the saddle gets him down first). */
  getDown?(): void;
  /** Ground height on the surface (default: the baked Zone). */
  heightAt?(x: number, z: number): number;
  /**
   * The staging kit (order 4.1a, play/staging.ts): scripted lines that come while he rides at speed or is in a fight
   * are said on the move, not on a card. True: they were taken (their ending is run at once).
   */
  aside?(lines: DialogueLine[]): boolean;
  /** An enemy in reach or a blow just taken: no talk is offered (order 4.1a). */
  threat?(): boolean;
}

export interface DirectorOpts {
  /** The baked zone (default getZone()). */
  zone?: Zone;
  /** Live enemy list (pass encounters.actors) so the khan can be carried out of the mound. */
  actors?: readonly Actor[];
  /** Seconds between the khan's 'burst' and the jump to the surface (default 2). */
  burstDelay?: number;
}

/** What director.save() returns (JSON-safe). */
export interface DirectorSave {
  v: 1;
  /** Vistas already looked at (so the eye prompt can dim). */
  viewed: string[];
}
