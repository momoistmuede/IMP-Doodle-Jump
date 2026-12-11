import {
  bringBackRoadmap,
  collectRoadmap,
  dodge,
  finishProduktmanagement,
  leaveRoadmap,
  placeRoadmap,
  praiseBlocks,
  roadmapReport,
  settle,
  shrinkScope,
  startNotes,
  startPraise,
  tickProduktmanagement,
  type RoadmapReport,
  type RoadmapState,
} from './produktmanagement';
import { mixSeed, seededRandom, type Random } from './seed';
import {
  typedCount,
  ZONE_CHANGE_SKIP_GRACE,
  zoneChangeTimeline,
  type CableItem,
  type CableReport,
  type CommitItem,
  type CommitReport,
  type MilestoneReport,
  type StarReport,
  type TicketReport,
  type ZoneChange,
  type ZoneSummary,
} from './zoneChange';
import { impSkin, PIXELS_PER_METER, ZONE_HEIGHT_M, ZONES, zoneIndexAtPx, zoneParams, type MonsterKind } from './zones';
import {
  bringBackDeals,
  closeDeal,
  dealReport,
  finishVertrieb,
  leaveDeals,
  maybeAddRival,
  moveRivals,
  moveSalesPlatform,
  placeDeal,
  pullDeals,
  QUARTER_CYCLE,
  quarterLift,
  ride,
  shootRival,
  startCard,
  startCurve,
  tickVertrieb,
  type CurveTrail,
  type DealReport,
  type DealState,
  type Rival,
} from './vertrieb';
import {
  bringBackFigures,
  collectGoldenChute,
  deliverFigure,
  DRAWER_BODY,
  DRAWER_WIDTH,
  drawerOpen,
  figuresReport,
  finishChefsessel,
  leaveFigures,
  moveDrawer,
  newDrawer,
  placeFigure,
  severance,
  spinOff,
  tickChefsessel,
  type FiguresReport,
  type FiguresState,
  type Throw,
} from './chefsessel';
import { startFinale, updateFinale, type ZoneReport } from './finale';
import {
  cakeChance,
  carefree,
  collectRetirement,
  fitRetirementPlatform,
  formerBossAbove,
  maybeAddFormerBoss,
  newRetirement,
  overHole,
  retiredRide,
  retirementChance,
  rideRetired,
  settleRetirement,
  shootFormerBoss,
  solidPart,
  tickRentenhimmel,
  updateRentenhimmel,
  type Retirement,
} from './rentenhimmel';

export type { MonsterKind } from './zones';

/**
 * Doodle Jump game logic, independent of rendering and the DOM.
 *
 * World coordinates: x to the right, y downwards (like the canvas). The player climbs towards
 * negative y; `cameraY` is the world y shown at the top edge of the screen. The camera only moves
 * up, except while the player floats down on the parachute, during the intro and in cheat mode.
 * `update` mutates the state in place, once per animation frame.
 */

export const WORLD_WIDTH = 400;
export const VIEW_HEIGHT = 600;

export const GRAVITY = 1800;
/** Apex of a normal jump: JUMP_VELOCITY² / (2 · GRAVITY) ≈ 235 px. */
export const JUMP_VELOCITY = 920;
const JUMP_APEX = JUMP_VELOCITY ** 2 / (2 * GRAVITY);
export const SPRING_VELOCITY = 1500;
export const MOVE_SPEED = 320;

export const PLAYER_WIDTH = 40;
export const PLAYER_HEIGHT = 44;
/** Inset of the feet from the sides of the player box, used for standing and landing. */
export const FEET_INSET = 8;

export const PLATFORM_WIDTH = 68;
export const PLATFORM_HEIGHT = 14;
/** The start platform, of the round and of every zone, is this far above the bottom edge of the screen. */
const START_PLATFORM_OFFSET = 60;
/** Largest vertical distance between two platforms of the climbable chain; well below the jump apex. */
export const MAX_GAP = 170;

export const MONSTER_WIDTH = 50;
export const MONSTER_HEIGHT = 40;
const MONSTER_START_HEIGHT = 1500;
/** A flyer bobs up and down by this much (px). */
const MONSTER_BOB = 6;
/** Chance of a decoy between two chain platforms with room for one; a zone may have its own (`Zone.decoyChance`). */
export const DECOY_CHANCE = 0.25;
/** A monster this far above the screen announces itself with a sound. */
const MONSTER_WARNING_DISTANCE = 150;

export const BULLET_SPEED = 1000;
export const BULLET_RADIUS = 5;
export const FIRE_COOLDOWN = 0.25;

/** Climbed pixels per point. */
export const PIXELS_PER_POINT = 10;

/** Flyers cross the screen, chasers follow the player, shooters throw exceptions downwards. */
const FLYER_SPEED = 110;
const CHASER_SPEED = 60;
export const SHOOT_INTERVAL = 2.2;
export const ENEMY_BULLET_SPEED = 220;
export const ENEMY_BULLET_WIDTH = 10;
export const ENEMY_BULLET_HEIGHT = 14;

/** The behaviour sets bonus and hit points; the look comes from the zone (see zones.ts). */
export const MONSTER_TYPES: Record<MonsterKind, { bonus: number; hp: number }> = {
  wobbler: { bonus: 50, hp: 1 },
  flyer: { bonus: 75, hp: 1 },
  chaser: { bonus: 100, hp: 2 },
  shooter: { bonus: 150, hp: 1 },
};

/** A hit the monster survives: it flashes and jolts this long (see render.ts). */
export const MONSTER_HIT_FLASH = 0.3;

export const MAX_LIVES = 3;
/** Invulnerability after losing a heart to a monster, and after a parachute landing. */
export const HURT_INVULNERABILITY = 2;
export const LANDING_INVULNERABILITY = 1;
const KNOCKBACK_SPEED = 400;
const KNOCKBACK_HOP = 450;

/** Sink rate on the parachute, and the depth of the rescue platform below the old bottom edge (30 m). */
export const PARACHUTE_SPEED = 120;
export const PARACHUTE_DROP = 300;
export const RESCUE_PLATFORM_WIDTH = 140;
/** The rescue platform slides under the player, so the landing is guaranteed. */
const RESCUE_PLATFORM_SPEED = 400;

export const POWER_UP_SIZE = 24;
/** Power-ups float this high above their platform. */
const POWER_UP_HOVER = 36;
/** A heart at full lives gives points instead. */
export const HEART_BONUS = 100;
export const POINTS_BONUS = 200;
/** A rating star of the hotline: a satisfied customer and a few points. */
export const STAR_BONUS = 50;
/** The hotline's customers: it has this many stars, at fixed places (`FIXED_SPAWNS`), one in each part of it. */
export const STAR_COUNT = 15;
/** Height of a zone in px; the hotline, where the rating stars are, is the first one. */
const ZONE_HEIGHT_PX = ZONE_HEIGHT_M * PIXELS_PER_METER;
/**
 * Tickets of Professional Service, the second zone: every collected one is a fixed fault. A priority
 * ticket gives more, and costs points when it leaves the screen uncollected (it escalates).
 */
export const TICKET_BONUS = 50;
export const PRIO_BONUS = 150;
export const PRIO_PENALTY = 100;
/**
 * Professional Service has this many tickets and priority tickets, at fixed places (`FIXED_SPAWNS`),
 * one of a kind in each part of the zone; TICKET_TOTAL in all.
 */
export const TICKET_COUNT = 25;
export const PRIO_COUNT = 5;
export const TICKET_TOTAL = TICKET_COUNT + PRIO_COUNT;
/** Top of Operations: from here on the points power-up comes. */
const OPERATIONS_TOP = 5 * ZONE_HEIGHT_PX;
/**
 * No power-up and no monster within this distance (px) of a zone boundary, above or below it: at the
 * start of a zone nothing waits right beside the player, and what belongs to a zone (the hotline's
 * stars, the tickets) can be collected before the zone change.
 */
export const ZONE_EDGE = 500;
/**
 * Remote maintenance, the power-up of Professional Service (the laptop): for REMOTE_DURATION seconds the
 * player's laptop shoots a VPN tunnel to one ticket on screen after the other, every TUNNEL_INTERVAL
 * seconds; TUNNEL_TIME after the shot the ticket is fixed where it is. The last REMOTE_WARNING seconds
 * the HUD warns that it runs out.
 */
export const REMOTE_DURATION = 15;
export const REMOTE_WARNING = 3;
export const TUNNEL_INTERVAL = 0.35;
export const TUNNEL_TIME = 0.25;
/**
 * The top of the screen down to here (px) is covered by the score overlay (hud.ts: score tab, HI and
 * NEXT, SEED, the zone label above the height meter). Remote maintenance only targets a ticket that is
 * completely below it, so the player sees the ticket before it gets fixed.
 */
export const HUD_COVER = 110;
/** "Rückruf" phones the player can hold at once; another one gives points instead. */
export const MAX_CALLBACKS = 2;
/**
 * On the jetpack everything the player flies past is pulled in: whatever comes within this distance
 * above the head (or is level with the player), at this speed, faster than the flight.
 */
export const MAGNET_LEAD = 120;
const MAGNET_SPEED = 2000;
/**
 * Toolbox, the power-up of Operations: for TOOLBOX_DURATION seconds a breaking platform the player
 * lands on is repaired (for good) and carries, worth REPAIR_BONUS points. The last TOOLBOX_WARNING
 * seconds the HUD warns that it runs out. Twice per round through Operations (`FIXED_SPAWNS`).
 */
export const TOOLBOX_DURATION = 20;
export const TOOLBOX_WARNING = 3;
export const REPAIR_BONUS = 25;
/** Conveyor belt, a chain platform of Professional Service: carries a standing player sideways at this speed. */
export const CONVEYOR_SPEED = 120;
/** A conveyor belt is longer than a normal platform, so there is time to walk or jump before its end. */
export const CONVEYOR_WIDTH = 90;
/**
 * Milestones, the collectible of Projektmanagement (the third zone): the project plan has
 * MILESTONE_COUNT of them, one in each part of the zone (`FIXED_SPAWNS`), numbered M1, M2, … in the
 * order they appear. Each one reached gives MILESTONE_BONUS points; reaching all completes the project.
 */
export const MILESTONE_COUNT = 10;
export const MILESTONE_BONUS = 100;
/** A milestone is due at least this far (px) below the end of its part of the zone, and keeps this distance to the last one. */
const MILESTONE_SLACK = 300;
/**
 * The milestones' parts end this far (px) above the zone's bottom, at 850 m of its 1000: so the last one
 * has room before the zone's edge, also when it comes late.
 */
const MILESTONE_SPAN = 8500;
/**
 * Team mate, the power-up of Projektmanagement (a "resource"): for BUDDY_DURATION seconds a buddy plays
 * along (`teamwork`). It moves like a player, jumps from platform to platform (and sets them off as the
 * player does), shoots the imps on screen and collects what it can reach; with nothing to do it joins
 * the player. It never goes up under the score overlay, and it has endless parachutes: fallen off the
 * screen, it jumps back up from below. A jetpack, its or the player's, lifts both. The
 * last BUDDY_WARNING seconds the HUD warns that it runs out. Twice per round through Projektmanagement
 * (`FIXED_SPAWNS`). Who it is, name and look, is up to the screen (buddy.ts).
 */
export const BUDDY_DURATION = 30;
export const BUDDY_WARNING = 3;
/** With nothing else to do the buddy stands this far beside the player (x to x). */
export const BUDDY_SIDE = 44;
/** It stands this long on a platform (s) before it jumps on: it looks before it jumps. */
export const BUDDY_REACTION = 0.12;
/** Seconds between its shots; a little slower than the player. */
export const BUDDY_FIRE_COOLDOWN = 0.4;
/** It shoots at an imp whose middle is at most this far (px) beside its own. */
const BUDDY_AIM = 18;
/** It goes for an imp from at least this far (px) below it, so it has room to shoot. */
const BUDDY_UNDER = 60;
/** It only jumps for a platform that brings it this much (px) closer to what it is after. */
const BUDDY_BETTER = 24;
/** Of its top speed it plans with this share, so it makes the platform it jumps for. */
const BUDDY_PLAN_SPEED = 0.75;
/** Back from below: at least this high (px) up the screen. */
const BUDDY_RETURN_RISE = 200;
/** A goal this far (px) or more below its platform: with no jump to take, the buddy walks off the edge for it. */
const BUDDY_DROP = 40;
/**
 * Room over its figure for its hat and the name tag above it (render.ts NAME_TAG: 16 + 12 px): the
 * buddy keeps that much below the score overlay too, so nothing of it is covered.
 */
export const BUDDY_HEADROOM = 28;
/**
 * Calendar, a chain platform of Projektmanagement: whoever lands on it is in a meeting and has to sit
 * it out, MEETING_DURATION seconds, before jumping on; no walking either.
 */
export const MEETING_DURATION = 3;
/**
 * "Rückruf" phone: an extra life for one fall. Instead of the parachute (and a heart) the player is
 * called back: a handset comes down on its curly cord, then the cord pulls the player up onto a
 * platform near the bottom edge of the screen.
 */
export const RECALL_LOWER = 0.45;
export const RECALL_PULL = 0.9;
export const RECALL_DURATION = RECALL_LOWER + RECALL_PULL;
/** The platform the cord pulls the player onto: this far above the bottom edge of the screen. */
export const RECALL_PLATFORM_OFFSET = 90;

/** Jetpack: 3 s straight up at a fixed speed (about 270 m); the flame sputters in the last 0.75 s. */
export const JETPACK_DURATION = 3;
export const JETPACK_SPEED = 900;
export const JETPACK_SPUTTER = 0.75;
/** Short invulnerability after the jetpack falls off, to land safely on the chain. */
const JETPACK_LANDING_INVULNERABILITY = 1;

/** Cheat mode: flying speed, up and down, in px/s (as fast as the jetpack). */
export const CHEAT_FLY_SPEED = JETPACK_SPEED;

/** The intro: floating down on the parachute from Rentenhimmel to the start (see concept 3.4). */
export const INTRO_START_M = 8100;
export const INTRO_DURATION = 10;
/** Skipping jumps to the last second of the intro. */
const INTRO_SKIP_TO = INTRO_DURATION - 1;
/** Screen y at which the player hangs during the descent. */
const INTRO_HANG = VIEW_HEIGHT * 0.25;

/** Vertical platforms move this far up and down around their base. */
export const VERTICAL_AMPLITUDE = 30;
export const SHORT_PLATFORM_WIDTH = 48;
/** Short moving platforms are this much faster. */
const SHORT_SPEED_FACTOR = 1.3;
/** A crumbling platform breaks this long after the first landing. */
export const CRUMBLE_DELAY = 1;
/** Horizontal room between a one-time platform and its permanent alternative. */
const ALTERNATIVE_SPACING = PLAYER_WIDTH;
/**
 * "Bitte warten" cloud, a chain platform of the hotline: it carries for CLOUD_CARRY seconds, then
 * freezes and carries nothing for CLOUD_FROZEN seconds, over and over. Whoever waits below gets up.
 */
export const CLOUD_CARRY = 3;
export const CLOUD_FROZEN = 2;
const CLOUD_CYCLE = CLOUD_CARRY + CLOUD_FROZEN;
/** No clouds in the first metres, where a new player learns to jump. */
const CLOUD_START_HEIGHT = 500;
/**
 * Branch curve, a chain platform of Development: it waits BRANCH_HOLD at one of its two commit nodes,
 * then runs in BRANCH_TRAVEL along an S curve to the other one, BRANCH_RISE higher, waits there and runs
 * back. The nodes are BRANCH_SHIFT_MIN to BRANCH_SHIFT_MAX apart; both lie on the screen.
 */
export const BRANCH_HOLD = 1.2;
export const BRANCH_TRAVEL = 1.4;
const BRANCH_CYCLE = 2 * (BRANCH_HOLD + BRANCH_TRAVEL);
export const BRANCH_RISE = 36;
const BRANCH_SHIFT_MIN = 100;
const BRANCH_SHIFT_MAX = 160;
/** Colours of the branches (curves, left halves of merge platforms); blue is main's, as in the picture. */
export const BRANCH_COLORS = ['red', 'violet', 'green'] as const;
export type BranchColor = (typeof BRANCH_COLORS)[number];
/**
 * Merge platform, a chain platform of Development: two halves of MERGE_HALF that stand together for
 * MERGE_HOLD, run apart in MERGE_MOVE until MERGE_SPREAD is free between them, wait MERGE_APART there and
 * run together again. Both always carry. Whoever stands on one when they meet gets MERGE_BONUS, once per
 * merge platform.
 */
export const MERGE_HALF = 60;
export const MERGE_HOLD = 1;
export const MERGE_MOVE = 1.2;
export const MERGE_APART = 0.6;
const MERGE_CYCLE = MERGE_HOLD + 2 * MERGE_MOVE + MERGE_APART;
export const MERGE_SPREAD = 110;
export const MERGE_BONUS = 25;
/**
 * Commits, the collectible of Development: every collected one is merged. Between them come the release
 * tags, v4.3.0 to v4.3.4: worth more, and missed they need a hotfix, which costs points. COMMIT_TOTAL in all.
 */
export const COMMIT_COUNT = 25;
export const TAG_COUNT = 5;
export const COMMIT_TOTAL = COMMIT_COUNT + TAG_COUNT;
export const COMMIT_BONUS = 50;
export const TAG_BONUS = 150;
export const TAG_PENALTY = 100;
/**
 * A release tag is a label, wider and flatter than the box of the other power-ups, with its version on
 * it: where it lies relative to the power-up's x and y (the top left of that box). It is touched there.
 */
export const TAG_BOX = { x: -20, y: 2, width: 64, height: 20 };
/** Colours of the commits, as the branches of the background picture. */
export const COMMIT_COLORS = ['blue', 'red', 'violet', 'green'] as const;
/** Random numbers for the commits' short hashes (`commitHash`). */
const HASH_STREAM = 4;
/**
 * Claude Code, the power-up of Development: first it asks ("Darf Claude springen?"); once the player
 * says yes with a new jump, for AGENT_DURATION seconds the game plays for the player (`pilot`), with the
 * team mate's way of finding its way up. A new key press takes the controls back. The last
 * AGENT_WARNING seconds the HUD warns that it runs out.
 */
export const AGENT_DURATION = 15;
export const AGENT_WARNING = 3;
/** Standing this long without a jump that brings it closer, Claude Code gives up on a power-up for good. */
const AGENT_PATIENCE = 1;
/**
 * Patch cables, the collectible of Operations: every collected copper cable patches a port. Between them
 * come the fibre uplinks: worth more, and missed the uplink stays down, which costs points. CABLE_TOTAL in
 * all, on the copper ports and the uplink ports of the report's patch panel.
 */
export const CABLE_COUNT = 25;
export const UPLINK_COUNT = 5;
export const CABLE_TOTAL = CABLE_COUNT + UPLINK_COUNT;
export const CABLE_BONUS = 50;
export const UPLINK_BONUS = 150;
export const UPLINK_PENALTY = 100;
/** Colours of the patch cables, as the cables of the background picture. */
export const CABLE_COLORS = ['blue', 'red', 'green', 'yellow', 'violet', 'white'] as const;
/** Random numbers for the patch cables' ports and colours (`cablePort`). */
const PORT_STREAM = 5;
/**
 * UPS (USV), the power-up of Operations to keep: the next hit (an imp, an exception, spikes) costs no
 * heart, the battery bridges it. The player holds at most MAX_UPS; another one gives points instead.
 */
export const MAX_UPS = 2;
/**
 * Cable trampoline, a chain platform of Operations: a patch cable spanned between two plugs, wider than a
 * platform, that gives under the feet. It always carries; whoever jumps off it jumps higher, with
 * TRAMPOLINE_VELOCITY instead of JUMP_VELOCITY (about one and a half times as high).
 */
export const TRAMPOLINE_WIDTH = 104;
export const TRAMPOLINE_VELOCITY = 1150;
/**
 * RAID platform, a chain platform of Operations: RAID_DISKS hard disks of RAID_DISK px side by side. Every
 * landing fails one, the one farthest from whoever landed; on the last one the landing makes it critical,
 * and it drops when jumped off. With the toolbox a landing rebuilds it instead (hot swap), REPAIR_BONUS.
 */
export const RAID_DISKS = 3;
export const RAID_DISK = 30;
/**
 * Deals, the collectible of Vertrieb, and between them the big deals (vertrieb.ts): DEAL_TOTAL in all.
 * Here, as FIXED_SPAWNS needs them; the rest of Vertrieb is in vertrieb.ts.
 */
export const DEAL_COUNT = 25;
export const BIG_DEAL_COUNT = 5;
export const DEAL_TOTAL = DEAL_COUNT + BIG_DEAL_COUNT;
/**
 * Figures, the collectible of Chefsessel, and between them the budget folders (chefsessel.ts):
 * FIGURES_TOTAL in all. Here, as FIXED_SPAWNS needs them; the rest of Chefsessel is in chefsessel.ts.
 */
export const FIGURES_COUNT = 25;
export const BUDGET_COUNT = 5;
export const FIGURES_TOTAL = FIGURES_COUNT + BUDGET_COUNT;

/**
 * Roadmap items, the collectible of Produktmanagement, and between them the customer promises
 * (produktmanagement.ts): ROADMAP_TOTAL in all. Scope creep, a chain platform of Produktmanagement,
 * starts this wide. Here, as FIXED_SPAWNS and SPECIAL_WIDTHS need them; the rest is in produktmanagement.ts.
 */
export const ROADMAP_COUNT = 25;
export const PROMISE_COUNT = 5;
export const ROADMAP_TOTAL = ROADMAP_COUNT + PROMISE_COUNT;
export const SCOPE_WIDTH = 80;

/**
 * The golf green and the cruise ship of Rentenhimmel, and the least distance (px) between two pieces
 * of coffee and cake (rentenhimmel.ts): here, as SPECIAL_WIDTHS and POWER_UPS need them.
 */
export const GREEN_WIDTH = 128;
export const SHIP_WIDTH = 150;
const CAKE_SPACING = 300;

export type PlatformKind =
  | 'normal'
  | 'moving'
  | 'breaking'
  | 'repaired'
  | 'rescue'
  | 'vanishing'
  | 'crumbling'
  | 'vertical'
  | 'spiked'
  | 'cloud'
  | 'conveyor'
  | 'calendar'
  | 'branch'
  | 'merge'
  | 'trampoline'
  | 'raid'
  | 'slump'
  | 'quarter'
  | 'hurry'
  | 'scope'
  | 'later'
  | 'postit'
  | 'drawer'
  | 'swivel'
  | 'green'
  | 'ship';

export interface Platform {
  id: number;
  x: number;
  y: number;
  width: number;
  kind: PlatformKind;
  /** Horizontal speed of moving platforms. */
  vx: number;
  /** Horizontal movement in the current frame, carries a standing player along. */
  dx: number;
  /** Conveyor belts: the speed at which the belt carries a standing player, px/s (+ right, − left); else 0. */
  belt: number;
  spring: boolean;
  /** Breaking platforms break when landed on and fall down. */
  broken: boolean;
  fallVelocity: number;
  /** Crumbling platforms: seconds until they break, or -1 before the first landing. */
  crumble: number;
  /**
   * Vertical platforms: centre of the movement, phase (rad) and angular speed (rad/s). Clouds, branch
   * curves and merge platforms: phase of their cycle (s); a branch curve's `baseY` is its first node.
   */
  baseY: number;
  phase: number;
  omega: number;
  /** Branch curves: x of their two commit nodes (left edge), how much higher (px) the second one is, the colour. */
  branch?: { fromX: number; toX: number; rise: number; color: BranchColor };
  /**
   * Merge platforms: one of the two halves. The middle they share, which half (−1 left, +1 right), the
   * other half's id, the colour of the left half, and whether the merge bonus was paid.
   */
  merge?: { centre: number; side: -1 | 1; partner: number; color: BranchColor; paid: boolean };
  /** Cable trampolines: the colour of the cable (CABLE_COLORS), and when someone last landed on it or jumped off (the clock's time), for its swing. */
  cable?: { color: string; twang: number };
  /**
   * RAID platforms: x of the first disk; the disks left, from `from` up to `to` (0 to RAID_DISKS); whether
   * the last one is critical (it drops when jumped off); the failed ones, which disk and when (the clock's time).
   */
  raid?: { left: number; from: number; to: number; critical: boolean; failed: { disk: number; time: number }[] };
  /** "Schnell weiter" (Produktmanagement): seconds the player has stood on it (produktmanagement.ts). */
  hurry?: number;
  /** Scope creep (Produktmanagement): when it last shrank (the clock's time), for its speech bubble. */
  scope?: number;
  /** "Kommt in Q3" (Produktmanagement): when it dodged up (the clock's time, null if not yet), and whether it is done dodging. */
  later?: { at: number | null; done: boolean };
  /** A stuck post-it (Produktmanagement): when it comes off (the clock's time). */
  postit?: number;
  /** Desk drawers: which way it slides out (−1 left, +1 right), its inner end at the desk, how far out it was in the last frame (0 to 1). */
  drawer?: { side: -1 | 1; anchor: number; out: number };
  /** Swivel chairs: throws so far, and when the last one was (the clock's time) and which way (−1, 1), for the seat turning after. */
  swivel?: { throws: number; at: number; direction: number };
  /** Golf greens of Rentenhimmel: where its hole starts (px from the left edge), and whether it gave its hole in one. */
  green?: { hole: number; holed: boolean };
  /** Cruise ships of Rentenhimmel: whether they sounded their horn. */
  ship?: { horn: boolean };
}

export interface Monster {
  id: number;
  kind: MonsterKind;
  /** Look: the imp of its behaviour in the zone it was created in. */
  skin: string;
  x: number;
  y: number;
  /** Centre of the wobble, start height of a flyer. */
  baseX: number;
  baseY: number;
  phase: number;
  /** Hit points; a shot takes one, a jump from above always kills. */
  hp: number;
  /** Seconds left of the flash after a hit it survived (0 = none). */
  flash: number;
  /** Horizontal speed of flyers. */
  vx: number;
  /** Seconds until a shooter's next exception. */
  reload: number;
  /** The warning sound was played (the monster is about to appear). */
  announced?: boolean;
}

/** An exception thrown down by a shooter. */
export interface EnemyBullet {
  id: number;
  x: number;
  y: number;
}

export interface Bullet {
  id: number;
  x: number;
  y: number;
}

export type PowerUpKind =
  | 'jetpack'
  | 'heart'
  | 'callback'
  | 'points'
  | 'star'
  | 'toolbox'
  | 'laptop'
  | 'prio'
  | 'ticket'
  | 'milestone'
  | 'buddy'
  | 'agent'
  | 'tag'
  | 'commit'
  | 'ups'
  | 'uplink'
  | 'cable'
  | 'curve'
  | 'card'
  | 'bigDeal'
  | 'deal'
  | 'praise'
  | 'notes'
  | 'promise'
  | 'roadmap'
  | 'goldenChute'
  | 'budget'
  | 'figures'
  | 'hammock'
  | 'golf'
  | 'cocktail'
  | 'wings'
  | 'hook'
  | 'raise'
  | 'cake';

export interface PowerUp {
  id: number;
  kind: PowerUpKind;
  x: number;
  y: number;
  /** Motif from the zone the power-up was created in ('points'); a commit's colour (COMMIT_COLORS), a patch cable's (CABLE_COLORS). */
  skin?: string;
  /** Milestones: their number in the project plan, 1 to MILESTONE_COUNT (M1, M2, …). */
  milestone?: number;
  /** Release tags: their number, 1 to TAG_COUNT (v4.3.0, v4.3.1, …). */
  tag?: number;
  /** Commits: the short hash, 7 hex digits from the seed. */
  hash?: string;
  /** Patch cables: the port it is patched into, e.g. "PP-03:12" (`cablePort`). */
  port?: string;
  /** Deals: the customer's sector, e.g. "PHARMA" (`dealSector`). */
  sector?: string;
  /** Figures: the key figure on the report, e.g. "EBIT 8,4 %" (`figureKpi`). */
  kpi?: string;
  /** Pulled in by the jetpack: it flies to the player (`magnet`). */
  pulled?: boolean;
  /** Tickets: seconds since remote maintenance shot a VPN tunnel to it; at TUNNEL_TIME it is fixed. */
  tunnel?: number;
  /** Roadmap items: the feature, a post-it of the background picture, e.g. "DARK MODE" (`roadmapFeature`); its colour is the skin. */
  feature?: string;
}

/** The team mate of Projektmanagement while it helps (see BUDDY_DURATION): a figure in the player's box size. */
export interface Buddy {
  /** Seconds left. */
  time: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  /** Id of the platform it stands on, or null while in the air. */
  standingOn: number | null;
  /** Seconds it has stood on its platform (it jumps on after BUDDY_REACTION). */
  stood: number;
  /** Platform it jumped for: it steers to land there. Null: it steers for its goal. */
  aim: number | null;
  /** What it is after (`buddyGoal`): an imp to shoot, a power-up to collect, or the player to join. */
  goal: { kind: BuddyGoalKind; id: number };
  fireCooldown: number;
  /** Seconds left of the shooting pose. */
  shootPose: number;
  /** Seconds left of its meeting on a calendar (0: none): it sits it out like the player. */
  meeting: number;
  /** Seconds left of its jetpack flight (0: none): it got one with the player's. */
  jetpack: number;
}

/** 'up': only Claude Code, which climbs when there is nothing to collect (`agentGoal`). */
export type BuddyGoalKind = 'imp' | 'powerUp' | 'player' | 'up';

/** Claude Code (Development) while it plays: the game steers the player (`pilot`). */
export interface Agent {
  /**
   * It asks for permission: the player plays on as always until a new press of the jump key says yes.
   * Only then it plays, and its time runs.
   */
  asking: boolean;
  /** While it asks: the jump key is held (since before it asked): only a new press says yes. */
  jumpHeld: boolean;
  /** Seconds left. */
  time: number;
  /** Seconds it has played: its status line changes with them (render.ts). */
  elapsed: number;
  /** Seconds the player has stood on the platform; it jumps on after BUDDY_REACTION, as the team mate. */
  stood: number;
  /** Platform it jumped for: it steers to land there. Null: it steers for its goal. */
  aim: number | null;
  /** Power-ups it gave up on (AGENT_PATIENCE): no way there. */
  ignored: number[];
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  /** Id of the platform the player stands on, or null while in the air. */
  standingOn: number | null;
  /** Lost the last heart: no more control, the player just falls. */
  hit: boolean;
  /** Seconds left of the shooting pose (nose up). */
  shootPose: number;
}

export interface Input {
  left: boolean;
  right: boolean;
  /** Held: jumps from a platform, and again right after every landing. */
  jump: boolean;
  /** One shot; the caller resets it after `update`. */
  fire: boolean;
  /** One shot: skips the intro (Space or Enter, without key repeat). */
  skip: boolean;
  /** Held: flying up and down in cheat mode (up also with jump). */
  up: boolean;
  down: boolean;
  /**
   * One shot: a new press of a control key or Esc (not the key repeat). It takes the controls back from
   * Claude Code; a key held since before does not.
   */
  interrupt: boolean;
  /** One shot: Esc was pressed (the finale skips its review). */
  escape: boolean;
  /** The mouse over the game, in world pixels of the screen, and a click (one shot); null when it is elsewhere. */
  pointer: { x: number; y: number; click: boolean } | null;
}

/** What steers the player in a frame: the keys, or Claude Code. `move` from −1 (left) to 1 (right). */
interface Control {
  move: number;
  jump: boolean;
  fire: boolean;
}

/** Something that happened during `update`, for the HUD and the sound; the caller empties `state.events`. */
export type GameEvent =
  | { type: 'jump' }
  | { type: 'spring' }
  | { type: 'shoot' }
  | { type: 'break' }
  /** A monster is about to come into view. */
  | { type: 'monsterNear'; kind: MonsterKind }
  /** A shot hit a monster that survives it. */
  | { type: 'monsterHit' }
  | { type: 'enemyShot' }
  | { type: 'kill'; x: number; y: number; points: number; by: 'shot' | 'stomp' }
  | { type: 'hurt'; cause: 'monster' | 'fall' | 'spikes' | 'exception' }
  /** A vanishing platform carried once and is gone. */
  | { type: 'vanish' }
  | { type: 'death' }
  | { type: 'parachuteOpen' }
  | { type: 'parachuteLand' }
  | { type: 'heart' }
  /** A heart at full lives, or a "Rückruf" phone while already holding one: points instead. */
  | { type: 'heartBonus'; x: number; y: number; points: number }
  /** Collected a "Rückruf" phone. */
  | { type: 'callback' }
  /** Fell off with the phone: the handset comes down; then the cord pulls the player up. */
  | { type: 'recall' }
  /** The cord set the player down on the platform; the handset goes back up from (x, y). */
  | { type: 'recallLand'; x: number; y: number }
  | { type: 'points'; x: number; y: number; points: number }
  /** Collected a rating star (hotline). */
  | { type: 'star'; x: number; y: number; points: number }
  /** The hotline is done: the customer satisfaction from its stars, 1 to 5 (`satisfaction`). */
  | { type: 'satisfaction'; rating: number }
  /** Collected a ticket of Professional Service: a fixed fault. */
  | { type: 'ticket'; x: number; y: number; points: number }
  /** Collected a priority ticket. */
  | { type: 'prio'; x: number; y: number; points: number }
  /** A priority ticket left the screen uncollected: escalated, `points` (negative) are deducted. */
  | { type: 'escalation'; points: number }
  /** Professional Service is done: its tickets, fixed, left open and escalated. */
  | { type: 'ticketReport'; report: TicketReport }
  /** Reached a milestone of Projektmanagement; `number` is its place in the project plan (M1, M2, …). */
  | { type: 'milestone'; x: number; y: number; points: number; number: number }
  /** Projektmanagement is done: the milestones reached of the plan. */
  | { type: 'milestoneReport'; report: MilestoneReport }
  /** Collected the team mate (Projektmanagement): the buddy joins at (x, y). */
  | { type: 'buddy'; x: number; y: number }
  /** The buddy's time is up: it leaves from (x, y), the top centre of its figure. */
  | { type: 'buddyEnd'; x: number; y: number }
  /** The buddy shot (at an imp). */
  | { type: 'buddyShoot' }
  /** The buddy fell off the screen and jumps back up from below, at x (its middle). */
  | { type: 'buddyReturn'; x: number }
  /** The buddy landed on a calendar: its meeting starts. */
  | { type: 'buddyMeeting' }
  /** Landed on a calendar: the meeting starts. */
  | { type: 'meeting' }
  /** The meeting is over: the player may jump again. */
  | { type: 'meetingEnd' }
  /** Merged a commit of Development; `hash` is its short hash. */
  | { type: 'commit'; x: number; y: number; points: number; hash: string }
  /** Collected a release tag of Development; `number` gives its version (1: v4.3.0). */
  | { type: 'tag'; x: number; y: number; points: number; number: number }
  /** A release tag left the screen uncollected: a hotfix, `points` (negative) are deducted. */
  | { type: 'hotfix'; points: number }
  /** Development is done: its commits and release tags, merged and missed. */
  | { type: 'commitReport'; report: CommitReport }
  /** Stood on a merge platform when its halves met: the merge bonus, at (x, y). */
  | { type: 'merged'; x: number; y: number; points: number }
  /** Collected Claude Code (Development): the game plays for the player. */
  | { type: 'agent'; x: number; y: number }
  | { type: 'agentStart' }
  /** Claude Code is done (`interrupted`: a key took the controls back); the player stands at (x, y), its top centre. */
  | { type: 'agentEnd'; interrupted: boolean; x: number; y: number }
  /** Under Claude Code the player fell off the screen and jumps back up from below, at x (its middle). */
  | { type: 'agentReturn'; x: number }
  /** Collected a toolbox (Operations). */
  | { type: 'toolbox' }
  /** Patched a cable of Operations; `port` is where (PP-03:12). */
  | { type: 'cable'; x: number; y: number; points: number; port: string }
  /** Patched a fibre uplink of Operations: the link is up. */
  | { type: 'uplink'; x: number; y: number; points: number }
  /** A fibre uplink left the screen uncollected: the uplink stays down, `points` (negative) are deducted. */
  | { type: 'uplinkDown'; points: number }
  /** Operations is done: its patch cables and uplinks, patched and missed. */
  | { type: 'cableReport'; report: CableReport }
  /** Collected a UPS (Operations): it bridges the next hit. */
  | { type: 'ups'; x: number; y: number }
  /** The UPS bridged a hit (from an imp, spikes or an exception): no heart lost; the player's top centre at (x, y). */
  | { type: 'upsSave'; x: number; y: number; cause: 'monster' | 'spikes' | 'exception' }
  /** Jumped off a cable trampoline: higher than a jump. */
  | { type: 'trampoline' }
  /** A disk of a RAID platform failed under a landing, or its critical last one dropped. */
  | { type: 'diskFail' }
  /** Landed on a degraded RAID platform with the toolbox: its disks swapped, it is whole again. */
  | { type: 'rebuild'; x: number; y: number; points: number }
  /** Closed a deal of Vertrieb; `sector` is its customer's (PHARMA). */
  | { type: 'deal'; x: number; y: number; points: number; sector: string }
  /** Closed a big deal of Vertrieb. */
  | { type: 'bigDeal'; x: number; y: number; points: number }
  /** A deal is lost: a rival snatched it (at x, y: his top middle), or a big deal left the screen; `points` (negative) are deducted. */
  | { type: 'dealLost'; points: number; snatched: boolean; x: number; y: number }
  /** Vertrieb is done: its deals, closed, lost and missed. */
  | { type: 'dealReport'; report: DealReport }
  /** Collected the revenue curve: the ride up starts; and its end. */
  | { type: 'curve'; x: number; y: number }
  | { type: 'curveEnd' }
  /** Collected a business card: deals nearby fly to the player; and its end. */
  | { type: 'card'; x: number; y: number }
  | { type: 'cardEnd' }
  /** A rival of Vertrieb is about to appear. */
  | { type: 'rivalNear' }
  /** Landed on a price drop. */
  | { type: 'slump' }
  /** The quarter column the player stands on grew to `stage` (1 to 3: Q2 to Q4), or starts to fall back to Q1. */
  | { type: 'quarter'; stage: number }
  | { type: 'quarterReset' }
  /** Delivered a report of Chefsessel with its key figure (`kpi`), or a budget folder. */
  | { type: 'figures'; x: number; y: number; points: number; kpi: string }
  | { type: 'budget'; x: number; y: number; points: number }
  /** A budget folder left the screen: the budget is cut, `points` (negative) are deducted. */
  | { type: 'budgetCut'; points: number }
  /** Chefsessel is done: its figures, delivered and missed. */
  | { type: 'figuresReport'; report: FiguresReport }
  /** Collected a golden parachute; and it caught a fall and paid the severance. */
  | { type: 'goldenChute'; x: number; y: number }
  | { type: 'severance'; points: number }
  /** A desk drawer on screen slid out, or shut. */
  | { type: 'drawerOpen' }
  | { type: 'drawerClose' }
  /** A swivel chair threw the player, or the team mate (`buddy`). */
  | { type: 'swivel'; x: number; y: number; buddy: boolean }
  /**
   * The finale (finale.ts): it starts, the boss rises, the player lands in the chair, the photo; a report
   * of the review with the sound of its pause; the question, a choice, and the answer.
   */
  | { type: 'finale' }
  | { type: 'bossLeaves' }
  | { type: 'chairLand' }
  | { type: 'portrait' }
  | { type: 'review'; sound: GameEvent | null; first: boolean }
  | { type: 'retireQuestion' }
  | { type: 'dialogMove' }
  | { type: 'retire' }
  | { type: 'ascend' }
  /** Collected a power-up of retirement (Rentenhimmel) at (x, y); after a pension raise, `percent` in all. */
  | { type: 'hammock'; x: number; y: number }
  | { type: 'golf'; x: number; y: number }
  | { type: 'cocktail'; x: number; y: number }
  | { type: 'wings'; x: number; y: number }
  | { type: 'hook'; x: number; y: number }
  | { type: 'raise'; x: number; y: number; percent: number }
  | { type: 'cake'; x: number; y: number; points: number }
  /** The hammock, the cocktail and the wings ran out; the hook let go. */
  | { type: 'hammockEnd' }
  | { type: 'cocktailEnd' }
  | { type: 'wingsEnd' }
  | { type: 'hookEnd' }
  /** Fell through the hole of a golf green for the first time, at (x, y). */
  | { type: 'holeInOne'; x: number; y: number; points: number }
  /** A cruise ship sounds its horn: someone came on board. */
  | { type: 'ship' }
  /** A former boss is about to appear; he holds the player with his question (at x, y: his top middle), and lets go. */
  | { type: 'formerBossNear' }
  | { type: 'question'; x: number; y: number }
  | { type: 'questionEnd' }
  /** Collected a remote laptop (Professional Service): remote maintenance starts. */
  | { type: 'laptop'; x: number; y: number }
  /** Remote maintenance shot a VPN tunnel to a ticket. */
  | { type: 'tunnel' }
  /** Remote maintenance ran out. */
  | { type: 'remoteEnd' }
  /** The toolbox ran out. */
  | { type: 'toolboxEnd' }
  /** Landed on a breaking platform with the toolbox: repaired, it carries. */
  | { type: 'repair'; x: number; y: number; points: number }
  | { type: 'jetpackStart' }
  | { type: 'jetpackSputter' }
  | { type: 'jetpackEnd' }
  /** Reached a zone for the first time in this round: the game pauses (zoneChange.ts). */
  | { type: 'zoneChange'; zone: number }
  /** A key of the terminal in the zone change: a character of the command, or Enter. */
  | { type: 'terminalKey'; enter: boolean }
  /** The zone change is over: the round goes on at the start of the zone. */
  | { type: 'zoneEnter'; zone: number }
  | { type: 'introStart' }
  /** The intro passes into a zone (descending). */
  | { type: 'introZone'; zone: number }
  | { type: 'introLand' }
  /** The cheat mode was switched on or off. */
  | { type: 'cheat'; on: boolean }
  /** Done a roadmap item of Produktmanagement; `feature` is its post-it (DARK MODE). */
  | { type: 'roadmap'; x: number; y: number; points: number; feature: string }
  /** Kept a customer promise of Produktmanagement; and one left the screen: broken, `points` (negative) are deducted. */
  | { type: 'promise'; x: number; y: number; points: number }
  | { type: 'promiseBroken'; points: number }
  /** Produktmanagement is done: its roadmap items, done and left in the backlog. */
  | { type: 'roadmapReport'; report: RoadmapReport }
  /** Collected customer praise: no hit costs a heart for a while; a hit bounced off it; it ran out. */
  | { type: 'praise'; x: number; y: number }
  | { type: 'praiseBlock'; x: number; y: number }
  | { type: 'praiseEnd' }
  /** Collected a post-it pad; stuck a post-it (its top middle at x, y); one came off; the pad ran out. */
  | { type: 'notes'; x: number; y: number }
  | { type: 'postit'; x: number; y: number }
  | { type: 'postitOff' }
  | { type: 'notesEnd' }
  /** Standing on "Schnell weiter" cost `points` (negative). */
  | { type: 'hurry'; x: number; y: number; points: number }
  /** Scope creep shrank: "Nur noch ein kleines Feature …". */
  | { type: 'scopeShrink'; x: number; y: number }
  /** "Kommt in Q3" dodged up: Q4. */
  | { type: 'later'; x: number; y: number };

export interface GameState {
  /**
   * The round starts with the intro; the player only takes control once it has landed. Every new
   * zone pauses the game for the zone change.
   */
  phase: 'intro' | 'playing' | 'zoneChange';
  /** Seconds since the start of the round, while in the intro. */
  introTime: number;
  /** Zone the intro currently shows, for its banners. */
  introZone: number;
  /** After the intro, the jump key only counts once it has been released. */
  jumpLocked: boolean;
  player: Player;
  platforms: Platform[];
  monsters: Monster[];
  enemyBullets: EnemyBullet[];
  bullets: Bullet[];
  powerUps: PowerUp[];
  cameraY: number;
  startY: number;
  maxHeight: number;
  kills: number;
  /** Points for defeated monsters (the bonus depends on their behaviour). */
  killPoints: number;
  /** Points from power-ups. */
  bonus: number;
  score: number;
  lives: number;
  /** Highest zone reached in this round (index). */
  zone: number;
  /** Seconds left in which monsters cannot hurt the player. */
  invulnerable: number;
  /** Floating down to the rescue platform after a fall. */
  parachute: boolean;
  /** Seconds of jetpack flight left (0 = none). */
  jetpack: number;
  /** Seconds of the toolbox left (0 = none): breaking platforms get repaired on landing. */
  toolbox: number;
  /** Seconds of remote maintenance left (0 = none): VPN tunnels fix the tickets on screen. */
  remote: number;
  /** Seconds until remote maintenance shoots the next tunnel. */
  tunnelCooldown: number;
  /** The team mate while it helps (Projektmanagement), or null. */
  buddy: Buddy | null;
  /** Claude Code while it asks or plays for the player (Development), or null. */
  agent: Agent | null;
  /** The player said "Ja, nicht mehr fragen" to Claude Code in this round: the next one plays at once. */
  agentAllowed: boolean;
  /** Seconds left of the meeting the player sits in on a calendar (0 = none): no jumping, no walking. */
  meeting: number;
  /** "Rückruf" phones held, up to MAX_CALLBACKS: each makes one fall cost nothing (`recall`). */
  callbacks: number;
  /** UPS held, up to MAX_UPS: it bridges the next hit (`loseHeart`). */
  ups: number;
  /** Seconds of customer praise left (0 = none): hits bounce off (`praiseBlocks`); when the last one did. */
  praise: number;
  praiseBlock: number;
  /** Seconds of the post-it pad left (0 = none); whether ↓ was held in the last frame, and when the last post-it was stuck. */
  notes: number;
  noteKey: boolean;
  lastNote: number;
  /**
   * Roadmap items and customer promises of Produktmanagement, each as it was placed in this world
   * (bottom up) and what became of it: done, in the backlog or still open. Final once the zone is done
   * (`roadmapReport`).
   */
  roadmap: RoadmapState;
  /** Being pulled up on the cord: seconds since the fall, from where to where, and onto which platform. */
  recall: { time: number; fromX: number; fromY: number; toX: number; platformId: number } | null;
  /** The pause at a zone boundary while phase is 'zoneChange'. */
  zoneChange: ZoneChange | null;
  /** Id of the rescue platform while on the parachute. */
  rescueId: number | null;
  over: boolean;
  time: number;
  fireCooldown: number;
  /** Lowest point of the highest step of the climbable chain generated so far. */
  chainTopY: number;
  /** The platforms of that step, for the spike rules. */
  chainTop: Platform[];
  /** Cheat mode: flying freely, no damage, no falling off (see `toggleCheat`). */
  cheat: boolean;
  /** The cheat mode was on at some point of this round: its score is not saved. */
  cheated: boolean;
  /** y of the last monster, keeps monsters at least a screen apart. */
  lastMonsterY: number;
  /** The rivals of Vertrieb (vertrieb.ts), and y of the last one, which keeps them a screen apart. */
  rivals: Rival[];
  lastRivalY: number;
  /** y of the last power-up per kind, for the minimum distance between them. */
  lastPowerUpY: Record<PowerUpKind, number>;
  /** Power-ups placed per kind in this world, for those at fixed places (`fixedSpawn`) and the milestone numbers. */
  powerUpsPlaced: Record<PowerUpKind, number>;
  /**
   * Rating stars of the hotline: collected, and missed (left the screen at the bottom). Once nothing
   * of the hotline is on screen any more, the rating is final (`satisfaction`).
   */
  stars: { collected: number; missed: number; final: boolean };
  /**
   * Tickets of Professional Service: fixed, left open and escalated (see `TicketReport`). Final once
   * the zone is done (`ticketReport`).
   */
  tickets: TicketReport & { final: boolean };
  /**
   * Milestones of Projektmanagement: reached, and missed (left the screen at the bottom). The plan has
   * MILESTONE_COUNT; final once the zone is done (`milestoneReport`).
   */
  milestones: { reached: number; missed: number; final: boolean };
  /**
   * Commits and release tags of Development, each as it was placed in this world (bottom up) and what
   * became of it: merged, missed (left the screen at the bottom) or still open. Final once the zone is
   * done (`commitReport`).
   */
  commits: { items: (CommitItem & { id: number; y: number })[]; final: boolean };
  /**
   * Patch cables and fibre uplinks of Operations, each as it was placed in this world (bottom up) and
   * what became of it: patched, missed (left the screen at the bottom) or still open. Final once the zone
   * is done (`cableReport`).
   */
  cables: { items: (CableItem & { id: number; y: number })[]; final: boolean };
  /**
   * Deals and big deals of Vertrieb, each as it was placed in this world (bottom up) and what became of
   * it: closed, lost, missed or still open. Final once the zone is done (`dealReport`).
   */
  deals: DealState;
  /** Seconds of the revenue curve left (0 = none), and its trail, which fades after the ride. */
  curve: number;
  curveTrail: CurveTrail | null;
  /** Seconds of the business card left (0 = none): deals nearby fly to the player. */
  card: number;
  /**
   * Reports and budget folders of Chefsessel, each as it was placed in this world (bottom up) and what
   * became of it: delivered, missed or still open. Final once the zone is done (`figuresReport`).
   */
  figures: FiguresState;
  /** Golden parachutes held (0 or 1): the next fall costs no heart. The canopy is gold while one is open. */
  goldenChutes: number;
  goldParachute: boolean;
  /** The throws of a swivel chair still drifting the player or the team mate sideways. */
  throws: { player: Throw | null; buddy: Throw | null };
  /** Every report a zone change showed so far, for the finale's review; and whether the finale has been. */
  reports: ZoneReport[];
  finaleDone: boolean;
  /** Rentenhimmel (rentenhimmel.ts): its rides, the cocktail, the pension and the former bosses. */
  retirement: Retirement;
  nextId: number;
  /** The world comes from this seed (seed.ts): each step of the chain gets its own random numbers from it. */
  seed: number;
  /** Steps of the climbable chain generated so far. */
  chainSteps: number;
  /** Ways back up from a rescue platform generated so far (`fillRange`). */
  fills: number;
  /**
   * Platforms, imps and power-ups that left the screen at the bottom, as they were then. Only the
   * cheat mode, which can fly back down to the start, brings them back.
   */
  leftBehind: { platforms: Platform[]; monsters: Monster[]; powerUps: PowerUp[] };
  events: GameEvent[];
}

interface PowerUpType {
  /** Chance per chain platform, at `height` (px above the start). */
  chance: (state: GameState, height: number) => number;
  /** Minimum distance to the last power-up of the same kind, in px. */
  minDistance: number;
  /** Lowest height (px) at which it appears, and the height from which on it no longer does. */
  minHeight: number;
  maxHeight?: number;
  collect: (state: GameState, powerUp: PowerUp) => void;
}

/**
 * Every power-up is one entry here; the game loop needs no changes for a new one. The order is the
 * order of the spawn checks: the rare jetpack first, so the frequent points do not crowd it out.
 */
/** Random numbers for where the power-ups of FIXED_SPAWNS are due (`fixedHeights`). */
const FIXED_STREAM = 3;
/** Room (px) a due power-up of FIXED_SPAWNS keeps up to the end of its part of the zone, to find a standing platform. */
const FIXED_SLACK = 1500;
/**
 * The parts of the stars and tickets: from the zone's edge at the bottom up to 850 m of the zone, as
 * the project plan, so the last one has room before the edge at the top, also when it comes late
 * (where standing platforms are few: also with DIFFICULTY_RISES).
 */
const COLLECTIBLE_PARTS = { start: ZONE_EDGE, span: 8500 };
/**
 * Power-ups that do not come by chance but a fixed number of times, in one zone (index into ZONES):
 * once in each part of it, from a height the seed picks (`fixedHeights`). `slack`: room (px) each keeps
 * up to the end of its part, and its minimum distance to the last one of its kind (default FIXED_SLACK).
 * `start` and `span`: the parts cover the zone from here (px above its bottom, default 0) up to here
 * (default the whole zone). Hearts and the jetpack stay chance.
 * New entries go at the end: the position picks the random numbers of a kind.
 */
const FIXED_SPAWNS: Partial<Record<PowerUpKind, { zone: number; count: number; slack?: number; start?: number; span?: number }>> = {
  callback: { zone: 0, count: 3 }, // hotline: three, so the limit of two held phones matters
  laptop: { zone: 1, count: 2 }, // Professional Service
  toolbox: { zone: 4, count: 2 }, // Operations
  milestone: { zone: 2, count: MILESTONE_COUNT, slack: MILESTONE_SLACK, span: MILESTONE_SPAN }, // Projektmanagement: the project plan
  buddy: { zone: 2, count: 2 }, // Projektmanagement
  star: { zone: 0, count: STAR_COUNT, slack: 200, ...COLLECTIBLE_PARTS }, // the hotline's customers
  prio: { zone: 1, count: PRIO_COUNT, slack: 300, ...COLLECTIBLE_PARTS }, // Professional Service
  ticket: { zone: 1, count: TICKET_COUNT, slack: 100, ...COLLECTIBLE_PARTS },
  agent: { zone: 3, count: 2 }, // Development: Claude Code
  tag: { zone: 3, count: TAG_COUNT, slack: 300, ...COLLECTIBLE_PARTS }, // Development: the release tags
  commit: { zone: 3, count: COMMIT_COUNT, slack: 100, ...COLLECTIBLE_PARTS },
  ups: { zone: 4, count: 2 }, // Operations: the UPS
  uplink: { zone: 4, count: UPLINK_COUNT, slack: 300, ...COLLECTIBLE_PARTS }, // Operations: the fibre uplinks
  cable: { zone: 4, count: CABLE_COUNT, slack: 100, ...COLLECTIBLE_PARTS },
  curve: { zone: 5, count: 2 }, // Vertrieb: the revenue curve
  card: { zone: 5, count: 2 }, // Vertrieb: the business card
  bigDeal: { zone: 5, count: BIG_DEAL_COUNT, slack: 300, ...COLLECTIBLE_PARTS }, // Vertrieb: the big deals
  deal: { zone: 5, count: DEAL_COUNT, slack: 100, ...COLLECTIBLE_PARTS },
  praise: { zone: 6, count: 2 }, // Produktmanagement: customer praise
  notes: { zone: 6, count: 2 }, // Produktmanagement: the post-it pad
  promise: { zone: 6, count: PROMISE_COUNT, slack: 300, ...COLLECTIBLE_PARTS }, // Produktmanagement: the customer promises
  roadmap: { zone: 6, count: ROADMAP_COUNT, slack: 100, ...COLLECTIBLE_PARTS },
  goldenChute: { zone: 7, count: 2 }, // Chefsessel: the golden parachute
  budget: { zone: 7, count: BUDGET_COUNT, slack: 300, ...COLLECTIBLE_PARTS }, // Chefsessel: the budget folders
  figures: { zone: 7, count: FIGURES_COUNT, slack: 100, ...COLLECTIBLE_PARTS },
};

const POWER_UPS: Record<PowerUpKind, PowerUpType> = {
  jetpack: {
    chance: () => 0.004,
    minDistance: 5000,
    minHeight: 3000,
    // Collected by the player or the team mate: both get one.
    collect: (state) => {
      state.jetpack = JETPACK_DURATION;
      state.player.standingOn = null;
      if (state.buddy) {
        Object.assign(state.buddy, { jetpack: JETPACK_DURATION, standingOn: null, aim: null, meeting: 0 });
      }
      state.events.push({ type: 'jetpackStart' });
    },
  },
  heart: {
    // The more hearts are missing, the likelier a heart: a second chance without giving it away.
    chance: (state) => [0.005, 0.015, 0.03][Math.min(2, MAX_LIVES - state.lives)],
    minDistance: 800,
    minHeight: 0,
    collect: (state, powerUp) => {
      if (state.lives < MAX_LIVES) {
        state.lives++;
        state.events.push({ type: 'heart' });
      } else {
        state.bonus += HEART_BONUS;
        state.events.push({ type: 'heartBonus', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y, points: HEART_BONUS });
      }
    },
  },
  // "Rückruf" phone: an extra life for one fall (see `recall`). Only in the hotline, in place of the
  // points power-up there, three times (`FIXED_SPAWNS`); the player holds up to two and keeps them
  // beyond the hotline.
  callback: {
    ...fixedSpawn('callback'),
    collect: (state, powerUp) => {
      if (state.callbacks < MAX_CALLBACKS) {
        state.callbacks++;
        state.events.push({ type: 'callback' });
      } else {
        state.bonus += HEART_BONUS;
        state.events.push({ type: 'heartBonus', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y, points: HEART_BONUS });
      }
    },
  },
  // The most frequent power-up; its look depends on the zone, the effect does not.
  points: {
    // Only in zones with a motif for it: a zone with a collectible of its own leaves it out (zones.ts).
    chance: (_, height) => (ZONES[zoneIndexAtPx(height)].pointsSkin ? 0.02 : 0),
    minDistance: 300,
    // From zone 6 on: the hotline has the "Rückruf" phone in its place, Professional Service its tickets
    // and the laptop, Projektmanagement its milestones and the team mate, Development its commits and
    // Claude Code, Operations its patch cables and the UPS.
    minHeight: OPERATIONS_TOP,
    collect: (state, powerUp) => {
      state.bonus += POINTS_BONUS;
      state.events.push({ type: 'points', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y, points: POINTS_BONUS });
    },
  },
  // Only in the hotline, STAR_COUNT at fixed places (`FIXED_SPAWNS`): every star is a satisfied customer.
  star: {
    ...fixedSpawn('star', (state) => !state.stars.final),
    collect: (state, powerUp) => {
      state.bonus += STAR_BONUS;
      if (!state.stars.final) {
        state.stars.collected++;
      }
      state.events.push({ type: 'star', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y, points: STAR_BONUS });
    },
  },
  // Only in Operations, twice (`FIXED_SPAWNS`): 20 s of repairing breaking platforms.
  toolbox: {
    ...fixedSpawn('toolbox'),
    collect: (state) => {
      state.toolbox = TOOLBOX_DURATION; // a second one fills it up again
      state.events.push({ type: 'toolbox' });
    },
  },
  // Only in Professional Service, twice (`FIXED_SPAWNS`): 15 s of remote maintenance (`remoteMaintenance`).
  laptop: {
    ...fixedSpawn('laptop'),
    collect: (state, powerUp) => {
      state.remote = REMOTE_DURATION; // a second one fills it up again
      state.events.push({ type: 'laptop', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y });
    },
  },
  // Only in Professional Service, PRIO_COUNT at fixed places (`FIXED_SPAWNS`): a priority ticket blinks
  // red; missed, it escalates and costs points (`leaveTickets`). Before the tickets: it goes first when both are due.
  prio: {
    ...fixedSpawn('prio', (state) => !state.tickets.final),
    collect: (state, powerUp) => fixTicket(state, powerUp, 'prio', PRIO_BONUS),
  },
  // The collectible of Professional Service, TICKET_COUNT at fixed places (`FIXED_SPAWNS`): every ticket is a fixed fault.
  ticket: {
    ...fixedSpawn('ticket', (state) => !state.tickets.final),
    collect: (state, powerUp) => fixTicket(state, powerUp, 'ticket', TICKET_BONUS),
  },
  // The collectible of Projektmanagement: the project plan's milestones, MILESTONE_COUNT at fixed places
  // (`FIXED_SPAWNS`), one in each part of the zone.
  milestone: {
    ...fixedSpawn('milestone'),
    collect: (state, powerUp) => {
      state.bonus += MILESTONE_BONUS;
      if (!state.milestones.final) {
        state.milestones.reached++;
      }
      state.events.push({ type: 'milestone', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y, points: MILESTONE_BONUS, number: powerUp.milestone ?? 0 });
    },
  },
  // Only in Projektmanagement, twice (`FIXED_SPAWNS`): 30 s of a team mate fetching power-ups (`teamwork`).
  buddy: {
    ...fixedSpawn('buddy'),
    collect: (state, powerUp) => {
      const x = powerUp.x + POWER_UP_SIZE / 2;
      if (state.buddy) {
        state.buddy.time = BUDDY_DURATION; // a second one fills it up again
      } else {
        state.buddy = newBuddy(x - PLAYER_WIDTH / 2, powerUp.y, state.player.facing); // drops in where the resource was
      }
      state.events.push({ type: 'buddy', x, y: powerUp.y });
    },
  },
  // Only in Development, twice (`FIXED_SPAWNS`): AGENT_DURATION seconds of Claude Code playing (`pilot`).
  agent: {
    ...fixedSpawn('agent'),
    collect: (state, powerUp) => {
      state.events.push({ type: 'agent', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y });
      if (state.agent) {
        if (!state.agent.asking) {
          state.agent.time = AGENT_DURATION; // a second one fills it up again (asking, it waits anyway)
        }
        return;
      }
      // It asks first, unless the player already said "Ja, nicht mehr fragen" in this round.
      state.agent = newAgent(!state.agentAllowed);
      if (state.agentAllowed) {
        state.events.push({ type: 'agentStart' });
      }
    },
  },
  // Only in Development, TAG_COUNT at fixed places (`FIXED_SPAWNS`): a release tag; missed, it needs a
  // hotfix and costs points (`leaveCommits`). Before the commits: it goes first when both are due.
  tag: {
    ...fixedSpawn('tag', (state) => !state.commits.final),
    collect: (state, powerUp) => {
      mergeCommit(state, powerUp, TAG_BONUS);
      state.events.push({ type: 'tag', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y, points: TAG_BONUS, number: powerUp.tag ?? 0 });
    },
  },
  // The collectible of Development, COMMIT_COUNT at fixed places (`FIXED_SPAWNS`): every commit collected is merged.
  commit: {
    ...fixedSpawn('commit', (state) => !state.commits.final),
    collect: (state, powerUp) => {
      mergeCommit(state, powerUp, COMMIT_BONUS);
      state.events.push({ type: 'commit', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y, points: COMMIT_BONUS, hash: powerUp.hash ?? '' });
    },
  },
  // Only in Operations, twice (`FIXED_SPAWNS`): the UPS bridges the next hit (`loseHeart`). The player
  // holds one and keeps it beyond Operations; another one gives points instead.
  ups: {
    ...fixedSpawn('ups'),
    collect: (state, powerUp) => {
      if (state.ups < MAX_UPS) {
        state.ups++;
        state.events.push({ type: 'ups', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y });
      } else {
        state.bonus += HEART_BONUS;
        state.events.push({ type: 'heartBonus', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y, points: HEART_BONUS });
      }
    },
  },
  // Only in Operations, UPLINK_COUNT at fixed places (`FIXED_SPAWNS`): a fibre patch cable for an uplink
  // port; missed, the uplink stays down and costs points (`leaveCables`). Before the copper cables: it goes
  // first when both are due.
  uplink: {
    ...fixedSpawn('uplink', (state) => !state.cables.final),
    collect: (state, powerUp) => {
      patchCable(state, powerUp, UPLINK_BONUS);
      state.events.push({ type: 'uplink', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y, points: UPLINK_BONUS });
    },
  },
  // The collectible of Operations, CABLE_COUNT at fixed places (`FIXED_SPAWNS`): every cable collected patches a port.
  cable: {
    ...fixedSpawn('cable', (state) => !state.cables.final),
    collect: (state, powerUp) => {
      patchCable(state, powerUp, CABLE_BONUS);
      state.events.push({ type: 'cable', x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y, points: CABLE_BONUS, port: powerUp.port ?? '' });
    },
  },
  // Only in Vertrieb, twice each (`FIXED_SPAWNS`): the revenue curve, a turbo ride up that collects
  // everything (`ride`), and the business card, which pulls in the deals nearby (`pullDeals`).
  curve: { ...fixedSpawn('curve'), collect: (state, powerUp) => startCurve(state, powerUp) },
  card: { ...fixedSpawn('card'), collect: (state, powerUp) => startCard(state, powerUp) },
  // The collectible of Vertrieb, DEAL_COUNT deals and BIG_DEAL_COUNT big deals at fixed places
  // (`FIXED_SPAWNS`); missed, a big deal costs points (`leaveDeals`). The big deal goes first when both are due.
  bigDeal: { ...fixedSpawn('bigDeal', (state) => !state.deals.final), collect: (state, powerUp) => closeDeal(state, powerUp) },
  deal: { ...fixedSpawn('deal', (state) => !state.deals.final), collect: (state, powerUp) => closeDeal(state, powerUp) },
  // Only in Produktmanagement, twice each (`FIXED_SPAWNS`): customer praise, a shield for a while
  // (`praiseBlocks`), and the post-it pad, which sticks post-its under the feet (produktmanagement.ts).
  praise: { ...fixedSpawn('praise'), collect: (state, powerUp) => startPraise(state, powerUp) },
  notes: { ...fixedSpawn('notes'), collect: (state, powerUp) => startNotes(state, powerUp) },
  // The collectible of Produktmanagement, ROADMAP_COUNT roadmap items and PROMISE_COUNT customer promises at
  // fixed places (`FIXED_SPAWNS`); missed, a promise costs points (`leaveRoadmap`). The promise goes first when both are due.
  promise: { ...fixedSpawn('promise', (state) => !state.roadmap.final), collect: (state, powerUp) => collectRoadmap(state, powerUp) },
  roadmap: { ...fixedSpawn('roadmap', (state) => !state.roadmap.final), collect: (state, powerUp) => collectRoadmap(state, powerUp) },
  // Only in Chefsessel, twice (`FIXED_SPAWNS`): the golden parachute catches the next fall with a severance
  // (`severance`). The player holds one and keeps it beyond Chefsessel; another one gives points instead.
  goldenChute: { ...fixedSpawn('goldenChute'), collect: (state, powerUp) => collectGoldenChute(state, powerUp) },
  // The collectible of Chefsessel, FIGURES_COUNT reports and BUDGET_COUNT budget folders at fixed places
  // (`FIXED_SPAWNS`); missed, a budget folder costs points (`leaveFigures`). The folder goes first when both are due.
  budget: { ...fixedSpawn('budget', (state) => !state.figures.final), collect: (state, powerUp) => deliverFigure(state, powerUp) },
  figures: { ...fixedSpawn('figures', (state) => !state.figures.final), collect: (state, powerUp) => deliverFigure(state, powerUp) },
  // Only in Rentenhimmel, in turn every 250 to 400 m (`retirementChance`): the hammock, the golf club,
  // the cocktail, the angel wings, the fishing hook and, rarer, the pension raise (rentenhimmel.ts).
  hammock: retirementSpawn('hammock'),
  golf: retirementSpawn('golf'),
  cocktail: retirementSpawn('cocktail'),
  wings: retirementSpawn('wings'),
  hook: retirementSpawn('hook'),
  raise: retirementSpawn('raise'),
  // Coffee and cake: the frequent points of Rentenhimmel, in place of the points power-up.
  cake: {
    chance: (_, height) => cakeChance(height),
    minDistance: CAKE_SPACING,
    minHeight: (ZONES.length - 1) * ZONE_HEIGHT_PX,
    collect: (state, powerUp) => collectRetirement(state, powerUp),
  },
};

/** Spawn rule of a power-up of retirement: only in the endless last zone, when it is due and its turn (`retirementChance`). */
function retirementSpawn(kind: PowerUpKind): PowerUpType {
  return {
    chance: (state, height) => retirementChance(state, kind, height),
    minDistance: 0,
    minHeight: (ZONES.length - 1) * ZONE_HEIGHT_PX,
    collect: (state, powerUp) => collectRetirement(state, powerUp),
  };
}

/**
 * The heights (px) from which on a power-up of FIXED_SPAWNS is due: one in each part of its zone (from
 * `start` to `span` divided into `count` equal parts), where exactly comes from the seed. Each leaves
 * its slack up to its part's end, so a standing platform for it comes in time; none in the zone's edges.
 */
export function fixedHeights(seed: number, kind: PowerUpKind): number[] {
  const spawn = FIXED_SPAWNS[kind];
  if (!spawn) {
    return [];
  }
  const random = seededRandom(mixSeed(seed, FIXED_STREAM, Object.keys(FIXED_SPAWNS).indexOf(kind)));
  const bottom = spawn.zone * ZONE_HEIGHT_PX;
  const top = bottom + ZONE_HEIGHT_PX;
  const start = spawn.start ?? 0;
  const part = ((spawn.span ?? ZONE_HEIGHT_PX) - start) / spawn.count;
  const slack = spawn.slack ?? FIXED_SLACK;
  return Array.from({ length: spawn.count }, (_, i) => {
    const from = Math.max(bottom + start + i * part, bottom + ZONE_EDGE);
    const to = Math.min(bottom + start + (i + 1) * part, top - ZONE_EDGE) - slack;
    return from + random() * (to - from);
  });
}

/**
 * Spawn rule of a power-up of FIXED_SPAWNS: only in its zone, and there on the first standing chain
 * platform once fewer are placed than are due at its height (`fixedHeights`). Counting, not comparing
 * heights: one that came late (no standing platform in time) does not swallow the next. `open`: none
 * any more once it says no (a zone's report is final).
 */
function fixedSpawn(kind: PowerUpKind, open: (state: GameState) => boolean = () => true): Pick<PowerUpType, 'chance' | 'minDistance' | 'minHeight' | 'maxHeight'> {
  const { zone, slack = FIXED_SLACK } = FIXED_SPAWNS[kind]!;
  return {
    chance: (state, height) => {
      if (!open(state)) {
        return 0;
      }
      const due = fixedHeights(state.seed, kind).filter((h) => height >= h).length;
      return state.powerUpsPlaced[kind] < due ? 1 : 0;
    },
    minDistance: slack,
    minHeight: zone * ZONE_HEIGHT_PX,
    maxHeight: (zone + 1) * ZONE_HEIGHT_PX,
  };
}

/** Within ZONE_EDGE of a zone boundary: nothing to collect or to fear there (see ZONE_EDGE). */
export function nearZoneEdge(height: number): boolean {
  const inZone = ((height % ZONE_HEIGHT_PX) + ZONE_HEIGHT_PX) % ZONE_HEIGHT_PX;
  return inZone < ZONE_EDGE || inZone > ZONE_HEIGHT_PX - ZONE_EDGE;
}

/** Whether something between the y coordinates `top` and `bottom` reaches within ZONE_EDGE of a zone boundary. */
function touchesZoneEdge(state: GameState, top: number, bottom: number): boolean {
  return nearZoneEdge(state.startY - top) || nearZoneEdge(state.startY - bottom);
}

/** A ticket or priority ticket collected: points, and a fixed fault until the report is final. */
function fixTicket(state: GameState, powerUp: PowerUp, kind: 'ticket' | 'prio', points: number) {
  state.bonus += points;
  if (!state.tickets.final) {
    state.tickets.fixed++;
  }
  state.events.push({ type: kind, x: powerUp.x + POWER_UP_SIZE / 2, y: powerUp.y, points });
}

/** The tickets of Professional Service as reported, or null before the first ticket was passed. */
export function ticketReport(tickets: TicketReport): TicketReport | null {
  const { fixed, open, escalated } = tickets;
  return fixed + open + escalated === 0 ? null : { fixed, open, escalated };
}

/** The stars of the hotline: collected of its STAR_COUNT, or null before the first one was passed. */
export function starReport(stars: GameState['stars']): StarReport | null {
  return stars.collected + stars.missed === 0 ? null : { collected: stars.collected, total: STAR_COUNT };
}

/**
 * Customer satisfaction of the hotline: every collected star is a satisfied customer (5 stars), every
 * missed one an unhappy customer (1 star); the average, or null before the first star was passed.
 */
export function satisfaction(stars: GameState['stars']): number | null {
  const passed = stars.collected + stars.missed;
  return passed === 0 ? null : 1 + (4 * stars.collected) / passed;
}

/** A commit or release tag collected: points, and merged until the report is final. */
function mergeCommit(state: GameState, powerUp: PowerUp, points: number) {
  state.bonus += points;
  const item = state.commits.final ? undefined : state.commits.items.find((i) => i.id === powerUp.id);
  if (item) {
    item.status = 'merged';
  }
}

/** The short hash of the n-th commit of a world (1, 2, …): 7 hex digits from the seed. */
export function commitHash(seed: number, n: number): string {
  return mixSeed(seed, HASH_STREAM, n).toString(16).padStart(8, '0').slice(0, 7);
}

/**
 * The commits of Development: merged (release tags included) of COMMIT_TOTAL, each placed one in the
 * order it lay; null before the first one was passed.
 */
export function commitReport(commits: GameState['commits']): CommitReport | null {
  const passed = commits.items.filter((i) => i.status !== 'open').length;
  if (passed === 0) {
    return null;
  }
  return {
    merged: commits.items.filter((i) => i.status === 'merged').length,
    total: COMMIT_TOTAL,
    tags: TAG_COUNT,
    items: commits.items.map(({ tag, color, status }) => ({ tag, color, status })),
  };
}

/** Merged commits and release tags so far: the count in the HUD. */
export function mergedCommits(state: GameState): number {
  return state.commits.items.filter((i) => i.status === 'merged').length;
}

/** A patch cable or fibre uplink collected: points, and patched until the report is final. */
function patchCable(state: GameState, powerUp: PowerUp, points: number) {
  state.bonus += points;
  const item = state.cables.final ? undefined : state.cables.items.find((i) => i.id === powerUp.id);
  if (item) {
    item.status = 'patched';
  }
}

/** The port of the n-th patch cable of a world (1, 2, …) and its colour, from the seed: "PP-03:12", one of six panels of 24 ports. */
export function cablePort(seed: number, n: number): { port: string; color: string } {
  const value = mixSeed(seed, PORT_STREAM, n);
  const panel = 1 + (value % 6);
  const port = 1 + (Math.floor(value / 6) % 24);
  return { port: `PP-0${panel}:${String(port).padStart(2, '0')}`, color: CABLE_COLORS[Math.floor(value / 144) % CABLE_COLORS.length] };
}

/**
 * The patch cables of Operations: patched (uplinks included) of CABLE_TOTAL, each placed one in the
 * order it lay; null before the first one was passed.
 */
export function cableReport(cables: GameState['cables']): CableReport | null {
  const passed = cables.items.filter((i) => i.status !== 'open').length;
  if (passed === 0) {
    return null;
  }
  return {
    patched: cables.items.filter((i) => i.status === 'patched').length,
    total: CABLE_TOTAL,
    uplinks: UPLINK_COUNT,
    items: cables.items.map(({ uplink, color, status }) => ({ uplink, color, status })),
  };
}

/** Patched cables and uplinks so far: the count in the HUD. */
export function patchedCables(state: GameState): number {
  return state.cables.items.filter((i) => i.status === 'patched').length;
}

/** The milestones of Projektmanagement: reached of the plan's MILESTONE_COUNT, or null before the first one was passed. */
export function milestoneReport(milestones: GameState['milestones']): MilestoneReport | null {
  return milestones.reached + milestones.missed === 0 ? null : { reached: milestones.reached, total: MILESTONE_COUNT };
}

/** What the zones' collectibles brought in a round (so far): for the game-over screen. */
export interface ZoneResults {
  /** Customer satisfaction of the hotline, 1 to 5, and its stars. */
  satisfaction: number | null;
  stars: StarReport | null;
  tickets: TicketReport | null;
  milestones: MilestoneReport | null;
  commits: CommitReport | null;
  cables: CableReport | null;
  deals: DealReport | null;
  roadmap: RoadmapReport | null;
  figures: FiguresReport | null;
}

export function zoneResults(state: GameState): ZoneResults {
  return {
    satisfaction: satisfaction(state.stars),
    stars: starReport(state.stars),
    tickets: ticketReport(state.tickets),
    milestones: milestoneReport(state.milestones),
    commits: commitReport(state.commits),
    cables: cableReport(state.cables),
    deals: dealReport(state.deals),
    roadmap: roadmapReport(state.roadmap),
    figures: figuresReport(state.figures),
  };
}

/** Seconds into the freeze cycle of a "Bitte warten" cloud: it carries below CLOUD_CARRY, then it is frozen. */
export function cloudCycle(platform: Platform, time: number): number {
  return (((time + platform.phase) % CLOUD_CYCLE) + CLOUD_CYCLE) % CLOUD_CYCLE;
}

/** A frozen "Bitte warten" cloud carries nothing: whoever lands on it or stands on it falls through. */
export function frozen(platform: Platform, time: number): boolean {
  return platform.kind === 'cloud' && cloudCycle(platform, time) >= CLOUD_CARRY;
}

/** Seconds into a cycle of `length` that started `phase` seconds before the clock's 0. */
function cycleTime(time: number, phase: number, length: number): number {
  return (((time + phase) % length) + length) % length;
}

/** Seconds into the cycle of a branch curve: it waits at its first node, runs, waits at the second, runs back. */
export function branchCycle(platform: Platform, time: number): number {
  return cycleTime(time, platform.phase, BRANCH_CYCLE);
}

/** How far along its way from the first node to the second a branch curve is at `time`: 0 to 1, linear in time. */
export function branchProgress(platform: Platform, time: number): number {
  const t = branchCycle(platform, time);
  if (t < BRANCH_HOLD) {
    return 0;
  }
  if (t < BRANCH_HOLD + BRANCH_TRAVEL) {
    return (t - BRANCH_HOLD) / BRANCH_TRAVEL;
  }
  if (t < 2 * BRANCH_HOLD + BRANCH_TRAVEL) {
    return 1;
  }
  return 1 - (t - 2 * BRANCH_HOLD - BRANCH_TRAVEL) / BRANCH_TRAVEL;
}

/**
 * Where a branch curve is at a point of its way (0 to 1): up linearly, sideways slow at both ends
 * (smoothstep), together the S of a branch in a git graph.
 */
export function branchPoint(platform: Platform, progress: number): { x: number; y: number } {
  const { fromX, toX, rise } = platform.branch!;
  return { x: fromX + (toX - fromX) * smoothstep(progress), y: platform.baseY - rise * progress };
}

/** Seconds into the cycle of a merge platform: 0 is when its halves meet. */
export function mergeCycle(platform: Platform, time: number): number {
  return cycleTime(time, platform.phase, MERGE_CYCLE);
}

/** How far apart the halves of a merge platform are at `time`: 0 together, 1 MERGE_SPREAD between them. */
export function mergeSpread(platform: Platform, time: number): number {
  const t = mergeCycle(platform, time);
  if (t < MERGE_HOLD) {
    return 0;
  }
  if (t < MERGE_HOLD + MERGE_MOVE) {
    return smoothstep((t - MERGE_HOLD) / MERGE_MOVE);
  }
  if (t < MERGE_HOLD + MERGE_MOVE + MERGE_APART) {
    return 1;
  }
  return smoothstep(1 - (t - MERGE_HOLD - MERGE_MOVE - MERGE_APART) / MERGE_MOVE);
}

/** Where a platform that runs on a clock (branch curve, merge half) is at `time`. */
function glide(platform: Platform, time: number): { x: number; y: number } {
  if (platform.branch) {
    return branchPoint(platform, branchProgress(platform, time));
  }
  const { centre, side } = platform.merge!;
  const offset = (mergeSpread(platform, time) * MERGE_SPREAD) / 2;
  return { x: side < 0 ? centre - MERGE_HALF - offset : centre + offset, y: platform.y };
}

/** Whether a platform moves: then no spikes beside it, no power-up on it. */
function moves(platform: Platform): boolean {
  return platform.vx !== 0 || platform.kind === 'vertical' || platform.kind === 'branch' || platform.kind === 'merge' || platform.kind === 'slump' || platform.kind === 'quarter' || platform.kind === 'drawer';
}

/**
 * Where a platform will be `ahead` seconds from now (its left edge and top): for the team mate and
 * Claude Code, which jump for where a platform will be when they come down. Moving platforms turn at
 * the screen edges, vertical ones swing, branch curves and merge halves run on their clocks.
 */
export function platformAt(state: GameState, platform: Platform, ahead: number): { x: number; y: number } {
  if (platform.broken) {
    return { x: platform.x, y: platform.y };
  }
  if (platform.kind === 'branch' || platform.kind === 'merge') {
    return glide(platform, state.time + ahead);
  }
  if (platform.kind === 'vertical') {
    return { x: platform.x, y: platform.baseY + Math.sin(platform.phase + platform.omega * ahead) * VERTICAL_AMPLITUDE };
  }
  if (platform.kind === 'quarter') {
    return { x: platform.x, y: platform.baseY - quarterLift(platform, state.time + ahead) };
  }
  if (platform.vx !== 0) {
    // Back and forth between the edges: a triangle wave.
    const room = WORLD_WIDTH - platform.width;
    const along = cycleTime(platform.x + platform.vx * ahead, 0, 2 * room);
    return { x: along <= room ? along : 2 * room - along, y: platform.y };
  }
  return { x: platform.x, y: platform.y };
}

export function createInput(): Input {
  return { left: false, right: false, jump: false, fire: false, skip: false, up: false, down: false, interrupt: false, escape: false, pointer: null };
}

/** A new round; its world comes from `seed`, the same seed gives the same platforms and imps. */
export function createGame(seed: number = Math.floor(Math.random() * 2 ** 32), options: { intro?: boolean } = {}): GameState {
  const startPlatform: Platform = {
    id: 1,
    x: (WORLD_WIDTH - PLATFORM_WIDTH) / 2,
    y: VIEW_HEIGHT - START_PLATFORM_OFFSET,
    width: PLATFORM_WIDTH,
    kind: 'normal',
    vx: 0,
    dx: 0,
    belt: 0,
    spring: false,
    broken: false,
    fallVelocity: 0,
    crumble: -1,
    baseY: VIEW_HEIGHT - START_PLATFORM_OFFSET,
    phase: 0,
    omega: 0,
  };
  const playerY = startPlatform.y - PLAYER_HEIGHT;
  const state: GameState = {
    phase: 'playing',
    introTime: 0,
    introZone: ZONES.length - 1,
    jumpLocked: false,
    player: {
      x: (WORLD_WIDTH - PLAYER_WIDTH) / 2,
      y: playerY,
      vx: 0,
      vy: 0,
      facing: 1,
      standingOn: startPlatform.id,
      hit: false,
      shootPose: 0,
    },
    ...startOfWorld(startPlatform),
    enemyBullets: [],
    bullets: [],
    cameraY: 0,
    startY: playerY,
    maxHeight: 0,
    kills: 0,
    killPoints: 0,
    bonus: 0,
    score: 0,
    lives: MAX_LIVES,
    zone: 0,
    invulnerable: 0,
    parachute: false,
    jetpack: 0,
    toolbox: 0,
    remote: 0,
    tunnelCooldown: 0,
    buddy: null,
    agent: null,
    agentAllowed: false,
    meeting: 0,
    callbacks: 0,
    ups: 0,
    praise: 0,
    praiseBlock: -Infinity,
    notes: 0,
    noteKey: false,
    lastNote: -Infinity,
    roadmap: { items: [], final: false },
    recall: null,
    zoneChange: null,
    rescueId: null,
    over: false,
    time: 0,
    fireCooldown: 0,
    cheat: false,
    cheated: false,
    stars: { collected: 0, missed: 0, final: false },
    tickets: { fixed: 0, open: 0, escalated: 0, final: false },
    milestones: { reached: 0, missed: 0, final: false },
    commits: { items: [], final: false },
    cables: { items: [], final: false },
    deals: { items: [], final: false },
    curve: 0,
    curveTrail: null,
    card: 0,
    figures: { items: [], final: false },
    goldenChutes: 0,
    goldParachute: false,
    throws: { player: null, buddy: null },
    reports: [],
    finaleDone: false,
    nextId: 2,
    seed,
    fills: 0,
    leftBehind: { platforms: [], monsters: [], powerUps: [] },
    events: [],
  };
  generatePlatforms(state);
  if (options.intro) {
    state.phase = 'intro';
    state.player.standingOn = null;
    state.events.push({ type: 'introStart' }, { type: 'introZone', zone: state.introZone });
    updateIntro(state, createInput(), 0);
    // The way down shows the map of this seed, from the boss chair to the start (updateIntro).
    generatePlatforms(state);
  }
  return state;
}

/** The world before its first generated step: only the start platform. */
function startOfWorld(startPlatform: Platform) {
  return {
    platforms: [startPlatform],
    monsters: [] as Monster[],
    powerUps: [] as PowerUp[],
    chainTopY: startPlatform.y,
    chainTop: [startPlatform],
    chainSteps: 0,
    lastMonsterY: 0,
    rivals: [] as Rival[],
    lastRivalY: 0,
    retirement: newRetirement(),
    lastPowerUpY: perPowerUp(Infinity),
    powerUpsPlaced: perPowerUp(0),
  };
}

/** The same value for every kind of power-up. */
function perPowerUp<T>(value: T): Record<PowerUpKind, T> {
  return Object.fromEntries(Object.keys(POWER_UPS).map((kind) => [kind, value])) as Record<PowerUpKind, T>;
}

/** Height of the player above the start, in pixels. */
export function heightOf(state: GameState): number {
  return state.startY - state.player.y;
}

export function update(state: GameState, input: Input, dt: number): void {
  if (state.over) {
    return;
  }
  if (state.phase === 'zoneChange') {
    updateZoneChange(state, input, dt); // the world stands still, its clock too
    return;
  }
  state.time += dt;
  if (state.phase === 'intro') {
    updateIntro(state, input, dt);
    return;
  }
  // After the intro the held jump key does not count until it is released.
  if (!input.jump) {
    state.jumpLocked = false;
  }
  if (state.jumpLocked) {
    input = { ...input, jump: false };
  }
  state.fireCooldown = Math.max(0, state.fireCooldown - dt);
  state.invulnerable = Math.max(0, state.invulnerable - dt);
  if (state.toolbox > 0) {
    state.toolbox = Math.max(0, state.toolbox - dt);
    if (state.toolbox === 0) {
      state.events.push({ type: 'toolboxEnd' });
    }
  }
  tickVertrieb(state, dt);
  tickChefsessel(state, dt);
  tickRentenhimmel(state, dt);
  const player = state.player;
  player.shootPose = Math.max(0, player.shootPose - dt);
  runAgent(state, input, dt);
  // Claude Code plays, unless the cheat mode flies: then the keys steer.
  const control = agentPlays(state) && !state.cheat ? pilot(state, dt) : keys(input);

  if (control.fire && state.fireCooldown === 0 && !player.hit && !state.parachute && !state.recall && state.jetpack === 0 && state.curve === 0) {
    state.bullets.push({ id: state.nextId++, x: player.x + PLAYER_WIDTH / 2, y: player.y });
    state.fireCooldown = FIRE_COOLDOWN;
    player.shootPose = 0.2;
    state.events.push({ type: 'shoot' });
  }

  const previousY = player.y;
  movePlatforms(state, dt);
  tickProduktmanagement(state, input.down, dt); // praise, post-its, "Schnell weiter"
  if (state.recall) {
    pullUp(state, dt);
  } else if (state.parachute) {
    floatDown(state, control, dt);
  } else if (state.jetpack > 0) {
    fly(state, control, dt);
  } else if (state.curve > 0) {
    ride(state, control.move, dt);
  } else if (retiredRide(state)) {
    rideRetired(state, control.move, control.jump, input.down, dt); // hammock, wings, hook, question (rentenhimmel.ts)
  } else if (state.cheat) {
    cheatFly(state, input, dt);
  } else {
    movePlayer(state, control, dt);
  }
  moveMonsters(state, previousY, dt);
  moveRivals(state, previousY, dt);
  moveBullets(state, dt);
  moveEnemyBullets(state, dt);
  magnet(state, dt);
  collectPowerUps(state);
  remoteMaintenance(state, dt);
  attendMeeting(state, dt); // after everything that can knock the player off the calendar

  if (state.parachute) {
    // The camera follows the player down, for the first time; eased, so it does not jump.
    state.cameraY += (player.y - VIEW_HEIGHT * 0.4 - state.cameraY) * Math.min(1, dt * 6);
  } else if (state.cheat && state.jetpack === 0) {
    // Up and down with the player, but down only as far as the start (cameraY 0) at most.
    const followed = clamp(state.cameraY, player.y - VIEW_HEIGHT * 0.6, player.y - VIEW_HEIGHT * 0.4);
    state.cameraY = Math.min(followed, Math.max(state.cameraY, 0));
  } else if (!player.hit) {
    state.cameraY = Math.min(state.cameraY, player.y - VIEW_HEIGHT * 0.4);
  }
  teamwork(state, dt); // after the camera: the team mate keeps to the screen as it is now
  if (!player.hit) {
    state.maxHeight = Math.max(state.maxHeight, heightOf(state));
  }
  const zone = zoneIndexAtPx(state.maxHeight);
  if (zone > state.zone) {
    state.zone = zone;
    startZoneChange(state, zone);
  }
  generatePlatforms(state);
  if (state.cheat) {
    bringBack(state);
  }
  removeBelowScreen(state);
  updateRentenhimmel(state, previousY, dt); // former bosses, golf holes, ship horns, the pension
  // After what left the screen: escalated priority tickets cost points. The score never goes below 0.
  state.score = Math.max(0, Math.floor(state.maxHeight / PIXELS_PER_POINT) + state.killPoints + state.bonus);

  if (!state.parachute && !state.recall && player.y > state.cameraY + VIEW_HEIGHT) {
    fellOff(state);
  }
}

/**
 * A new zone: the game pauses (zoneChange.ts). What the jetpack is pulling in arrives first. The
 * first zone change makes the hotline's rating final, the second the ticket report of Professional
 * Service, the third the milestones of Projektmanagement, the fourth the commits of Development, the
 * fifth the patch cables of Operations, the sixth the deals of Vertrieb, the seventh the roadmap of
 * Produktmanagement; the pause shows them. Each report shown goes into `state.reports`. At the end of
 * Chefsessel its figures go there only: the finale comes instead of the pause and shows them last in its
 * review (finale.ts).
 */
function startZoneChange(state: GameState, zone: number) {
  state.events.push({ type: 'zoneChange', zone });
  collectAll(state, state.powerUps.filter((p) => p.pulled));
  const rating = finishHotline(state);
  const tickets = zone >= 2 ? finishService(state) : null;
  const milestones = zone >= 3 ? finishProject(state) : null;
  const commits = zone >= 4 ? finishDevelopment(state) : null;
  const cables = zone >= 5 ? finishOperations(state) : null;
  const deals = zone >= 6 ? finishVertrieb(state) : null;
  const roadmap = zone >= 7 ? finishProduktmanagement(state) : null;
  const figures = zone >= 8 ? finishChefsessel(state) : null;
  const summary: ZoneSummary | null =
    rating !== null
      ? { kind: 'satisfaction', rating, stars: starReport(state.stars)! }
      : tickets !== null
        ? { kind: 'tickets', report: tickets }
        : milestones !== null
          ? { kind: 'milestones', report: milestones }
          : commits !== null
            ? { kind: 'commits', report: commits }
            : cables !== null
              ? { kind: 'cables', report: cables }
              : deals !== null
                ? { kind: 'deals', report: deals }
                : roadmap !== null
                  ? { kind: 'roadmap', report: roadmap }
                  : figures !== null
                    ? { kind: 'figures', report: figures }
                    : null;
  if (summary !== null) {
    state.reports.push({ zone, summary, sound: reportSound(state, summary) });
  }
  const finale = startFinale(state, zone);
  state.phase = 'zoneChange';
  state.zoneChange = finale ? { zone, time: 0, summary: null, finale } : { zone, time: 0, summary };
}

/** The event a report made its sound with (the stamp and fanfare when everything was collected). */
function reportSound(state: GameState, summary: ZoneSummary): GameEvent | null {
  const made = (event: GameEvent) => (summary.kind === 'satisfaction' ? event.type === 'satisfaction' : 'report' in event && event.report === summary.report);
  return state.events.find(made) ?? null;
}

/**
 * The zone change runs its clock; key clicks for the typed characters and Enter. When the terminal
 * window closes, the player is put at the start of the zone; then the round goes on. Skipping jumps
 * to the closing window.
 */
function updateZoneChange(state: GameState, input: Input, dt: number) {
  const change = state.zoneChange!;
  if (change.finale && updateFinale(state, input, dt)) {
    return; // the finale first (finale.ts), then the terminal as at any zone change
  }
  const timeline = zoneChangeTimeline(change.zone, change.summary);
  const skip = input.skip && change.time >= ZONE_CHANGE_SKIP_GRACE && change.time < timeline.close;
  // Skipped keys stay silent: the clock goes straight to the closing window.
  const before = skip ? timeline.close : change.time;
  change.time = before + dt;
  for (let i = typedCount(timeline, before); i < typedCount(timeline, change.time); i++) {
    state.events.push({ type: 'terminalKey', enter: false });
  }
  if (before < timeline.enter && change.time >= timeline.enter) {
    state.events.push({ type: 'terminalKey', enter: true });
  }
  if (skip || (before < timeline.close && change.time >= timeline.close)) {
    placeAtZoneStart(state, change.zone);
  }
  if (change.time >= timeline.end) {
    state.phase = 'playing';
    state.zoneChange = null;
    state.jumpLocked = input.jump;
    state.events.push({ type: 'zoneEnter', zone: change.zone });
  }
}

/**
 * The start of a zone, like the start of the round: a platform at the zone boundary near the bottom
 * edge of the screen, the player standing on it (on the jetpack or in cheat mode flying on from there).
 * The chain reaches across the boundary without a gap, so its next step is in reach. If the zone has
 * its start platform already (the round's start, or the cheat mode back in a zone), that one again.
 */
function placeAtZoneStart(state: GameState, zone: number) {
  const y = zoneStartY(state, zone);
  const platform = state.platforms.find((p) => p.y === y && p.kind === 'normal') ?? startPlatform(state, y);
  const player = state.player;
  player.x = platform.x + (PLATFORM_WIDTH - PLAYER_WIDTH) / 2;
  player.y = y - PLAYER_HEIGHT;
  player.vx = 0;
  player.vy = 0;
  player.shootPose = 0;
  player.standingOn = state.jetpack > 0 || state.curve > 0 || state.cheat ? null : platform.id;
  state.cameraY = Math.min(state.cameraY, y + START_PLATFORM_OFFSET - VIEW_HEIGHT);
  state.bullets = [];
  state.enemyBullets = [];
  state.invulnerable = Math.max(state.invulnerable, LANDING_INVULNERABILITY);
  state.meeting = 0; // no meeting carried along to a normal platform
  settleRetirement(state);
  if (state.agent) {
    Object.assign(state.agent, { stood: 0, aim: null }); // Claude Code goes on from here
  }
  if (state.buddy) {
    // The team mate comes along: on the start platform too, beside the player.
    const buddy = state.buddy;
    const [min, max] = stance(platform);
    Object.assign(buddy, { x: clamp(buddyHome(state, buddy).x, min, max), y: player.y, vx: 0, vy: 0, standingOn: platform.id, stood: 0, aim: null, meeting: 0 });
  }
  generatePlatforms(state);
  removeBelowScreen(state);
}

/** y of the start platform of a zone: the player stands on it at exactly zone · 1000 m. */
function zoneStartY(state: GameState, zone: number): number {
  return state.startY - zone * ZONE_HEIGHT_PX + PLAYER_HEIGHT;
}

function startPlatform(state: GameState, y: number): Platform {
  const platform = newPlatform(state, 0, y, 'normal');
  platform.x = freeX(state, y, PLATFORM_WIDTH, (WORLD_WIDTH - PLATFORM_WIDTH) / 2);
  state.platforms.push(platform);
  return platform;
}

/**
 * x for a new platform of `width` at height y: `preferred` if that place is free, otherwise the
 * nearest free one (or `preferred` if there is none). Free: no platform right beside it at about the
 * same height, and no spikes above it within a jump, where the player would come down on them.
 */
function freeX(state: GameState, y: number, width: number, preferred: number): number {
  const max = WORLD_WIDTH - width;
  const start = clamp(preferred, 0, max);
  const besideX = (x: number, p: Platform, spare: number) => x - spare < p.x + p.width && x + width + spare > p.x;
  const blocked = (x: number) =>
    state.platforms.some(
      (p) =>
        !p.broken &&
        ((Math.abs(p.y - y) < 3 * PLATFORM_HEIGHT && besideX(x, p, FEET_INSET)) ||
          (p.kind === 'spiked' && p.y < y && y - p.y < JUMP_APEX && besideX(x, p, PLAYER_WIDTH))),
    );
  for (let step = 0; step <= max; step += 10) {
    for (const x of [start - step, start + step]) {
      if (x >= 0 && x <= max && !blocked(x)) {
        return x;
      }
    }
  }
  return start;
}

/**
 * The intro: the camera glides from the boss's chair down to the start (ease-in-out) over the map of
 * the seed, the player hangs on the parachute. No physics, no input except skipping, no score.
 */
function updateIntro(state: GameState, input: Input, dt: number) {
  state.introTime += dt;
  if (input.skip) {
    state.introTime = Math.max(state.introTime, INTRO_SKIP_TO);
  }
  const player = state.player;
  const progress = Math.min(1, state.introTime / INTRO_DURATION);
  const eased = (1 - Math.cos(Math.PI * progress)) / 2;
  const top = state.startY - INTRO_START_M * PIXELS_PER_METER - INTRO_HANG;
  state.cameraY = top * (1 - eased);
  // In the upper part of the screen, above the zone banners; in the last second and a half down to
  // the start platform.
  const landing = Math.min(1, Math.max(0, (state.introTime - (INTRO_DURATION - 1.5)) / 1.5));
  const offset = INTRO_HANG + (state.startY - INTRO_HANG) * landing * landing;
  player.x = (WORLD_WIDTH - PLAYER_WIDTH) / 2;
  player.y = state.cameraY + offset;
  player.vx = 0;
  player.vy = PARACHUTE_SPEED;

  const zone = zoneIndexAtPx(state.startY - (state.cameraY + VIEW_HEIGHT / 2));
  if (zone !== state.introZone) {
    state.introZone = zone;
    state.events.push({ type: 'introZone', zone });
  }

  if (state.introTime >= INTRO_DURATION) {
    state.phase = 'playing';
    state.cameraY = 0;
    // The world starts over and is generated again while climbing: the same platforms and imps as
    // shown on the way down, but the power-ups now depend on the hearts the player has then.
    Object.assign(state, startOfWorld(state.platforms[0]));
    generatePlatforms(state);
    state.deals.items = []; // the deals of the way down go with them, placed again on the way up
    state.roadmap.items = []; // the roadmap of the way down goes with it, placed again on the way up
    state.figures.items = []; // the figures of the way down go with it, placed again on the way up
    player.y = state.startY;
    player.vy = 0;
    player.standingOn = state.platforms[0].id;
    state.jumpLocked = input.jump;
    state.events.push({ type: 'introLand' });
  }
}

function movePlatforms(state: GameState, dt: number) {
  for (const platform of state.platforms) {
    if (platform.crumble > 0) {
      platform.crumble = Math.max(0, platform.crumble - dt);
      if (platform.crumble === 0) {
        platform.broken = true;
        state.events.push({ type: 'break' });
      }
    }
    if (platform.kind === 'vertical' && !platform.broken) {
      platform.phase += platform.omega * dt;
      platform.y = platform.baseY + Math.sin(platform.phase) * VERTICAL_AMPLITUDE;
    }
    if (platform.later) {
      dodge(state, platform); // "Kommt in Q3" (produktmanagement.ts)
    }
    if (platform.broken) {
      platform.fallVelocity += GRAVITY * dt;
      platform.y += platform.fallVelocity * dt;
      platform.dx = 0;
      continue;
    }
    if (platform.kind === 'slump' || platform.kind === 'quarter') {
      moveSalesPlatform(state, platform, dt); // up and down only (vertrieb.ts)
      platform.dx = 0;
      continue;
    }
    if (platform.drawer) {
      moveDrawer(state, platform); // out of its desk and back in (chefsessel.ts)
      continue;
    }
    if (platform.branch || platform.merge) {
      const oldX = platform.x;
      Object.assign(platform, glide(platform, state.time));
      platform.dx = platform.x - oldX;
      if (platform.merge?.side === 1 && mergeCycle(platform, state.time) < mergeCycle(platform, state.time - dt)) {
        merged(state, platform);
      }
      continue;
    }
    if (platform.vx === 0) {
      platform.dx = 0;
      continue;
    }
    const oldX = platform.x;
    platform.x += platform.vx * dt;
    if (platform.x < 0) {
      platform.x = -platform.x;
      platform.vx = Math.abs(platform.vx);
    } else if (platform.x > WORLD_WIDTH - platform.width) {
      platform.x = 2 * (WORLD_WIDTH - platform.width) - platform.x;
      platform.vx = -Math.abs(platform.vx);
    }
    platform.dx = platform.x - oldX;
  }
}

/**
 * The halves of a merge platform met (`right` is the right one): whoever stands on one gets the merge
 * bonus, once per merge platform. Only the player (under Claude Code too), not the team mate.
 */
function merged(state: GameState, right: Platform) {
  const left = state.platforms.find((p) => p.id === right.merge!.partner);
  const player = state.player;
  const on = player.standingOn === right.id || (left !== undefined && player.standingOn === left.id);
  if (!on || right.merge!.paid || player.hit) {
    return;
  }
  right.merge!.paid = true;
  if (left?.merge) {
    left.merge.paid = true;
  }
  state.bonus += MERGE_BONUS;
  state.events.push({ type: 'merged', x: right.x, y: right.y, points: MERGE_BONUS });
}

function feetOverlap(player: Player, platform: Platform): boolean {
  return player.x + PLAYER_WIDTH - FEET_INSET > platform.x && player.x + FEET_INSET < platform.x + platform.width && !overHole(platform, player.x);
}

/** Quick acceleration towards the target speed; `direction` from −1 (left) to 1 (right). */
export function steer(player: Player, direction: number, dt: number) {
  player.vx += (direction * MOVE_SPEED - player.vx) * Math.min(1, dt * 12);
  if (Math.abs(direction) > 0.1) {
    player.facing = direction > 0 ? 1 : -1;
  }
  player.x += player.vx * dt;
}

/** What the keys say. */
function keys(input: Input): Control {
  return { move: Number(input.right) - Number(input.left), jump: input.jump, fire: input.fire };
}

function movePlayer(state: GameState, input: Control, dt: number) {
  const player = state.player;

  // Horizontal: wrap around the screen edges. In a meeting the player sits still.
  steer(player, player.hit || state.meeting > 0 ? 0 : input.move, dt);

  if (player.standingOn !== null) {
    const platform = state.platforms.find((p) => p.id === player.standingOn);
    if (platform && !platform.broken) {
      player.x += platform.dx + platform.belt * dt; // a moving platform or a conveyor belt carries the player
    }
    if (!platform || platform.broken || frozen(platform, state.time) || !feetOverlap(player, platform)) {
      player.standingOn = null; // walked off the edge, or the cloud froze
    } else if (input.jump && !player.hit && state.meeting === 0) {
      jumpOff(state, platform);
    } else {
      player.y = platform.y - PLAYER_HEIGHT;
      player.vy = 0;
    }
  }
  wrap(player);

  if (player.standingOn !== null) {
    return;
  }

  const previousFeet = player.y + PLAYER_HEIGHT;
  player.vy += GRAVITY * dt;
  player.y += player.vy * dt;
  const feet = player.y + PLAYER_HEIGHT;
  if (player.vy <= 0 || player.hit) {
    return;
  }

  // Landing: the feet crossed the top of a platform in this frame; the highest one wins.
  let landing: Platform | undefined;
  for (const platform of state.platforms) {
    if (!platform.broken && !frozen(platform, state.time) && previousFeet <= platform.y && feet >= platform.y && feetOverlap(player, platform)) {
      if (!landing || platform.y < landing.y) {
        landing = platform;
      }
    }
  }
  if (!landing) {
    return;
  }
  if (landing.kind === 'breaking') {
    if (state.toolbox === 0) {
      landing.broken = true; // no support: the player falls through
      state.events.push({ type: 'break' });
      return;
    }
    repair(state, landing);
  }
  player.y = landing.y - PLAYER_HEIGHT;
  if (landing.kind === 'spiked') {
    // Ouch: one heart less (unless invulnerable), but the player bounces off as usual.
    if (vulnerable(state)) {
      loseHeart(state, 'spikes');
      if (player.hit) {
        return;
      }
    }
    player.vy = -JUMP_VELOCITY;
    return;
  }
  if (landing.kind === 'calendar') {
    // A meeting: the player sits it out on the calendar, whatever the keys say (`attendMeeting`).
    player.vx = 0;
    player.vy = 0;
    player.standingOn = landing.id;
    state.meeting = MEETING_DURATION;
    state.events.push({ type: 'meeting' });
    return;
  }
  if (landing.kind === 'crumbling' && landing.crumble < 0) {
    landing.crumble = CRUMBLE_DELAY;
  }
  landOn(state, landing, player.x);
  if (landing.swivel) {
    spinOff(state, landing, 'player'); // a spring jump with a throw to one side (chefsessel.ts)
  } else if (landing.spring) {
    player.vy = -SPRING_VELOCITY;
    state.events.push({ type: 'spring' });
  } else if (input.jump) {
    jumpOff(state, landing);
  } else {
    player.vy = 0;
    player.standingOn = landing.id;
  }
}

/** The player jumps off a platform: up as fast as it lets them (`takeOff`), and the platform reacts (`leave`). */
function jumpOff(state: GameState, platform: Platform) {
  const player = state.player;
  player.standingOn = null;
  player.vy = -takeOff(platform);
  state.events.push({ type: platform.kind === 'trampoline' ? 'trampoline' : 'jump' });
  leave(state, platform);
}

/** How fast a figure leaves a platform it jumps off: a cable trampoline throws it higher. */
function takeOff(platform: Platform): number {
  return platform.kind === 'trampoline' ? TRAMPOLINE_VELOCITY : JUMP_VELOCITY;
}

/**
 * A figure (the player, the team mate) at x (left edge) landed on a platform that reacts to it: a cable
 * trampoline gives and swings, a RAID platform loses a disk (`landOnRaid`).
 */
function landOn(state: GameState, platform: Platform, x: number) {
  settle(platform); // "Kommt in Q3" stays where it is
  if (platform.cable) {
    platform.cable.twang = state.time;
  }
  if (platform.raid) {
    landOnRaid(state, platform, x + PLAYER_WIDTH / 2);
  }
  if (platform.kind === 'slump') {
    state.events.push({ type: 'slump' }); // it starts to sink (vertrieb.ts)
  }
}

/**
 * A figure jumped off a platform: a vanishing one is gone, the critical last disk of a RAID platform
 * drops, a cable trampoline swings back.
 */
function leave(state: GameState, platform: Platform) {
  if (platform.kind === 'vanishing') {
    vanish(state, platform);
  } else if (platform.raid?.critical) {
    platform.broken = true; // falls (`movePlatforms`)
    state.events.push({ type: 'diskFail' });
  } else if (platform.cable) {
    platform.cable.twang = state.time;
  } else if (platform.kind === 'scope') {
    shrinkScope(state, platform); // "Nur noch ein kleines Feature …"
  }
}

/**
 * Someone landed on a RAID platform, the middle of their feet at x. With the toolbox it is rebuilt if a
 * disk is missing (hot swap: all disks back, REPAIR_BONUS), and nothing fails. Otherwise the disk
 * farthest from x fails and falls out; with only one left, that one becomes critical: it carries, but
 * drops when jumped off (`leave`).
 */
function landOnRaid(state: GameState, platform: Platform, x: number) {
  const raid = platform.raid!;
  if (state.toolbox > 0) {
    if (raid.to - raid.from < RAID_DISKS || raid.critical) {
      Object.assign(raid, { from: 0, to: RAID_DISKS, critical: false });
      fitRaid(platform);
      state.bonus += REPAIR_BONUS;
      state.events.push({ type: 'rebuild', x: platform.x + platform.width / 2, y: platform.y, points: REPAIR_BONUS });
    }
    return;
  }
  if (raid.to - raid.from === 1) {
    raid.critical = true;
    return;
  }
  const disk = x < platform.x + platform.width / 2 ? raid.to - 1 : raid.from; // the far end
  if (disk === raid.from) {
    raid.from++;
  } else {
    raid.to--;
  }
  raid.failed.push({ disk, time: state.time });
  fitRaid(platform);
  state.events.push({ type: 'diskFail' });
}

/** A RAID platform is as wide as the disks it has left, from the first of them. */
function fitRaid(platform: Platform) {
  const raid = platform.raid!;
  platform.x = raid.left + raid.from * RAID_DISK;
  platform.width = (raid.to - raid.from) * RAID_DISK;
}

/**
 * The meeting on a calendar runs its time, then the player may jump again. Off the calendar (hit by an
 * imp, the jetpack, the cheat mode) it is over at once.
 */
function attendMeeting(state: GameState, dt: number) {
  if (state.meeting === 0) {
    return;
  }
  state.meeting = state.player.standingOn === null ? 0 : Math.max(0, state.meeting - dt);
  if (state.meeting === 0) {
    state.events.push({ type: 'meetingEnd' });
  }
}

/** With the toolbox a breaking platform is repaired on landing: from now on it carries, for good. */
function repair(state: GameState, platform: Platform) {
  platform.kind = 'repaired';
  state.bonus += REPAIR_BONUS;
  state.events.push({ type: 'repair', x: platform.x + platform.width / 2, y: platform.y, points: REPAIR_BONUS });
}

/** A vanishing platform carries exactly once: it is gone as soon as the player jumps off. */
function vanish(state: GameState, platform: Platform) {
  state.platforms = state.platforms.filter((p) => p !== platform);
  state.events.push({ type: 'vanish' });
}

export function wrap(player: Player) {
  const center = player.x + PLAYER_WIDTH / 2;
  if (center < 0) {
    player.x += WORLD_WIDTH;
  } else if (center > WORLD_WIDTH) {
    player.x -= WORLD_WIDTH;
  }
}

/** Fell below the screen: called back with the "Rückruf" phone, else the parachute, or game over with the last heart. */
function fellOff(state: GameState) {
  if (state.player.hit) {
    state.over = true; // already dead
    return;
  }
  if (agentPlays(state)) {
    agentReturn(state);
    return;
  }
  // A golden parachute catches the fall first, with the severance (chefsessel.ts); then the "Rückruf" phone.
  const golden = severance(state);
  if (!golden && state.callbacks > 0) {
    recall(state);
    return;
  }
  if (!golden) {
    state.lives--;
  }
  if (state.lives === 0) {
    state.events.push({ type: 'hurt', cause: 'fall' }, { type: 'death' });
    state.over = true;
    return;
  }
  if (!golden) {
    state.events.push({ type: 'hurt', cause: 'fall' });
  }
  state.events.push({ type: 'parachuteOpen' });
  const player = state.player;
  const oldBottom = state.cameraY + VIEW_HEIGHT;
  const rescue = newPlatform(state, 0, oldBottom + PARACHUTE_DROP, 'rescue', RESCUE_PLATFORM_WIDTH);
  rescue.x = clamp(player.x + PLAYER_WIDTH / 2 - RESCUE_PLATFORM_WIDTH / 2, 0, WORLD_WIDTH - RESCUE_PLATFORM_WIDTH);
  state.platforms.push(rescue);
  state.rescueId = rescue.id;
  state.parachute = true;
  player.standingOn = null;
  player.vy = PARACHUTE_SPEED;

  // The way back up replaces what was left behind there, so the cheat mode does not bring back both.
  const deeper = (thing: { y: number }) => thing.y > rescue.y;
  const left = state.leftBehind;
  left.platforms = left.platforms.filter(deeper);
  left.monsters = left.monsters.filter(deeper);
  left.powerUps = left.powerUps.filter(deeper);

  // The way back up: the platforms below the old screen were removed, fill the gap again.
  // Broken platforms fall away and do not count.
  const lowest = Math.max(...state.platforms.filter((p) => supports(p) && !p.broken && p !== rescue && p.y < oldBottom + 100).map(lowestPoint));
  fillRange(state, rescue.y, Number.isFinite(lowest) ? lowest : Math.max(state.chainTopY, state.cameraY - VIEW_HEIGHT), rescue);
}

/**
 * Jetpack flight: straight up at a fixed speed, steerable, no platforms, no jumping or shooting,
 * invulnerable. When it ends the player gets a normal jump and a moment of invulnerability.
 */
function fly(state: GameState, input: Control, dt: number) {
  const player = state.player;
  steer(player, input.move, dt);
  wrap(player);
  player.vy = -JETPACK_SPEED;
  player.y += player.vy * dt;
  const before = state.jetpack;
  state.jetpack = Math.max(0, state.jetpack - dt);
  if (before > JETPACK_SPUTTER && state.jetpack <= JETPACK_SPUTTER) {
    state.events.push({ type: 'jetpackSputter' });
  }
  if (state.jetpack === 0) {
    player.vy = -JUMP_VELOCITY;
    state.invulnerable = Math.max(state.invulnerable, JETPACK_LANDING_INVULNERABILITY);
    state.events.push({ type: 'jetpackEnd' });
  }
}

/**
 * Fell off with a "Rückruf" phone: no heart lost, no parachute. A platform appears near the bottom
 * edge of the screen, below the player if that place is free; the handset comes down on its cord and
 * pulls the player up onto it (`pullUp`). The chain on screen goes on from there without a gap.
 */
function recall(state: GameState) {
  const player = state.player;
  state.callbacks--;
  const y = state.cameraY + VIEW_HEIGHT - RECALL_PLATFORM_OFFSET;
  const platform = newPlatform(state, 0, y, 'rescue', RESCUE_PLATFORM_WIDTH);
  platform.x = freeX(state, y, RESCUE_PLATFORM_WIDTH, player.x + PLAYER_WIDTH / 2 - RESCUE_PLATFORM_WIDTH / 2);
  state.platforms.push(platform);
  const fromY = state.cameraY + VIEW_HEIGHT;
  state.recall = { time: 0, fromX: player.x, fromY, toX: clamp(player.x, platform.x, platform.x + platform.width - PLAYER_WIDTH), platformId: platform.id };
  player.standingOn = null;
  player.vx = 0;
  player.vy = 0;
  player.y = fromY;
  state.events.push({ type: 'recall' });
}

/** First the handset comes down, then the cord pulls the player up onto the platform, a little beyond and back. */
function pullUp(state: GameState, dt: number) {
  const recall = state.recall!;
  const player = state.player;
  const platform = state.platforms.find((p) => p.id === recall.platformId)!;
  recall.time += dt;
  const pull = clamp((recall.time - RECALL_LOWER) / RECALL_PULL, 0, 1);
  const target = platform.y - PLAYER_HEIGHT;
  player.x = recall.fromX + (recall.toX - recall.fromX) * easeInOut(pull);
  player.y = recall.fromY + (target - recall.fromY) * easeOutBack(pull);
  if (recall.time >= RECALL_DURATION) {
    player.x = recall.toX;
    player.y = target;
    player.vy = 0;
    player.standingOn = platform.id;
    state.recall = null;
    state.invulnerable = Math.max(state.invulnerable, LANDING_INVULNERABILITY);
    state.events.push({ type: 'recallLand', x: player.x + PLAYER_WIDTH / 2, y: player.y });
  }
}

/**
 * Switches the cheat mode (debug mode) on or off: the player flies freely with the arrow keys and
 * Space, up and back down to the start, passes through monsters and exceptions and cannot fall off
 * the screen. Only while playing and alive. Marks the round as cheated, so its score is not saved.
 */
export function toggleCheat(state: GameState): void {
  if (state.phase !== 'playing' || state.over || state.player.hit) {
    return;
  }
  state.cheat = !state.cheat;
  state.cheated = true;
  state.player.standingOn = null;
  state.player.vy = 0; // switched off: falls from here like after a jump
  state.events.push({ type: 'cheat', on: state.cheat });
}

/**
 * Cheat mode, keys 1 to 8: straight to the start of a zone (0 is the hotline), up or down, as if flown
 * there at once. On the way up the world is built as when climbing (the seed's map) and left behind;
 * the zones passed are finished without the pause of the zone change, their reports final. On the way
 * down what was left behind comes back. The player hovers over the zone's start platform at exactly
 * zone · 1000 m, the team mate beside; background, music and banner are the zone's. The highest point
 * starts there again, so a lower zone lowers the score (the round is not saved anyway). The way is
 * silent: no escalations or reports, only the fanfare of the zone.
 */
export function jumpToZone(state: GameState, zone: number): void {
  if (!state.cheat || state.phase !== 'playing' || state.over || state.player.hit || state.parachute || state.recall || !ZONES[zone]) {
    return;
  }
  const silentFrom = state.events.length;
  collectAll(state, state.powerUps.filter((p) => p.pulled));
  const cameraY = zoneStartY(state, zone) + START_PLATFORM_OFFSET - VIEW_HEIGHT;
  while (state.cameraY > cameraY) {
    // Up one screen at a time, as when flying: the chain grows, what is passed is left behind.
    state.cameraY = Math.max(cameraY, state.cameraY - VIEW_HEIGHT);
    generatePlatforms(state);
    removeBelowScreen(state);
  }
  state.cameraY = cameraY;
  bringBack(state);
  if (zone >= 1) {
    finishHotline(state);
  }
  if (zone >= 2) {
    finishService(state);
  }
  if (zone >= 3) {
    finishProject(state);
  }
  if (zone >= 4) {
    finishDevelopment(state);
  }
  if (zone >= 5) {
    finishOperations(state);
  }
  if (zone >= 6) {
    finishVertrieb(state);
  }
  if (zone >= 7) {
    finishProduktmanagement(state);
  }
  if (zone >= 8) {
    finishChefsessel(state);
    state.finaleDone = true; // jumped past it: no finale
  }
  state.zone = zone;
  placeAtZoneStart(state, zone);
  state.maxHeight = heightOf(state);
  state.events.length = silentFrom;
  state.events.push({ type: 'zoneEnter', zone });
}

/** Cheat mode: up and down at a fixed speed, steerable, no gravity and no platforms. */
function cheatFly(state: GameState, input: Input, dt: number) {
  const player = state.player;
  player.standingOn = null;
  steer(player, Number(input.right) - Number(input.left), dt);
  wrap(player);
  player.vy = (Number(input.down) - Number(input.up || input.jump)) * CHEAT_FLY_SPEED;
  player.y += player.vy * dt;
  // The camera follows down to the start at most (update): the bottom edge of that screen is the floor.
  player.y = Math.min(player.y, Math.max(state.cameraY, 0) + VIEW_HEIGHT - PLAYER_HEIGHT);
}

/** Sinking slowly on the parachute; steerable, but no jumping and no shooting. */
function floatDown(state: GameState, input: Control, dt: number) {
  const player = state.player;
  steer(player, input.move, dt);
  wrap(player);
  player.vy = PARACHUTE_SPEED;
  player.y += PARACHUTE_SPEED * dt;

  const rescue = state.platforms.find((p) => p.id === state.rescueId)!;
  const target = clamp(player.x + PLAYER_WIDTH / 2 - rescue.width / 2, 0, WORLD_WIDTH - rescue.width);
  const step = clamp(target - rescue.x, -RESCUE_PLATFORM_SPEED * dt, RESCUE_PLATFORM_SPEED * dt);
  rescue.x += step;
  rescue.dx = step;

  if (player.y + PLAYER_HEIGHT >= rescue.y) {
    // Landed; if the player outran the platform, the feet still end up on it.
    player.x = clamp(player.x, rescue.x - PLAYER_WIDTH + FEET_INSET + 1, rescue.x + rescue.width - FEET_INSET - 1);
    player.y = rescue.y - PLAYER_HEIGHT;
    player.vy = 0;
    player.standingOn = rescue.id;
    state.parachute = false;
    state.rescueId = null;
    state.invulnerable = LANDING_INVULNERABILITY;
    state.events.push({ type: 'parachuteLand' });
  }
}

function moveMonsters(state: GameState, previousPlayerY: number, dt: number) {
  const player = state.player;
  const killed = new Set<number>();
  for (const monster of state.monsters) {
    monster.flash = Math.max(0, monster.flash - dt);
    moveMonster(state, monster, dt);
    if (!monster.announced && monster.y + MONSTER_HEIGHT > state.cameraY - MONSTER_WARNING_DISTANCE) {
      monster.announced = true;
      state.events.push({ type: 'monsterNear', kind: monster.kind });
    }
    // On the jetpack and in cheat mode the player flies through monsters.
    if (player.hit || state.parachute || state.recall || state.jetpack > 0 || state.curve > 0 || state.cheat || !overlaps(player.x, player.y, PLAYER_WIDTH, PLAYER_HEIGHT, monster.x, monster.y, MONSTER_WIDTH, MONSTER_HEIGHT, 6)) {
      continue;
    }
    if (player.vy > 0 && previousPlayerY + PLAYER_HEIGHT <= monster.y + MONSTER_HEIGHT / 2) {
      // Jumped on top of it.
      killed.add(monster.id);
      killMonster(state, monster, 'stomp');
      player.vy = -JUMP_VELOCITY;
      player.standingOn = null;
    } else if (vulnerable(state)) {
      hurt(state, monster);
    }
  }
  if (killed.size > 0) {
    state.monsters = state.monsters.filter((m) => !killed.has(m.id));
  }
}

function moveMonster(state: GameState, monster: Monster, dt: number) {
  const t = state.time;
  const onScreen = monster.y + MONSTER_HEIGHT > state.cameraY && monster.y < state.cameraY + VIEW_HEIGHT;
  switch (monster.kind) {
    case 'wobbler':
      monster.x = monster.baseX + Math.sin(t * 2 + monster.phase) * 30;
      break;
    case 'flyer':
      // Across the screen and back, slightly up and down.
      monster.x += monster.vx * dt;
      if (monster.x < 0 || monster.x > WORLD_WIDTH - MONSTER_WIDTH) {
        monster.x = clamp(monster.x, 0, WORLD_WIDTH - MONSTER_WIDTH);
        monster.vx = -monster.vx;
      }
      monster.y = monster.baseY + Math.sin(t * 3 + monster.phase) * MONSTER_BOB;
      break;
    case 'chaser': {
      // Slowly after the player, as long as it is on screen and the player is not floating down.
      if (!onScreen || state.parachute || state.recall || state.player.hit) {
        break;
      }
      const dx = state.player.x + PLAYER_WIDTH / 2 - (monster.x + MONSTER_WIDTH / 2);
      const dy = state.player.y + PLAYER_HEIGHT / 2 - (monster.y + MONSTER_HEIGHT / 2);
      const distance = Math.hypot(dx, dy);
      if (distance > 1) {
        monster.x += (dx / distance) * CHASER_SPEED * dt;
        monster.y += (dy / distance) * CHASER_SPEED * dt;
      }
      break;
    }
    case 'shooter':
      monster.x = monster.baseX + Math.sin(t * 1.5 + monster.phase) * 15;
      if (onScreen && !state.parachute && !state.recall) {
        monster.reload -= dt;
        if (monster.reload <= 0) {
          monster.reload = SHOOT_INTERVAL;
          state.enemyBullets.push({ id: state.nextId++, x: monster.x + MONSTER_WIDTH / 2 - ENEMY_BULLET_WIDTH / 2, y: monster.y + MONSTER_HEIGHT });
          state.events.push({ type: 'enemyShot' });
        }
      }
      break;
  }
}

/** Exceptions fall down; one that hits costs a heart like touching a monster. */
function moveEnemyBullets(state: GameState, dt: number) {
  const player = state.player;
  const remaining: EnemyBullet[] = [];
  for (const bullet of state.enemyBullets) {
    bullet.y += ENEMY_BULLET_SPEED * dt;
    const hits =
      !player.hit &&
      !state.parachute &&
      !state.recall &&
      state.jetpack === 0 &&
      state.curve === 0 &&
      !state.cheat &&
      vulnerable(state) &&
      overlaps(player.x, player.y, PLAYER_WIDTH, PLAYER_HEIGHT, bullet.x, bullet.y, ENEMY_BULLET_WIDTH, ENEMY_BULLET_HEIGHT, 4);
    if (hits) {
      loseHeart(state, 'exception');
    } else if (bullet.y < state.cameraY + VIEW_HEIGHT + 50) {
      remaining.push(bullet);
    }
  }
  state.enemyBullets = remaining;
}

/** Touched a monster from the side or below: one heart less; the monster stays. */
function hurt(state: GameState, monster: Monster) {
  const player = state.player;
  loseHeart(state, 'monster');
  if (player.hit) {
    return;
  }
  // Short knockback: a hop away from the monster.
  const away = player.x + PLAYER_WIDTH / 2 < monster.x + MONSTER_WIDTH / 2 ? -1 : 1;
  player.vx = away * KNOCKBACK_SPEED;
  player.vy = -KNOCKBACK_HOP;
}

/** Whether imps, exceptions and spikes can hurt the player: not while blinking, nor under Claude Code, nor carefree in Rentenhimmel. */
function vulnerable(state: GameState): boolean {
  return state.invulnerable === 0 && !agentPlays(state) && !carefree(state);
}

/**
 * One heart less and 2 s of blinking invulnerability; with the last heart the player dies. With a UPS
 * the battery bridges it: no heart lost, the UPS is used up, the blinking all the same.
 */
function loseHeart(state: GameState, cause: 'monster' | 'spikes' | 'exception') {
  const player = state.player;
  if (praiseBlocks(state)) {
    return; // customer praise: it bounces off, a UPS stays for later
  }
  if (state.ups > 0) {
    state.ups--;
    player.standingOn = null;
    state.invulnerable = HURT_INVULNERABILITY;
    state.events.push({ type: 'upsSave', x: player.x + PLAYER_WIDTH / 2, y: player.y, cause });
    return;
  }
  state.lives--;
  state.events.push({ type: 'hurt', cause });
  player.standingOn = null;
  if (state.lives === 0) {
    player.hit = true;
    player.vy = Math.max(player.vy, 0);
    state.events.push({ type: 'death' });
    return;
  }
  state.invulnerable = HURT_INVULNERABILITY;
}

function moveBullets(state: GameState, dt: number) {
  const remaining: Bullet[] = [];
  for (const bullet of state.bullets) {
    bullet.y -= BULLET_SPEED * dt;
    const target = state.monsters.find((m) =>
      overlaps(bullet.x - BULLET_RADIUS, bullet.y - BULLET_RADIUS, 2 * BULLET_RADIUS, 2 * BULLET_RADIUS, m.x, m.y, MONSTER_WIDTH, MONSTER_HEIGHT, 0),
    );
    if (target) {
      target.hp--;
      if (target.hp > 0) {
        target.flash = MONSTER_HIT_FLASH;
        state.events.push({ type: 'monsterHit' });
      } else {
        state.monsters = state.monsters.filter((m) => m !== target);
        killMonster(state, target, 'shot');
      }
    } else if (shootRival(state, bullet) || shootFormerBoss(state, bullet)) {
      // one shot is enough for a rival of Vertrieb or a former boss of Rentenhimmel
    } else if (bullet.y > state.cameraY - 50) {
      remaining.push(bullet);
    }
  }
  state.bullets = remaining;
}

function killMonster(state: GameState, monster: Monster, by: 'shot' | 'stomp') {
  const points = MONSTER_TYPES[monster.kind].bonus;
  state.kills++;
  state.killPoints += points;
  state.events.push({ type: 'kill', x: monster.x + MONSTER_WIDTH / 2, y: monster.y, points, by });
}

function collectPowerUps(state: GameState) {
  const player = state.player;
  if (player.hit) {
    return;
  }
  collectAll(
    state,
    state.powerUps.filter((p) => touches(player.x, player.y, p)),
  );
}

/** Whether a figure at (x, y) (top left) touches a power-up: its box, a release tag its label (TAG_BOX). */
function touches(x: number, y: number, powerUp: PowerUp): boolean {
  const box = powerUp.kind === 'tag' ? { ...TAG_BOX, x: powerUp.x + TAG_BOX.x, y: powerUp.y + TAG_BOX.y } : { x: powerUp.x, y: powerUp.y, width: POWER_UP_SIZE, height: POWER_UP_SIZE };
  return overlaps(x, y, PLAYER_WIDTH, PLAYER_HEIGHT, box.x, box.y, box.width, box.height, 2);
}

function collectAll(state: GameState, collected: PowerUp[]) {
  for (const powerUp of collected) {
    POWER_UPS[powerUp.kind].collect(state, powerUp);
  }
  if (collected.length > 0) {
    state.powerUps = state.powerUps.filter((p) => !collected.includes(p));
  }
}

/**
 * Remote maintenance: while it runs, a VPN tunnel goes from the player's laptop to one ticket on screen
 * (below the score overlay, HUD_COVER) after the other, priority tickets first, then the lowest (the next to leave the screen). A tunnel
 * reaches its ticket after TUNNEL_TIME; the ticket is fixed where it is, as if collected. Tunnels on
 * their way still arrive when the time runs out.
 */
function remoteMaintenance(state: GameState, dt: number) {
  const arrived: PowerUp[] = [];
  for (const powerUp of state.powerUps) {
    if (powerUp.tunnel !== undefined) {
      powerUp.tunnel += dt;
      if (powerUp.tunnel >= TUNNEL_TIME) {
        arrived.push(powerUp);
      }
    }
  }
  collectAll(state, arrived);
  if (state.remote === 0) {
    return;
  }
  state.remote = Math.max(0, state.remote - dt);
  state.tunnelCooldown = Math.max(0, state.tunnelCooldown - dt);
  if (state.tunnelCooldown === 0) {
    const open = state.powerUps.filter(
      (p) =>
        (p.kind === 'ticket' || p.kind === 'prio') &&
        p.tunnel === undefined &&
        !p.pulled &&
        p.y >= state.cameraY + HUD_COVER && // out from under the score overlay
        p.y + POWER_UP_SIZE < state.cameraY + VIEW_HEIGHT,
    );
    const target = open.sort((a, b) => Number(b.kind === 'prio') - Number(a.kind === 'prio') || b.y - a.y)[0];
    if (target) {
      target.tunnel = 0;
      state.tunnelCooldown = TUNNEL_INTERVAL;
      state.events.push({ type: 'tunnel' });
    }
  }
  if (state.remote === 0) {
    state.events.push({ type: 'remoteEnd' });
  }
}

/** A team mate dropping in at (x, y), in the air. */
function newBuddy(x: number, y: number, facing: 1 | -1): Buddy {
  return { time: BUDDY_DURATION, x, y, vx: 0, vy: 0, facing, standingOn: null, stood: 0, aim: null, goal: { kind: 'player', id: 0 }, fireCooldown: 0, shootPose: 0, meeting: 0, jetpack: 0 };
}

/** Where the buddy wants to be (its top left) and why: see `buddyGoal`. */
interface BuddyGoal {
  kind: BuddyGoalKind;
  id: number;
  x: number;
  y: number;
}

/**
 * The team mate of Projektmanagement plays along like a second player, steered by the game: it jumps
 * from platform to platform (`buddyStand`, `buddyFly`), shoots the imps on screen and collects what it
 * touches; that counts as the player's (kills and power-ups). Its platforms react to it as to the
 * player: brown ones break under it, crumbling ones crumble, a vanishing one is gone when it jumps off,
 * a spring throws it up, and a calendar holds it in a meeting. It never goes up under the score
 * overlay, and with endless parachutes it jumps back up from below when it falls off the screen
 * (`buddyReturn`). With a jetpack it flies up beside the player (`buddyRocket`). When its time is up
 * it leaves.
 */
function teamwork(state: GameState, dt: number) {
  const buddy = state.buddy;
  if (!buddy) {
    return;
  }
  buddy.time = Math.max(0, buddy.time - dt);
  if (buddy.time === 0) {
    state.buddy = null;
    state.events.push({ type: 'buddyEnd', x: buddy.x + PLAYER_WIDTH / 2, y: buddy.y });
    return;
  }
  buddy.fireCooldown = Math.max(0, buddy.fireCooldown - dt);
  buddy.shootPose = Math.max(0, buddy.shootPose - dt);
  const goal = buddyGoal(state, buddy);
  buddy.goal = { kind: goal.kind, id: goal.id };
  if (buddy.jetpack > 0) {
    buddyRocket(state, buddy, goal, dt);
  } else {
    buddyShoot(state, buddy);
    if (buddy.standingOn !== null) {
      buddyStand(state, buddy, goal, dt);
    }
    if (buddy.standingOn === null) {
      buddyFly(state, buddy, goal, dt);
    }
  }
  if (buddy.standingOn === null) {
    buddy.meeting = 0; // off the calendar: the meeting is over
  }
  // Around the edge of the screen like the player.
  const centre = buddy.x + PLAYER_WIDTH / 2;
  buddy.x += centre < 0 ? WORLD_WIDTH : centre > WORLD_WIDTH ? -WORLD_WIDTH : 0;
  const ceiling = buddyCeiling(state);
  if (buddy.y < ceiling) {
    // The camera came down (the player's parachute): it steps off and drops out from under the overlay.
    Object.assign(buddy, { y: ceiling, vy: Math.max(buddy.vy, 0), standingOn: null, aim: null, meeting: 0 });
  }
  collectAll(
    state,
    state.powerUps.filter((p) => !p.pulled && p.tunnel === undefined && touches(buddy.x, buddy.y, p)),
  );
  if (buddy.y > state.cameraY + VIEW_HEIGHT) {
    buddyReturn(state, buddy, goal);
  }
}

/**
 * What the buddy is after, as the place for its figure (top left): first an imp on screen, the one
 * nearest to the player (it is the danger), from below, where it can shoot it; then the power-up on
 * screen nearest to it; else its place beside the player (`buddyHome`). Power-ups count only once out
 * from under the score overlay, and not those the jetpack pulls in or a VPN tunnel fixes.
 */
function buddyGoal(state: GameState, buddy: Buddy): BuddyGoal {
  const player = state.player;
  const playerCentre = player.x + PLAYER_WIDTH / 2;
  const bottom = state.cameraY + VIEW_HEIGHT;
  if (!player.hit) {
    const imps = state.monsters.filter((m) => m.y + MONSTER_HEIGHT > state.cameraY + HUD_COVER && m.y + MONSTER_HEIGHT < bottom);
    const imp = nearestBy(imps, (m) => Math.hypot(wrapDistance(playerCentre, m.x + MONSTER_WIDTH / 2), m.y - player.y));
    if (imp) {
      const below = imp.y + MONSTER_HEIGHT + BUDDY_UNDER;
      return { kind: 'imp', id: imp.id, x: imp.x + (MONSTER_WIDTH - PLAYER_WIDTH) / 2, y: Math.min(Math.max(buddy.y, below), bottom - PLAYER_HEIGHT) };
    }
  }
  const centre = { x: buddy.x + PLAYER_WIDTH / 2, y: buddy.y + PLAYER_HEIGHT / 2 };
  const powerUps = state.powerUps.filter((p) => !p.pulled && p.tunnel === undefined && p.y >= state.cameraY + HUD_COVER && p.y + POWER_UP_SIZE <= bottom);
  const powerUp = nearestBy(powerUps, (p) => Math.hypot(wrapDistance(centre.x, p.x + POWER_UP_SIZE / 2), p.y + POWER_UP_SIZE / 2 - centre.y));
  if (powerUp) {
    return { kind: 'powerUp', id: powerUp.id, x: powerUp.x + (POWER_UP_SIZE - PLAYER_WIDTH) / 2, y: powerUp.y + (POWER_UP_SIZE - PLAYER_HEIGHT) / 2 };
  }
  return { kind: 'player', id: 0, ...buddyHome(state, buddy) };
}

/** Shoots, straight up like the player, at an imp above it on screen, when it is right below it. */
function buddyShoot(state: GameState, buddy: Buddy) {
  if (buddy.fireCooldown > 0 || state.player.hit || !impAbove(state, buddy.x, buddy.y)) {
    return;
  }
  const centre = buddy.x + PLAYER_WIDTH / 2;
  state.bullets.push({ id: state.nextId++, x: centre, y: buddy.y });
  buddy.fireCooldown = BUDDY_FIRE_COOLDOWN;
  buddy.shootPose = 0.2;
  state.events.push({ type: 'buddyShoot' });
}

/** Whether an imp on screen is right above a figure at (x, y) (top left), within BUDDY_AIM: a shot hits it. */
function impAbove(state: GameState, x: number, y: number): boolean {
  const centre = x + PLAYER_WIDTH / 2;
  return state.monsters.some((m) => m.y + MONSTER_HEIGHT > state.cameraY && m.y + MONSTER_HEIGHT <= y + PLAYER_HEIGHT / 2 && Math.abs(m.x + MONSTER_WIDTH / 2 - centre) <= BUDDY_AIM) || formerBossAbove(state, x, y);
}

/**
 * On a platform: carried along like the player. After BUDDY_REACTION it jumps for a platform closer
 * to its goal (`buddyJump`), or, right below a power-up it can reach, straight up for it and back onto
 * the platform; otherwise it walks towards the goal, but not off the edge, unless the goal is well below
 * (BUDDY_DROP): then it walks off and drops, also where there is no room for a jump under the score
 * overlay. A vanishing platform is gone when it jumps off. In a meeting it sits still until it is over.
 */
function buddyStand(state: GameState, buddy: Buddy, goal: BuddyGoal, dt: number) {
  const platform = state.platforms.find((p) => p.id === buddy.standingOn);
  if (!platform || platform.broken || frozen(platform, state.time) || !feetOn(buddy.x, platform)) {
    buddy.standingOn = null; // it went from under its feet (left behind, crumbled, frozen, gone)
    return;
  }
  buddy.x += platform.dx + platform.belt * dt;
  buddy.y = platform.y - PLAYER_HEIGHT;
  buddy.vy = 0;
  if (buddy.meeting > 0) {
    buddy.meeting = Math.max(0, buddy.meeting - dt);
    buddy.vx = 0;
    return;
  }
  buddy.stood += dt;
  const [min, max] = stance(platform);
  const spot = closestOn(stance(platform), goal.x);
  const jump = buddy.stood >= BUDDY_REACTION ? buddyJump(state, buddy, platform, goal) ?? hopFor(state, buddy, platform, goal, spot) : null;
  if (jump) {
    buddy.standingOn = null;
    buddy.aim = jump.platform.id;
    buddy.vy = -jump.velocity;
    buddy.stood = 0;
    leave(state, platform);
    return;
  }
  const drop = goal.y >= buddy.y + BUDDY_DROP && (goal.x < min || goal.x > max);
  steerBuddy(buddy, (drop ? wrapDistance(buddy.x, goal.x) : spot - buddy.x), dt);
  if (!drop && (buddy.x < min || buddy.x > max)) {
    buddy.x = clamp(buddy.x, min, max);
    buddy.vx = 0;
  }
  if (Math.abs(buddy.vx) < 20 && goal.kind === 'player') {
    buddy.facing = state.player.facing; // waiting beside the player, it looks the same way
  }
}

/**
 * The platform to jump for, if one brings the buddy at least BUDDY_BETTER closer to its goal than it
 * can get on its own platform (`bestLanding`): one it can stand on (`standsOn`), on screen and not under
 * the score overlay. Under the overlay the jump is lower: its apex stays below it. Too little room: it
 * does not jump.
 */
function buddyJump(state: GameState, buddy: Buddy, from: Platform, goal: BuddyGoal): { platform: Platform; velocity: number } | null {
  const ceiling = buddyCeiling(state);
  const velocity = Math.min(takeOff(from), Math.sqrt(2 * GRAVITY * Math.max(0, buddy.y - ceiling)));
  if ((velocity * velocity) / (2 * GRAVITY) < PLATFORM_HEIGHT) {
    return null;
  }
  const stay = goalCost(goal)(closestOn(stance(from), goal.x), buddy.y);
  const platform = bestLanding(state, { x: buddy.x, y: buddy.y, vy: -velocity }, goal, stay, ceiling, (p) => p !== from && standsOn(p, state.time), from);
  return platform && { platform, velocity };
}

/** How far a figure at (x, y) (top left) is from its goal. */
function goalCost(goal: BuddyGoal): (x: number, y: number) => number {
  return (x, y) => Math.hypot(wrapDistance(x, goal.x), y - goal.y);
}

/**
 * The platform a figure in the air (top left x, y; vy, negative while it rises) should come down on: the
 * one that brings it closest to its goal, at least BUDDY_BETTER closer than `stay`. One it lands on
 * (`lands`), makes in the air (up to its apex, at BUDDY_PLAN_SPEED of its speed sideways, around the
 * edge too), on screen and not above `ceiling`; where a moving platform will be by then (`landingOn`).
 * Jumping off `from`, not for a spot below it: it would come down on `from` again. For the team mate's
 * jumps, and for Claude Code's jumps and falls.
 */
function bestLanding(
  state: GameState,
  figure: { x: number; y: number; vy: number },
  goal: BuddyGoal,
  stay: number,
  ceiling: number,
  lands: (platform: Platform) => boolean,
  from?: Platform,
): Platform | null {
  const cost = goalCost(goal);
  let bestCost = stay - BUDDY_BETTER;
  let best: Platform | null = null;
  for (const platform of state.platforms) {
    if (!lands(platform) || platform.y - PLAYER_HEIGHT < ceiling || platform.y > state.cameraY + VIEW_HEIGHT - PLATFORM_HEIGHT) {
      continue;
    }
    const landing = landingOn(state, figure, platform);
    if (!landing) {
      continue;
    }
    const x = closestOn(stance({ ...platform, x: landing.x }), goal.x);
    if (from && landing.y > from.y && feetOn(x, { ...from, ...platformAt(state, from, landing.t) })) {
      continue;
    }
    const c = cost(x, landing.y - PLAYER_HEIGHT);
    if (Math.abs(wrapDistance(figure.x, x)) <= MOVE_SPEED * BUDDY_PLAN_SPEED * landing.t && c < bestCost) {
      best = platform;
      bestCost = c;
    }
  }
  return best;
}

/**
 * When a figure in the air comes down onto a platform, its feet crossing the platform's top: in how
 * many seconds, and where the platform is then (`platformAt`). Null if the figure does not get that high
 * (with `spare` px to spare: the frames of the flight cost it some height) or the platform is above it
 * on its way down. Once corrected for a platform that moves up and down.
 */
function landingOn(state: GameState, figure: { y: number; vy: number }, platform: Platform, spare = 8): { t: number; x: number; y: number } | null {
  const feet = figure.y + PLAYER_HEIGHT;
  let landing: { t: number; x: number; y: number } | null = null;
  let top = platform.y;
  for (let i = 0; i < 2; i++) {
    const drop = top - feet;
    if (figure.vy * figure.vy + 2 * GRAVITY * (drop - spare) < 0) {
      return null;
    }
    const t = (Math.sqrt(figure.vy * figure.vy + 2 * GRAVITY * drop) - figure.vy) / GRAVITY;
    if (!(t > 0)) {
      return null;
    }
    landing = { t, ...platformAt(state, platform, t) };
    top = landing.y;
  }
  return landing;
}

/**
 * A power-up above the buddy, at its spot on the platform: a jump straight up reaches it (just as high
 * as needed, below the score overlay) and comes back down onto the platform. Not from a vanishing
 * platform or a RAID platform (`wornByHops`).
 */
function hopFor(state: GameState, buddy: Buddy, platform: Platform, goal: BuddyGoal, spot: number): { platform: Platform; velocity: number } | null {
  const rise = buddy.y - goal.y + PLAYER_HEIGHT / 4; // its body well over the power-up
  const room = buddy.y - buddyCeiling(state);
  const below = Math.abs(spot - buddy.x) <= 4 && Math.abs(wrapDistance(buddy.x, goal.x)) <= POWER_UP_SIZE / 2;
  if (goal.kind !== 'powerUp' || wornByHops(platform) || !below || goal.y >= buddy.y || rise > Math.min(room, JUMP_APEX)) {
    return null;
  }
  return { platform, velocity: Math.sqrt(2 * GRAVITY * rise) };
}

/**
 * In the air: it steers for its spot on the platform it jumped for (or for its goal), falls like the
 * player, keeps below the score overlay, jumps on an imp it comes down on, and lands (`buddyLand`).
 */
function buddyFly(state: GameState, buddy: Buddy, goal: BuddyGoal, dt: number) {
  const aim = buddy.aim === null ? undefined : state.platforms.find((p) => p.id === buddy.aim && standsOn(p, state.time));
  if (!aim) {
    buddy.aim = null;
  }
  const target = aim ? closestOn(stance(aim), goal.x) : goal.x;
  steerBuddy(buddy, wrapDistance(buddy.x, target), dt); // in the air the short way, around the edge too
  const previousFeet = buddy.y + PLAYER_HEIGHT;
  buddy.vy += GRAVITY * dt;
  buddy.y += buddy.vy * dt;
  const ceiling = buddyCeiling(state);
  if (buddy.y < ceiling) {
    buddy.y = ceiling;
    buddy.vy = Math.max(buddy.vy, 0);
  }
  if (buddy.vy <= 0) {
    return;
  }
  const feet = buddy.y + PLAYER_HEIGHT;
  const imp = state.monsters.find(
    (m) => previousFeet <= m.y + MONSTER_HEIGHT / 2 && overlaps(buddy.x, buddy.y, PLAYER_WIDTH, PLAYER_HEIGHT, m.x, m.y, MONSTER_WIDTH, MONSTER_HEIGHT, 6),
  );
  if (imp && !state.player.hit) {
    state.monsters = state.monsters.filter((m) => m !== imp);
    killMonster(state, imp, 'stomp');
    buddy.vy = -Math.min(JUMP_VELOCITY, Math.sqrt(2 * GRAVITY * Math.max(0, buddy.y - ceiling)));
    return;
  }
  let landing: Platform | undefined;
  for (const platform of state.platforms) {
    if (!platform.broken && !frozen(platform, state.time) && previousFeet <= platform.y && feet >= platform.y && feetOn(buddy.x, platform) && (!landing || platform.y < landing.y)) {
      landing = platform;
    }
  }
  if (landing) {
    buddyLand(state, buddy, landing);
  }
}

/**
 * The buddy's feet reached a platform from above; it sets it off as the player would. A brown one
 * breaks and it falls through (with the toolbox it is repaired and carries). Spikes and a spring throw
 * it up again (spikes do not hurt it). A calendar holds it in a meeting; a crumbling platform starts
 * to crumble, a RAID platform loses a disk, a cable trampoline gives. Then it stands.
 */
function buddyLand(state: GameState, buddy: Buddy, landing: Platform) {
  if (landing.kind === 'breaking') {
    if (state.toolbox === 0) {
      landing.broken = true;
      state.events.push({ type: 'break' });
      return;
    }
    repair(state, landing);
  }
  buddy.y = landing.y - PLAYER_HEIGHT;
  if (landing.swivel) {
    spinOff(state, landing, 'buddy'); // thrown too (chefsessel.ts)
    return;
  }
  if (landing.spring) {
    buddy.vy = -SPRING_VELOCITY; // up to the score overlay at most (`buddyFly`)
    state.events.push({ type: 'spring' });
    return;
  }
  if (landing.kind === 'spiked') {
    buddy.vy = -Math.min(JUMP_VELOCITY, Math.sqrt(2 * GRAVITY * Math.max(0, buddy.y - buddyCeiling(state))));
    return;
  }
  if (landing.kind === 'crumbling' && landing.crumble < 0) {
    landing.crumble = CRUMBLE_DELAY;
  }
  landOn(state, landing, buddy.x);
  if (landing.kind === 'calendar') {
    buddy.meeting = MEETING_DURATION;
    state.events.push({ type: 'buddyMeeting' });
  }
  buddy.vy = 0;
  buddy.vx = landing.kind === 'calendar' ? 0 : buddy.vx;
  buddy.standingOn = landing.id;
  buddy.stood = 0;
  buddy.aim = null;
}

/**
 * Jetpack flight, as the player's: straight up at JETPACK_SPEED, steering for its goal, no platforms,
 * no shooting; under the score overlay it stays below it. When it ends it gets a jump, as the player.
 */
function buddyRocket(state: GameState, buddy: Buddy, goal: BuddyGoal, dt: number) {
  buddy.standingOn = null;
  buddy.aim = null;
  steerBuddy(buddy, wrapDistance(buddy.x, goal.x), dt);
  buddy.vy = -JETPACK_SPEED;
  const ceiling = buddyCeiling(state);
  buddy.y = Math.max(ceiling, buddy.y + buddy.vy * dt);
  buddy.jetpack = Math.max(0, buddy.jetpack - dt);
  if (buddy.jetpack === 0) {
    buddy.vy = -Math.min(JUMP_VELOCITY, Math.sqrt(2 * GRAVITY * Math.max(0, buddy.y - ceiling)));
  }
}

/**
 * Fell off the bottom of the screen: no parachute needed, it jumps back up from the bottom edge, below
 * its goal, about as high as the goal (at least BUDDY_RETURN_RISE, at most up to the score overlay).
 */
function buddyReturn(state: GameState, buddy: Buddy, goal: BuddyGoal) {
  const bottom = state.cameraY + VIEW_HEIGHT;
  const apex = clamp(goal.y - PLAYER_HEIGHT / 2, buddyCeiling(state), bottom - BUDDY_RETURN_RISE);
  buddy.x = clamp(goal.x, 0, WORLD_WIDTH - PLAYER_WIDTH);
  buddy.y = bottom;
  buddy.vx = 0;
  buddy.vy = -Math.sqrt(2 * GRAVITY * (bottom - apex));
  buddy.standingOn = null;
  buddy.aim = null;
  state.events.push({ type: 'buddyReturn', x: buddy.x + PLAYER_WIDTH / 2 });
}

/** The buddy's figure never goes above this y: its name tag stays below the score overlay. */
function buddyCeiling(state: GameState): number {
  return state.cameraY + HUD_COVER + BUDDY_HEADROOM;
}

/** Quick acceleration towards the speed that brings it `dx` further, at most the player's speed. */
function steerBuddy(buddy: Buddy, dx: number, dt: number) {
  const wanted = clamp(dx * 8, -MOVE_SPEED, MOVE_SPEED);
  buddy.vx += (wanted - buddy.vx) * Math.min(1, dt * 12);
  buddy.x += buddy.vx * dt;
  if (Math.abs(buddy.vx) > 20) {
    buddy.facing = buddy.vx > 0 ? 1 : -1;
  }
}

/**
 * What the buddy jumps for: a platform it can stand on. Not a brown one (it breaks), spikes or a spring
 * (they throw it up again), a frozen cloud or a broken platform.
 */
function standsOn(platform: Platform, time: number): boolean {
  return !platform.broken && platform.kind !== 'breaking' && platform.kind !== 'spiked' && !platform.spring && !frozen(platform, time) && platform.kind !== 'swivel' && drawerOpen(platform);
}

/** Whether the feet of a figure at x are on the platform (as `feetOverlap`). */
function feetOn(x: number, platform: Platform): boolean {
  return x + PLAYER_WIDTH - FEET_INSET > platform.x && x + FEET_INSET < platform.x + platform.width && !overHole(platform, x);
}

/** Where on a platform the buddy stands safely (its x): two thirds of its feet on it at least; on a golf green beside the hole. */
function stance(platform: Pick<Platform, 'x' | 'width' | 'green'>): [number, number] {
  const foot = PLAYER_WIDTH - 2 * FEET_INSET;
  const { x, width } = solidPart(platform);
  return [x - FEET_INSET - foot / 3, x + width - FEET_INSET - (2 * foot) / 3];
}

/** Signed horizontal distance from `from` to `to`, the short way, around the edge of the screen too. */
function wrapDistance(from: number, to: number): number {
  const d = to - from;
  return d - Math.round(d / WORLD_WIDTH) * WORLD_WIDTH;
}

/**
 * Where in [min, max] (a stance on a platform) the buddy is closest to x, around the edge of the
 * screen too: on a platform it cannot walk around the edge, only to its ends.
 */
function closestOn([min, max]: [number, number], x: number): number {
  return nearestBy([x - WORLD_WIDTH, x, x + WORLD_WIDTH].map((copy) => clamp(copy, min, max)), (spot) => Math.abs(wrapDistance(spot, x)))!;
}

function nearestBy<T>(items: readonly T[], distance: (item: T) => number): T | undefined {
  let best: T | undefined;
  let bestDistance = Infinity;
  for (const item of items) {
    const d = distance(item);
    if (d < bestDistance) {
      best = item;
      bestDistance = d;
    }
  }
  return best;
}

/**
 * Where the buddy joins the player: BUDDY_SIDE beside the player, on the side it is on (so it does not
 * run round the player at every turn), or on the other side if that would be off the screen.
 */
function buddyHome(state: GameState, buddy: Buddy): { x: number; y: number } {
  const player = state.player;
  const side = wrapDistance(player.x, buddy.x) < 0 ? -1 : 1;
  const x = player.x + side * BUDDY_SIDE;
  return { x: x < 0 || x > WORLD_WIDTH - PLAYER_WIDTH ? player.x - side * BUDDY_SIDE : x, y: player.y };
}

/** Claude Code plays for the player: collected and said yes to (not while it still asks). */
export function agentPlays(state: GameState): boolean {
  return state.agent !== null && !state.agent.asking;
}

/** Claude Code, just collected: asking for permission first, or playing at once. */
function newAgent(asking: boolean): Agent {
  // jumpHeld: a jump key held while it is collected does not say yes; it must be pressed anew.
  return { asking, jumpHeld: true, time: AGENT_DURATION, elapsed: 0, stood: 0, aim: null, ignored: [] };
}

/**
 * Claude Code (Development): while it asks, a new jump says yes. Then its clock runs: it runs out after
 * AGENT_DURATION, or a new key press (or Esc) takes the controls back, but not in cheat mode, where the
 * keys fly anyway.
 */
function runAgent(state: GameState, input: Input, dt: number) {
  const agent = state.agent;
  if (!agent) {
    return;
  }
  if (agent.asking) {
    // A new press of the jump key says yes, and with it "don't ask again" for the rest of the round.
    // The key press that said yes does not take the controls back.
    if (input.jump && !agent.jumpHeld) {
      agent.asking = false;
      state.agentAllowed = true;
      state.events.push({ type: 'agentStart' });
    }
    agent.jumpHeld = input.jump;
    return;
  }
  agent.elapsed += dt;
  agent.time = Math.max(0, agent.time - dt);
  const interrupted = input.interrupt && !state.cheat;
  if (agent.time === 0 || interrupted) {
    // As after the jetpack: a moment of invulnerability, then the keys steer again.
    state.agent = null;
    state.invulnerable = Math.max(state.invulnerable, LANDING_INVULNERABILITY);
    const player = state.player;
    state.events.push({ type: 'agentEnd', interrupted, x: player.x + PLAYER_WIDTH / 2, y: player.y });
  }
}

/**
 * Claude Code at the controls: it plays as the team mate does (`teamwork`), but for the player and with
 * the player's jump. On a platform it waits BUDDY_REACTION, then jumps for the platform that brings it
 * closest to its goal (`agentGoal`, `bestLanding`), or, right below a power-up, straight up for it;
 * otherwise it walks towards the goal, off the edge if the goal is well below. In the air it steers for
 * where that platform will be when it comes down, or picks one to come down on. It shoots an imp right
 * above it; the ones it comes down on it jumps on, as anyone would. With the jetpack it steers for its goal.
 */
function pilot(state: GameState, dt: number): Control {
  const agent = state.agent!;
  const player = state.player;
  let goal = agentGoal(state, agent.ignored);
  if (goal.kind === 'powerUp' && agent.stood >= AGENT_PATIENCE) {
    agent.ignored.push(goal.id);
    agent.stood = 0;
    goal = agentGoal(state, agent.ignored);
  }
  const fire = impAbove(state, player.x, player.y);
  const lands = (platform: Platform) => agentLands(state, platform, goal);
  if (state.jetpack > 0 || state.curve > 0 || state.parachute || state.recall || retiredRide(state)) {
    agent.aim = null;
    return { move: towards(wrapDistance(player.x, goal.x)), jump: state.retirement.wings > 0, fire }; // with the wings up
  }
  const platform = player.standingOn === null ? undefined : state.platforms.find((p) => p.id === player.standingOn);
  if (platform) {
    agent.aim = null;
    if (state.meeting > 0) {
      agent.stood = 0;
      return { move: 0, jump: false, fire };
    }
    agent.stood += dt;
    const [min, max] = stance(platform);
    const spot = closestOn([min, max], goal.x);
    if (agent.stood >= BUDDY_REACTION) {
      const stay = goalCost(goal)(spot, player.y);
      const jump = { x: player.x, y: player.y, vy: -takeOff(platform) };
      const target = bestLanding(state, jump, goal, stay, -Infinity, (p) => p !== platform && lands(p), platform) ?? (hopsFor(goal, player, platform, spot) ? platform : null);
      if (target) {
        agent.aim = target.id;
        agent.stood = 0;
        return { move: 0, jump: true, fire };
      }
    }
    if (goal.y < player.y + BUDDY_DROP) {
      return { move: towards(spot - player.x), jump: false, fire };
    }
    // Well below: off the edge, the near one if the goal is right under the platform.
    const edge = goal.x - min < max - goal.x ? min - PLAYER_WIDTH : max + PLAYER_WIDTH;
    return { move: towards(goal.x < min || goal.x > max ? wrapDistance(player.x, goal.x) : edge - player.x), jump: false, fire };
  }
  agent.stood = 0;
  // Held to the platform it jumped for as long as the flight can still make it (without the spare of the plan).
  let aim = agent.aim === null ? undefined : state.platforms.find((p) => p.id === agent.aim && lands(p));
  let landing = aim && landingOn(state, player, aim, 0);
  if (!landing) {
    aim = bestLanding(state, player, goal, Infinity, -Infinity, lands) ?? undefined;
    landing = aim && landingOn(state, player, aim);
    agent.aim = aim?.id ?? null;
  }
  const target = aim && landing ? closestOn(stance({ ...aim, x: landing.x }), goal.x) : goal.x;
  return { move: towards(wrapDistance(player.x, target)), jump: false, fire };
}

/** The share of its speed that brings a figure `dx` further, as the team mate steers (`steerBuddy`). */
function towards(dx: number): number {
  return clamp((dx * 8) / MOVE_SPEED, -1, 1);
}

/**
 * A hop straight up and back down would wear the platform: a vanishing one is gone by then, a RAID
 * platform loses a disk with every landing.
 */
function wornByHops(platform: Platform): boolean {
  return platform.kind === 'vanishing' || platform.kind === 'raid';
}

/**
 * Right below a power-up it is after, at its spot on the platform: a jump straight up reaches it and
 * comes back down onto the platform. Not from a vanishing platform or a RAID platform (`wornByHops`).
 */
function hopsFor(goal: BuddyGoal, player: Player, platform: Platform, spot: number): boolean {
  const below = Math.abs(spot - player.x) <= 4 && Math.abs(wrapDistance(player.x, goal.x)) <= POWER_UP_SIZE / 2;
  return goal.kind === 'powerUp' && !wornByHops(platform) && !moves(platform) && below && goal.y < player.y && player.y - goal.y + PLAYER_HEIGHT / 4 <= JUMP_APEX;
}

/** What Claude Code comes down on: what the team mate stands on, and on its way up a spring too. */
function agentLands(state: GameState, platform: Platform, goal: BuddyGoal): boolean {
  return standsOn(platform, state.time) || (goal.kind === 'up' && (platform.spring || platform.kind === 'swivel') && !platform.broken && !frozen(platform, state.time));
}

/**
 * What Claude Code is after, as the place for the player's figure (top left): the power-up on screen
 * nearest to the player, release tags and fibre uplinks first (missed they cost points); only those out from
 * under the score overlay, and not those the jetpack pulls in or a VPN tunnel fixes, nor those it
 * gave up on (`ignored`). Else up: the highest platform a jump reaches, wherever it is to the side;
 * with none in reach, straight up.
 */
function agentGoal(state: GameState, ignored: readonly number[] = []): BuddyGoal {
  const player = state.player;
  const bottom = state.cameraY + VIEW_HEIGHT;
  const centre = { x: player.x + PLAYER_WIDTH / 2, y: player.y + PLAYER_HEIGHT / 2 };
  const powerUps = state.powerUps.filter(
    (p) => !p.pulled && p.tunnel === undefined && !ignored.includes(p.id) && p.y >= state.cameraY + HUD_COVER && p.y + POWER_UP_SIZE <= bottom,
  );
  const tags = powerUps.filter((p) => p.kind === 'tag' || p.kind === 'uplink' || p.kind === 'bigDeal' || p.kind === 'promise' || p.kind === 'budget');
  const powerUp = nearestBy(tags.length > 0 ? tags : powerUps, (p) => Math.hypot(wrapDistance(centre.x, p.x + POWER_UP_SIZE / 2), p.y + POWER_UP_SIZE / 2 - centre.y));
  if (powerUp) {
    return { kind: 'powerUp', id: powerUp.id, x: powerUp.x + (POWER_UP_SIZE - PLAYER_WIDTH) / 2, y: powerUp.y + (POWER_UP_SIZE - PLAYER_HEIGHT) / 2 };
  }
  const feet = player.y + PLAYER_HEIGHT;
  const up: BuddyGoal = { kind: 'up', id: 0, x: player.x, y: state.cameraY };
  const reachable = state.platforms.filter((p) => agentLands(state, p, up) && p.y < feet - BUDDY_BETTER && feet - p.y <= JUMP_APEX - 8);
  const top = nearestBy(reachable, (p) => p.y);
  return top ? { kind: 'up', id: top.id, x: closestOn(stance(top), player.x), y: top.y - PLAYER_HEIGHT } : up;
}

/**
 * Under Claude Code the player fell off the bottom of the screen: no heart, no phone, no parachute. As
 * the team mate (`buddyReturn`) it jumps back up from the bottom edge, below its goal, about as high as
 * the goal, but never so high that the screen scrolls on.
 */
function agentReturn(state: GameState) {
  const player = state.player;
  const goal = agentGoal(state, state.agent!.ignored);
  const bottom = state.cameraY + VIEW_HEIGHT;
  const apex = clamp(goal.y - PLAYER_HEIGHT / 2, state.cameraY + VIEW_HEIGHT * 0.4, bottom - BUDDY_RETURN_RISE);
  player.x = clamp(goal.x, 0, WORLD_WIDTH - PLAYER_WIDTH);
  player.y = bottom;
  player.vx = 0;
  player.vy = -Math.sqrt(2 * GRAVITY * (bottom - apex));
  player.standingOn = null;
  state.agent!.aim = null;
  state.events.push({ type: 'agentReturn', x: player.x + PLAYER_WIDTH / 2 });
}

/**
 * On the jetpack everything the player flies past is collected: a power-up that comes level with the
 * player, or a little above the head, is pulled in and flies to the player, faster than the flight,
 * also after the jetpack has fallen off. So the jetpack never makes a star or ticket get missed.
 */
function magnet(state: GameState, dt: number) {
  const player = state.player;
  pullDeals(state); // the business card of Vertrieb
  if (state.jetpack > 0 || state.curve > 0) {
    for (const powerUp of state.powerUps) {
      if (powerUp.y + POWER_UP_SIZE > player.y - MAGNET_LEAD && powerUp.y < player.y + PLAYER_HEIGHT) {
        powerUp.pulled = true;
      }
    }
  }
  const step = MAGNET_SPEED * dt;
  const targetX = player.x + (PLAYER_WIDTH - POWER_UP_SIZE) / 2;
  const targetY = player.y + (PLAYER_HEIGHT - POWER_UP_SIZE) / 2;
  for (const powerUp of state.powerUps) {
    if (!powerUp.pulled) {
      continue;
    }
    const dx = targetX - powerUp.x;
    const dy = targetY - powerUp.y;
    const distance = Math.hypot(dx, dy);
    const share = distance <= step ? 1 : step / distance;
    powerUp.x += dx * share;
    powerUp.y += dy * share;
  }
}

function overlaps(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number, inset: number): boolean {
  return ax + inset < bx + bw - inset && ax + aw - inset > bx + inset && ay + inset < by + bh - inset && ay + ah - inset > by + inset;
}

/** Fills the area up to one screen above the camera with platforms (and the odd monster or power-up). */
function generatePlatforms(state: GameState) {
  while (state.chainTopY > state.cameraY - VIEW_HEIGHT) {
    const random = stepRandom(state.seed, CHAIN_STREAM, state.chainSteps++);
    const link = addChainPlatform(state, { y: state.chainTopY, platforms: state.chainTop }, random, true);
    state.chainTopY = link.y;
    state.chainTop = link.platforms;
  }
}

/**
 * Fills a height range with a climbable chain from `fromY` (the platform `below`, if known) up to the
 * platform at `toY`, without monsters, e.g. the way back up from the rescue platform.
 */
export function fillRange(state: GameState, fromY: number, toY: number, below: Platform | null = null) {
  const fill = state.fills++;
  let link: ChainLink = { y: fromY, platforms: below ? [below] : [] };
  for (let step = 0; link.y - toY > gapRange(state.startY - link.y).max; step++) {
    link = addChainPlatform(state, link, stepRandom(state.seed, FILL_STREAM, fill, step), false, toY);
  }
}

const CHAIN_STREAM = 1;
const FILL_STREAM = 2;

/** Special platforms wider or narrower than a normal one. */
const SPECIAL_WIDTHS: Partial<Record<string, number>> = {
  short: SHORT_PLATFORM_WIDTH,
  conveyor: CONVEYOR_WIDTH,
  trampoline: TRAMPOLINE_WIDTH,
  raid: RAID_DISKS * RAID_DISK,
  scope: SCOPE_WIDTH,
  green: GREEN_WIDTH,
  ship: SHIP_WIDTH,
};


/**
 * The random numbers of one step of the chain: derived from the seed and the step's number, one
 * stream per purpose. What depends on the course of the round (a heart is likelier when one is
 * missing, the way back up after a fall) never shifts the numbers of another step or purpose, so a
 * seed always gives the same platforms and imps.
 */
interface StepRandom {
  /** The step's platform and its alternative. */
  layout: Random;
  decoy: Random;
  monster: Random;
  powerUp: Random;
  /** The rivals of Vertrieb: their own stream, so nothing else shifts. */
  rival: Random;
}

function stepRandom(...keys: number[]): StepRandom {
  const stream = (purpose: number) => seededRandom(mixSeed(...keys, purpose));
  return { layout: stream(1), decoy: stream(2), monster: stream(3), powerUp: stream(4), rival: stream(5) };
}

/**
 * A step of the climbable chain: its platforms (one, or a one-time platform and its permanent
 * alternative) and its lowest point, from which the next gap is measured.
 */
interface ChainLink {
  y: number;
  platforms: Platform[];
}

/** Platforms the player can stand on: at least once, a "Bitte warten" cloud whenever it is not frozen. */
export function supports(platform: Platform): boolean {
  return platform.kind !== 'breaking' && platform.kind !== 'spiked';
}

/** Lowest point a platform reaches; vertical platforms move up and down, a branch curve's first node is its lower one. */
export function lowestPoint(platform: Platform): number {
  return platform.kind === 'vertical'
    ? platform.baseY + VERTICAL_AMPLITUDE
    : platform.kind === 'branch' || platform.kind === 'slump' || platform.kind === 'quarter' // their rest height, Q1
      ? platform.baseY
      : platform.y;
}

function gapRange(height: number): { min: number; max: number } {
  const params = zoneParams(height);
  return { min: params.minGap, max: Math.min(MAX_GAP, params.maxGap) };
}

/**
 * Adds the next step of the climbable chain above `below`; with a decoy in between and, if
 * `withMonsters`, now and then a monster. `limitY` keeps the step below it.
 * Vanishing, crumbling and RAID platforms may be part of the chain, but never alone: they carry only once
 * (a RAID platform three times), so a permanent platform at the same height stays as the second way up. A
 * cloud may be alone: it carries again after a short wait on the platform below. A branch curve, a merge
 * platform and a cable trampoline may be alone: they always carry. Above a branch curve the next step
 * keeps the gap from its upper node.
 */
function addChainPlatform(state: GameState, below: ChainLink, randoms: StepRandom, withMonsters: boolean, limitY = -Infinity): ChainLink {
  const random = randoms.layout;
  const belowY = below.y;
  const height = state.startY - belowY;
  const params = zoneParams(height);
  const zone = ZONES[zoneIndexAtPx(height)];
  let special = zone.specials.length > 0 && random() < params.specialShare ? zone.specials[Math.floor(random() * zone.specials.length)] : null;
  // No cloud in the first metres, and never two in a row: below a cloud there is always a platform that carries.
  if (special === 'cloud' && (height < CLOUD_START_HEIGHT || below.platforms.some((p) => p.kind === 'cloud'))) {
    special = null;
  }
  if (special === 'drawer' && below.platforms.some((p) => p.kind === 'drawer')) {
    special = null; // the same for the desk drawer
  }
  const afterBranch = below.platforms.some((p) => p.kind === 'branch');
  const min = gapRange(height).min + (afterBranch ? BRANCH_RISE : 0);
  // A vertical platform rises by its amplitude above its base, a branch curve to its upper node: the
  // base or lower node must be that much closer.
  const max = gapRange(height).max - (special === 'vertical' ? VERTICAL_AMPLITUDE : special === 'branch' ? BRANCH_RISE : 0);
  const gap = Math.min(min + random() * (max - min), belowY - limitY - min);
  const y = belowY - Math.max(min, gap);

  const width = SPECIAL_WIDTHS[special ?? 'normal'] ?? PLATFORM_WIDTH;
  const x = random() * (WORLD_WIDTH - width);
  let platform: Platform;
  const step: Platform[] = [];
  if (special === 'branch') {
    platform = newBranch(state, x, y, random);
  } else if (special === 'merge') {
    const [left, right] = newMerge(state, y, random);
    platform = left;
    step.push(right);
  } else if (special === 'vanishing' || special === 'crumbling') {
    platform = newPlatform(state, x, y, special);
  } else if (special === 'cloud') {
    platform = newPlatform(state, x, y, 'cloud');
    platform.phase = random() * CLOUD_CYCLE; // not all clouds freeze at the same time
  } else if (special === 'conveyor') {
    platform = newPlatform(state, x, y, 'conveyor', width);
    platform.belt = (random() < 0.5 ? -1 : 1) * CONVEYOR_SPEED;
  } else if (special === 'calendar') {
    platform = newPlatform(state, x, y, 'calendar'); // always carries, after the meeting: may stand alone
  } else if (special === 'hurry' || special === 'scope' || special === 'later') {
    // "Schnell weiter" and "Kommt in Q3" always carry: may stand alone; scope creep is used up: not alone.
    platform = newPlatform(state, x, y, special, width);
    if (special === 'later') {
      platform.later = { at: null, done: false };
    }
  } else if (special === 'trampoline') {
    platform = newPlatform(state, x, y, 'trampoline', width); // always carries: may stand alone
    platform.cable = { color: CABLE_COLORS[Math.floor(random() * CABLE_COLORS.length)], twang: -Infinity };
  } else if (special === 'raid') {
    platform = newPlatform(state, x, y, 'raid', width); // carries three landings: not alone
    platform.raid = { left: x, from: 0, to: RAID_DISKS, critical: false, failed: [] };
  } else if (special === 'slump' || special === 'quarter') {
    // Always carries, from its rest height (Q1) the next step is in reach: may stand alone (vertrieb.ts).
    platform = newPlatform(state, x, y, special);
    platform.phase = random() * QUARTER_CYCLE;
  } else if (special === 'drawer') {
    // Shut at most 2 s of its cycle, like a cloud: may stand alone. Its desk stays on screen (chefsessel.ts).
    platform = newPlatform(state, clamp(x, DRAWER_BODY, WORLD_WIDTH - DRAWER_WIDTH - DRAWER_BODY), y, 'drawer', DRAWER_WIDTH);
    newDrawer(platform, random());
  } else if (special === 'swivel') {
    platform = newPlatform(state, x, y, 'swivel'); // always carries, throws higher than any step: may stand alone
    platform.swivel = { throws: 0, at: -Infinity, direction: 1 };
  } else if (special === 'green' || special === 'ship') {
    // Both always carry, the green beside its hole: may stand alone (rentenhimmel.ts).
    platform = newPlatform(state, x, y, special, width);
    fitRetirementPlatform(platform, random);
    if (special === 'green') {
      maybeAddPowerUp(state, platform, randoms.powerUp);
    }
  } else if (special === 'vertical') {
    platform = newPlatform(state, x, y, 'vertical');
    platform.phase = random() * Math.PI * 2;
    platform.omega = (params.movingSpeed * 0.6) / VERTICAL_AMPLITUDE;
    platform.y = y + Math.sin(platform.phase) * VERTICAL_AMPLITUDE;
  } else {
    const moving = height > 500 && random() < params.movingShare;
    platform = newPlatform(state, x, y, moving ? 'moving' : 'normal', width);
    if (moving) {
      platform.vx = (random() < 0.5 ? -1 : 1) * params.movingSpeed * (special === 'short' ? SHORT_SPEED_FACTOR : 1);
    } else {
      platform.spring = random() < params.springChance;
      maybeAddPowerUp(state, platform, randoms.powerUp);
    }
  }
  state.platforms.push(platform, ...step);
  step.unshift(platform);
  if (special === 'vanishing' || special === 'crumbling' || special === 'raid' || special === 'scope') {
    const alternative = addAlternative(state, platform, random);
    maybeAddPowerUp(state, alternative, randoms.powerUp); // a normal platform of the chain: it may carry one too
    step.push(alternative);
  }

  // Decoys between chain platforms, never needed to climb on: breaking, from zone 5 on also spiked.
  // Operations has more of them, but only more brown ones: the spikes stay as frequent per chain step.
  const decoy = randoms.decoy;
  const decoyChance = zone.decoyChance ?? DECOY_CHANCE;
  // None in the way of a branch curve.
  if (belowY - y > 60 && !afterBranch && special !== 'branch' && decoy() < decoyChance) {
    const decoyY = y + (belowY - y) / 2;
    const spiked = zone.params.spikeShare > 0 && withSpikes(state, below.platforms) && decoy() < (params.spikeShare * DECOY_CHANCE) / decoyChance;
    const decoyX = spiked ? spikeX(below.platforms, step, decoy) : null;
    state.platforms.push(newPlatform(state, decoyX ?? decoy() * (WORLD_WIDTH - PLATFORM_WIDTH), decoyY, decoyX !== null ? 'spiked' : 'breaking'));
  }

  const monsterRandom = randoms.monster;
  const monsterY = y - MONSTER_HEIGHT - 30;
  const monsterZone = zoneIndexAtPx(state.startY - monsterY);
  const kinds = ZONES[monsterZone].monsters;
  if (
    withMonsters &&
    kinds.length > 0 && // none in Rentenhimmel: its enemy is the former boss
    height > MONSTER_START_HEIGHT &&
    state.lastMonsterY - y > VIEW_HEIGHT &&
    !touchesZoneEdge(state, monsterY - MONSTER_BOB, monsterY + MONSTER_HEIGHT + MONSTER_BOB) &&
    monsterRandom() < params.monsterChance
  ) {
    const kind = kinds[Math.floor(monsterRandom() * kinds.length)];
    const monster = newMonster(state, kind, 30 + monsterRandom() * (WORLD_WIDTH - MONSTER_WIDTH - 60), monsterY, impSkin(monsterZone, kind));
    monster.phase = monsterRandom() * Math.PI * 2;
    monster.vx = (monsterRandom() < 0.5 ? -1 : 1) * FLYER_SPEED;
    monster.reload = SHOOT_INTERVAL * (0.5 + monsterRandom() * 0.5);
    state.monsters.push(monster);
    state.lastMonsterY = monster.y;
  }
  if (withMonsters) {
    maybeAddRival(state, platform, randoms.rival);
    maybeAddFormerBoss(state, platform);
  }
  return { y: lowestPoint(platform), platforms: step };
}

/**
 * The second way up beside a one-time platform: a normal platform at the same height, so it is
 * just as reachable from below and reaches the next step just as well. It sits beside the one-time
 * platform with room to spare, so the two read as separate ways.
 */
function addAlternative(state: GameState, oneTime: Platform, random: Random): Platform {
  const leftRoom = Math.max(0, oneTime.x - ALTERNATIVE_SPACING - PLATFORM_WIDTH);
  const rightStart = oneTime.x + oneTime.width + ALTERNATIVE_SPACING;
  const rightRoom = Math.max(0, WORLD_WIDTH - PLATFORM_WIDTH - rightStart);
  const r = random() * (leftRoom + rightRoom);
  const x = r < leftRoom ? r : rightStart + (r - leftRoom);
  const alternative = newPlatform(state, x, oneTime.y, 'normal');
  state.platforms.push(alternative);
  return alternative;
}

/** No spikes in the parachute area (it has no `below` step from the regular chain). */
function withSpikes(state: GameState, below: Platform[]): boolean {
  return below.length > 0 && below.every((p) => p.kind !== 'rescue') && !state.parachute;
}

/**
 * x of a spiked platform between two chain steps, or null if there is no fair place: it must not
 * overlap any neighbour horizontally (with a player's width to spare), otherwise a player hopping on
 * a platform below would land on the spikes. Next to moving neighbours: no spikes.
 */
function spikeX(below: Platform[], above: Platform[], random: Random): number | null {
  const neighbours = [...below, ...above];
  if (below.length === 0 || neighbours.some(moves)) {
    return null;
  }
  for (let attempt = 0; attempt < 8; attempt++) {
    const x = random() * (WORLD_WIDTH - PLATFORM_WIDTH);
    if (neighbours.every((p) => !spikeOverlaps(x, p))) {
      return x;
    }
  }
  return null;
}

export function spikeOverlaps(x: number, neighbour: Platform): boolean {
  return x - PLAYER_WIDTH < neighbour.x + neighbour.width && x + PLATFORM_WIDTH + PLAYER_WIDTH > neighbour.x;
}

/** Power-ups float above standing chain platforms (also the second way beside a one-time platform), so they can always be reached. */
function maybeAddPowerUp(state: GameState, platform: Platform, random: Random) {
  if (platform.spring) {
    return;
  }
  const height = state.startY - platform.y;
  const y = platform.y - POWER_UP_HOVER - POWER_UP_SIZE / 2;
  if (touchesZoneEdge(state, y, platform.y)) {
    return;
  }
  for (const kind of Object.keys(POWER_UPS) as PowerUpKind[]) {
    const type = POWER_UPS[kind];
    const roll = random(); // for every kind, so skipping one does not shift the others
    if (height < type.minHeight || height >= (type.maxHeight ?? Infinity) || Math.abs(state.lastPowerUpY[kind] - platform.y) < type.minDistance) {
      continue;
    }
    if (kind === 'jetpack' && state.parachute) {
      continue; // not on the way back up from the rescue platform
    }
    if (roll < type.chance(state, height)) {
      const powerUp: PowerUp = { id: state.nextId++, kind, x: platform.x + platform.width / 2 - POWER_UP_SIZE / 2, y };
      if (kind === 'points') {
        powerUp.skin = ZONES[zoneIndexAtPx(height)].pointsSkin;
      }
      state.powerUpsPlaced[kind]++;
      if (kind === 'milestone') {
        powerUp.milestone = state.powerUpsPlaced.milestone;
      }
      if (kind === 'roadmap' || kind === 'promise') {
        placeRoadmap(state, powerUp);
      }
      if (kind === 'commit' || kind === 'tag') {
        placeCommit(state, powerUp);
      }
      if (kind === 'cable' || kind === 'uplink') {
        placeCable(state, powerUp);
      }
      if (kind === 'deal' || kind === 'bigDeal') {
        placeDeal(state, powerUp);
      }
      if (kind === 'figures' || kind === 'budget') {
        placeFigure(state, powerUp);
      }
      state.powerUps.push(powerUp);
      state.lastPowerUpY[kind] = platform.y;
      return; // at most one per platform
    }
  }
}

/**
 * A branch curve whose first (lower) node is at (x, y), as far as the screen allows: the second node
 * BRANCH_SHIFT_MIN to BRANCH_SHIFT_MAX to the side, BRANCH_RISE higher. Where in its cycle and its
 * colour come from the seed.
 */
function newBranch(state: GameState, x: number, y: number, random: Random): Platform {
  const shift = BRANCH_SHIFT_MIN + random() * (BRANCH_SHIFT_MAX - BRANCH_SHIFT_MIN);
  const room = WORLD_WIDTH - PLATFORM_WIDTH - shift;
  const fromX = (x / (WORLD_WIDTH - PLATFORM_WIDTH)) * room;
  const [left, right] = [fromX, fromX + shift];
  const rightwards = random() < 0.5;
  const platform = newPlatform(state, 0, y, 'branch');
  platform.branch = { fromX: rightwards ? left : right, toX: rightwards ? right : left, rise: BRANCH_RISE, color: BRANCH_COLORS[Math.floor(random() * BRANCH_COLORS.length)] };
  platform.phase = random() * BRANCH_CYCLE;
  Object.assign(platform, glide(platform, state.time));
  return platform;
}

/** The two halves of a merge platform at height y; its middle, where in its cycle and its colour come from the seed. */
function newMerge(state: GameState, y: number, random: Random): [Platform, Platform] {
  const spread = 2 * MERGE_HALF + MERGE_SPREAD;
  const centre = spread / 2 + random() * (WORLD_WIDTH - spread);
  const phase = random() * MERGE_CYCLE;
  const color = BRANCH_COLORS[Math.floor(random() * BRANCH_COLORS.length)];
  const [left, right] = [0, 1].map(() => {
    const half = newPlatform(state, 0, y, 'merge', MERGE_HALF);
    half.phase = phase;
    return half;
  });
  left.merge = { centre, side: -1, partner: right.id, color, paid: false };
  right.merge = { centre, side: 1, partner: left.id, color, paid: false };
  for (const half of [left, right]) {
    Object.assign(half, glide(half, state.time));
  }
  return [left, right];
}

/**
 * A commit or release tag placed: a commit gets its hash and with it its colour, a tag its number. It
 * goes into the git graph of the report, open until it is merged or missed.
 */
function placeCommit(state: GameState, powerUp: PowerUp) {
  const tag = powerUp.kind === 'tag';
  if (tag) {
    powerUp.tag = state.powerUpsPlaced.tag;
  } else {
    powerUp.hash = commitHash(state.seed, state.powerUpsPlaced.commit);
    powerUp.skin = COMMIT_COLORS[parseInt(powerUp.hash, 16) % COMMIT_COLORS.length];
  }
  const item = { id: powerUp.id, y: powerUp.y, tag, color: tag ? 'yellow' : powerUp.skin!, status: 'open' as const };
  // In the order they lie, bottom up: a tag and a commit of the same step can come in either order.
  const at = state.commits.items.findIndex((i) => i.y < item.y);
  state.commits.items.splice(at < 0 ? state.commits.items.length : at, 0, item);
}

/**
 * A patch cable or fibre uplink placed: a copper cable gets its port and colour, an uplink is orange
 * like fibre. It goes onto the patch panel of the report, open until it is patched or missed.
 */
function placeCable(state: GameState, powerUp: PowerUp) {
  const uplink = powerUp.kind === 'uplink';
  if (!uplink) {
    const { port, color } = cablePort(state.seed, state.powerUpsPlaced.cable);
    powerUp.port = port;
    powerUp.skin = color;
  }
  const item = { id: powerUp.id, y: powerUp.y, uplink, color: uplink ? 'orange' : powerUp.skin!, status: 'open' as const };
  // In the order they lie, bottom up: an uplink and a cable of the same step can come in either order.
  const at = state.cables.items.findIndex((i) => i.y < item.y);
  state.cables.items.splice(at < 0 ? state.cables.items.length : at, 0, item);
}

export function newMonster(state: GameState, kind: MonsterKind, x: number, y: number, skin = impSkin(0, kind)): Monster {
  return { id: state.nextId++, kind, skin, x, y, baseX: x, baseY: y, phase: 0, hp: MONSTER_TYPES[kind].hp, flash: 0, vx: 0, reload: SHOOT_INTERVAL };
}

export function newPlatform(state: GameState, x: number, y: number, kind: PlatformKind, width = PLATFORM_WIDTH): Platform {
  return { id: state.nextId++, x, y, width, kind, vx: 0, dx: 0, belt: 0, spring: false, broken: false, fallVelocity: 0, crumble: -1, baseY: y, phase: 0, omega: 0 };
}

/** Lowest y that still counts as on screen: below it things are left behind. */
function bottomLimit(state: GameState): number {
  return state.cameraY + VIEW_HEIGHT + 100;
}

/** Moves what is below the screen to `leftBehind`; broken platforms and exceptions are gone for good. */
function removeBelowScreen(state: GameState) {
  if (state.parachute) {
    return; // the camera is on its way down to the rescue platform and the way back up
  }
  const limit = bottomLimit(state);
  const onScreen = (thing: { y: number }) => thing.y < limit;
  const left = state.leftBehind;
  let gone: Platform[];
  [state.platforms, gone] = split(state.platforms, onScreen);
  left.platforms.push(...gone.filter((p) => !p.broken && p.postit === undefined)); // a post-it is gone too
  let goneMonsters: Monster[];
  [state.monsters, goneMonsters] = split(state.monsters, onScreen);
  left.monsters.push(...goneMonsters);
  let gonePowerUps: PowerUp[];
  [state.powerUps, gonePowerUps] = split(state.powerUps, onScreen);
  left.powerUps.push(...gonePowerUps);
  // A star that leaves the screen uncollected is an unhappy customer, a milestone a missed one.
  if (!state.stars.final) {
    state.stars.missed += countOf(gonePowerUps, 'star');
  }
  if (!state.milestones.final) {
    state.milestones.missed += countOf(gonePowerUps, 'milestone');
  }
  leaveRoadmap(state, gonePowerUps);
  leaveTickets(state, gonePowerUps);
  leaveCommits(state, gonePowerUps);
  leaveCables(state, gonePowerUps);
  leaveDeals(state, gonePowerUps);
  leaveFigures(state, gonePowerUps);
  state.enemyBullets = state.enemyBullets.filter(onScreen);
}

function countOf(powerUps: PowerUp[], kind: PowerUpKind): number {
  return powerUps.filter((p) => p.kind === kind).length;
}

/**
 * Tickets left behind uncollected (off the screen at the bottom, or when Professional Service is done)
 * stay open; a priority ticket escalates and costs PRIO_PENALTY points.
 */
function leaveTickets(state: GameState, powerUps: PowerUp[]) {
  if (state.tickets.final) {
    return;
  }
  for (const powerUp of powerUps) {
    if (powerUp.kind === 'ticket') {
      state.tickets.open++;
    } else if (powerUp.kind === 'prio') {
      state.tickets.escalated++;
      state.bonus -= PRIO_PENALTY;
      state.events.push({ type: 'escalation', points: -PRIO_PENALTY });
    }
  }
}

/**
 * Commits and release tags left behind uncollected (off the screen at the bottom, or when Development
 * is done) are not pushed; a release tag needs a hotfix, which costs TAG_PENALTY points.
 */
function leaveCommits(state: GameState, powerUps: PowerUp[]) {
  if (state.commits.final) {
    return;
  }
  for (const powerUp of powerUps) {
    const item = state.commits.items.find((i) => i.id === powerUp.id);
    if (!item || item.status !== 'open') {
      continue;
    }
    item.status = 'missed';
    if (item.tag) {
      state.bonus -= TAG_PENALTY;
      state.events.push({ type: 'hotfix', points: -TAG_PENALTY });
    }
  }
}

/**
 * Patch cables and fibre uplinks left behind uncollected (off the screen at the bottom, or when
 * Operations is done) leave their port open; an uplink stays down, which costs UPLINK_PENALTY points.
 */
function leaveCables(state: GameState, powerUps: PowerUp[]) {
  if (state.cables.final) {
    return;
  }
  for (const powerUp of powerUps) {
    const item = state.cables.items.find((i) => i.id === powerUp.id);
    if (!item || item.status !== 'open') {
      continue;
    }
    item.status = 'missed';
    if (item.uplink) {
      state.bonus -= UPLINK_PENALTY;
      state.events.push({ type: 'uplinkDown', points: -UPLINK_PENALTY });
    }
  }
}

/**
 * Operations is done (at the zone change after it): patch cables and uplinks still left uncollected
 * are missed, and the report is final. Returns it, or null if none was passed or it was final already.
 */
function finishOperations(state: GameState): CableReport | null {
  if (state.cables.final) {
    return null;
  }
  leaveCables(state, state.powerUps);
  state.cables.final = true;
  const report = cableReport(state.cables);
  if (report !== null) {
    state.events.push({ type: 'cableReport', report });
  }
  return report;
}

/**
 * Development is done (at the zone change after it): commits and release tags still left uncollected
 * are not pushed, and the report is final. Returns it, or null if none was passed or it was final already.
 */
function finishDevelopment(state: GameState): CommitReport | null {
  if (state.commits.final) {
    return null;
  }
  leaveCommits(state, state.powerUps);
  state.commits.final = true;
  const report = commitReport(state.commits);
  if (report !== null) {
    state.events.push({ type: 'commitReport', report });
  }
  return report;
}

/**
 * Professional Service is done (at the zone change after it): tickets still left uncollected stay
 * open or escalate, and the report is final. Returns it, or null if no ticket was passed or it was
 * final already.
 */
function finishService(state: GameState): TicketReport | null {
  if (state.tickets.final) {
    return null;
  }
  leaveTickets(state, state.powerUps);
  state.tickets.final = true;
  const report = ticketReport(state.tickets);
  if (report !== null) {
    state.events.push({ type: 'ticketReport', report });
  }
  return report;
}

/**
 * Projektmanagement is done (at the zone change after it): milestones still left uncollected count as
 * missed, and the report is final. Returns it, or null if no milestone was passed or it was final already.
 */
function finishProject(state: GameState): MilestoneReport | null {
  if (state.milestones.final) {
    return null;
  }
  state.milestones.missed += countOf(state.powerUps, 'milestone');
  state.milestones.final = true;
  const report = milestoneReport(state.milestones);
  if (report !== null) {
    state.events.push({ type: 'milestoneReport', report });
  }
  return report;
}

/**
 * The hotline is done (at the first zone change): stars still left uncollected count as missed, and
 * the rating is final. Returns it, or null if no star was passed or the rating was final already.
 */
function finishHotline(state: GameState): number | null {
  if (state.stars.final) {
    return null;
  }
  state.stars.missed += countOf(state.powerUps, 'star');
  state.stars.final = true;
  const rating = satisfaction(state.stars);
  if (rating !== null) {
    state.events.push({ type: 'satisfaction', rating });
  }
  return rating;
}

/** Cheat mode, flying down: what was left behind comes back once the screen reaches it again. */
function bringBack(state: GameState) {
  const limit = bottomLimit(state);
  const back = <T extends { y: number }>(left: T[], into: T[]): T[] => {
    const [returning, staying] = split(left, (thing) => thing.y < limit);
    into.push(...returning);
    return staying;
  };
  const left = state.leftBehind;
  left.platforms = back(left.platforms, state.platforms);
  left.monsters = back(left.monsters, state.monsters);
  const [returning, staying] = split(left.powerUps, (thing) => thing.y < limit);
  state.powerUps.push(...returning);
  left.powerUps = staying;
  bringBackRoadmap(state, returning); // a broken promise's penalty too
  // A star, milestone or ticket that comes back can still be collected: not missed (yet), the penalty is refunded.
  if (!state.stars.final) {
    state.stars.missed -= countOf(returning, 'star');
  }
  if (!state.milestones.final) {
    state.milestones.missed -= countOf(returning, 'milestone');
  }
  if (!state.tickets.final) {
    const prio = returning.filter((p) => p.kind === 'prio').length;
    state.tickets.open -= returning.filter((p) => p.kind === 'ticket').length;
    state.tickets.escalated -= prio;
    state.bonus += prio * PRIO_PENALTY;
  }
  // Commits too; a release tag's hotfix is refunded.
  if (!state.commits.final) {
    for (const item of state.commits.items) {
      if (item.status === 'missed' && returning.some((p) => p.id === item.id)) {
        item.status = 'open';
        state.bonus += item.tag ? TAG_PENALTY : 0;
      }
    }
  }
  // Patch cables too; a downed uplink's penalty is refunded.
  if (!state.cables.final) {
    for (const item of state.cables.items) {
      if (item.status === 'missed' && returning.some((p) => p.id === item.id)) {
        item.status = 'open';
        state.bonus += item.uplink ? UPLINK_PENALTY : 0;
      }
    }
  }
  bringBackDeals(state, returning); // a missed big deal's penalty too
  bringBackFigures(state, returning); // a cut budget's penalty too
}

/** The items that pass `test`, and the others. */
function split<T>(items: T[], test: (item: T) => boolean): [T[], T[]] {
  const passed: T[] = [];
  const failed: T[] = [];
  for (const item of items) {
    (test(item) ? passed : failed).push(item);
  }
  return [passed, failed];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** 0 to 1, slow at both ends, fastest (1.5 times the average) in the middle. */
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/** 0 to 1, slow at both ends. */
function easeInOut(t: number): number {
  return (1 - Math.cos(Math.PI * t)) / 2;
}

/** 0 to 1, a little beyond 1 and back at the end, like a cord that springs back. */
function easeOutBack(t: number): number {
  const overshoot = 1.7;
  return 1 + (overshoot + 1) * (t - 1) ** 3 + overshoot * (t - 1) ** 2;
}
