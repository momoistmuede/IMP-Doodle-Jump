import { DEFAULT_SKIN, GLASSES, GLASSES_BOX, HAT_BOX, HATS, recolorSvg, skinColors, type FigureParts, type Pose, type SkinColors } from './skin';
import { GREEN_WIDTH, MERGE_HALF, SHIP_WIDTH, TAG_BOX } from './engine';
import { ZONES, impSkin, type ImpSprite, type MonsterKind } from './zones';

/**
 * SVG sprites from public/sprites. Drawing an SVG every frame is slow, so each sprite is rasterised
 * once per canvas scale into an offscreen canvas at the target resolution; it stays sharp on any
 * screen. A new scale (window resized) rasterises again.
 */
export interface SpriteSpec {
  file: string;
  /** Drawing box relative to the position passed to `draw`, in world pixels. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Player sprites get the skin colours. */
  skinned?: boolean;
}

const player = (pose: string): SpriteSpec => ({ file: `player-${pose}.svg`, x: -10, y: -12, width: 60, height: 58, skinned: true });
const platform = (kind: string): SpriteSpec => ({ file: `platform-${kind}.svg`, x: 0, y: 0, width: 68, height: 14 });
const mergeHalf = (kind: string): SpriteSpec => ({ file: `platform-merge-${kind}.svg`, x: 0, y: 0, width: MERGE_HALF, height: 14 });

export const SPRITES = {
  'player-stand': player('stand'),
  'player-jump': player('jump'),
  'player-fall': player('fall'),
  'player-shoot': player('shoot'),
  'player-dead': player('dead'),
  'platform-normal': platform('normal'),
  'platform-moving': platform('moving'),
  'platform-breaking': platform('breaking'),
  'platform-rescue': { file: 'platform-rescue.svg', x: 0, y: 0, width: 140, height: 14 },
  'platform-vanishing': platform('vanishing'),
  'platform-crumbling': platform('crumbling'),
  'platform-vertical': platform('vertical'),
  /** A breaking platform repaired with the toolbox. */
  'platform-repaired': platform('repaired'),
  /** Conveyor belt, longer than the others (CONVEYOR_WIDTH); the arrows on the belt are drawn moving (render.ts). */
  'platform-conveyor': { file: 'platform-conveyor.svg', x: 0, y: 0, width: 90, height: 14 },
  'platform-normal-short': { file: 'platform-normal-short.svg', x: 0, y: 0, width: 48, height: 14 },
  'platform-moving-short': { file: 'platform-moving-short.svg', x: 0, y: 0, width: 48, height: 14 },
  /** The spikes stick out 6 px above the platform's top. */
  'platform-spiked': { file: 'platform-spiked.svg', x: 0, y: -6, width: 68, height: 20 },
  /** "Bitte warten" cloud: its bumps reach 8 px above the platform's top; frozen it is grey and dashed. */
  'platform-cloud': { file: 'platform-cloud.svg', x: 0, y: -8, width: 68, height: 24 },
  'platform-cloud-frozen': { file: 'platform-cloud-frozen.svg', x: 0, y: -8, width: 68, height: 24 },
  /** Calendar of Projektmanagement (a meeting): the rings of its binding stick out 4 px above the top. */
  'platform-calendar': { file: 'platform-calendar.svg', x: 0, y: -4, width: 68, height: 18 },
  /** "Schnell weiter" of Produktmanagement: warning stripes and a triangle; it blinks red while someone stands on it (produktmanagementArt.ts). */
  'platform-hurry': platform('hurry'),
  /** "Kommt in Q3" of Produktmanagement: a roadmap card with a calendar sheet; its quarter is written on it (produktmanagementArt.ts). */
  'platform-later': platform('later'),
  /** Branch curve of Development, in the colour of its branch; its way and its commit nodes are drawn (render.ts). */
  'platform-branch-red': platform('branch-red'),
  'platform-branch-violet': platform('branch-violet'),
  'platform-branch-green': platform('branch-green'),
  /** Merge platform of Development: the left half a branch, the right one main; half a commit at their inner ends. */
  'platform-merge-left-red': mergeHalf('left-red'),
  'platform-merge-left-violet': mergeHalf('left-violet'),
  'platform-merge-left-green': mergeHalf('left-green'),
  'platform-merge-right': mergeHalf('right'),
  /** Price drop of Vertrieb: a red falling curve; how far it sank is written over it (vertriebArt.ts). */
  'platform-slump': platform('slump'),
  spring: { file: 'spring.svg', x: 0, y: 0, width: 16, height: 12 },
  parachute: { file: 'parachute.svg', x: -32, y: -50, width: 64, height: 56 },
  heart: { file: 'heart.svg', x: 0, y: 0, width: 24, height: 24 },
  /** As a power-up centred in its 24 px box; on the player's back while flying. */
  jetpack: { file: 'jetpack.svg', x: 3, y: -1, width: 18, height: 26 },
  'heart-empty': { file: 'heart-empty.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Rating star of the hotline: as a power-up, in the HUD and in the rating banner (empty: not earned). */
  star: { file: 'star.svg', x: 0, y: 0, width: 24, height: 24 },
  'star-empty': { file: 'star-empty.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Toolbox of Operations: as a power-up, in the HUD and, smaller, carried by the player. */
  toolbox: { file: 'toolbox.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Remote laptop of Professional Service. */
  laptop: { file: 'laptop.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Ticket of Professional Service: as a power-up and in the HUD. */
  ticket: { file: 'ticket.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Priority ticket: it blinks between the bright and the dark version. */
  'ticket-prio': { file: 'ticket-prio.svg', x: 0, y: 0, width: 24, height: 24 },
  'ticket-prio-off': { file: 'ticket-prio-off.svg', x: 0, y: 0, width: 24, height: 24 },
  /** "Rückruf" phone: a handset, as a power-up, in the HUD and at the end of the curly cord. */
  callback: { file: 'callback.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Milestone flag of Projektmanagement: as a power-up and in the HUD. */
  milestone: { file: 'milestone.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Team mate of Projektmanagement (two heads): as a power-up and in front of its bar in the HUD. */
  buddy: { file: 'buddy.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Commits of Development, in the colours of the branches: as a power-up and (blue) in the HUD. */
  'commit-blue': { file: 'commit-blue.svg', x: 0, y: 0, width: 24, height: 24 },
  'commit-red': { file: 'commit-red.svg', x: 0, y: 0, width: 24, height: 24 },
  'commit-violet': { file: 'commit-violet.svg', x: 0, y: 0, width: 24, height: 24 },
  'commit-green': { file: 'commit-green.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Release tag of Development: a label wider than the power-up box, centred on it (TAG_BOX); render.ts writes the version on it. */
  tag: { file: 'tag.svg', ...TAG_BOX },
  /** Claude Code of Development: its mascot, a little pixel creature; as a power-up, in its prompt and in front of its bar in the HUD. */
  agent: { file: 'agent.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Patch cables of Operations, in the colours of the cables in its background (CABLE_COLORS): as a power-up and (blue) in the HUD. */
  'cable-blue': { file: 'cable-blue.svg', x: 0, y: 0, width: 24, height: 24 },
  'cable-red': { file: 'cable-red.svg', x: 0, y: 0, width: 24, height: 24 },
  'cable-green': { file: 'cable-green.svg', x: 0, y: 0, width: 24, height: 24 },
  'cable-yellow': { file: 'cable-yellow.svg', x: 0, y: 0, width: 24, height: 24 },
  'cable-violet': { file: 'cable-violet.svg', x: 0, y: 0, width: 24, height: 24 },
  'cable-white': { file: 'cable-white.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Fibre uplink of Operations: an LC duplex plug, light at its tips, on an orange fibre cable. */
  uplink: { file: 'uplink.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Roadmap items of Produktmanagement, a post-it in the colour of its feature: as a power-up, in the HUD. */
  'roadmap-yellow': { file: 'roadmap-yellow.svg', x: 0, y: 0, width: 24, height: 24 },
  'roadmap-pink': { file: 'roadmap-pink.svg', x: 0, y: 0, width: 24, height: 24 },
  'roadmap-blue': { file: 'roadmap-blue.svg', x: 0, y: 0, width: 24, height: 24 },
  'roadmap-green': { file: 'roadmap-green.svg', x: 0, y: 0, width: 24, height: 24 },
  'roadmap-orange': { file: 'roadmap-orange.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Customer promise of Produktmanagement: a red post-it with a golden pin. */
  promise: { file: 'promise.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Customer praise and the post-it pad of Produktmanagement: as power-ups and in front of their bars in the HUD. */
  praise: { file: 'praise.svg', x: 0, y: 0, width: 24, height: 24 },
  notes: { file: 'notes.svg', x: 0, y: 0, width: 24, height: 24 },
  /** UPS of Operations, a tower UPS: as a power-up and in the HUD while the player holds it. */
  ups: { file: 'ups.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Deal of Vertrieb, a handshake over a contract: as a power-up, in the HUD and in the funnel of its report. */
  deal: { file: 'deal.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Big deal of Vertrieb: the handshake in gold, with a red seal. */
  bigDeal: { file: 'big-deal.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Revenue curve of Vertrieb: as a power-up and in front of its bar in the HUD. */
  curve: { file: 'curve.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Business card of Vertrieb: as a power-up and in front of its bar in the HUD. */
  card: { file: 'card.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Figures of Chefsessel, a report with a bar chart: as a power-up, in the HUD and in its report. */
  figures: { file: 'figures.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Budget folder of Chefsessel, "2027": as a power-up (with a golden glow) and in its report. */
  budget: { file: 'budget.svg', x: 0, y: 0, width: 24, height: 24 },
  /** Golden parachute of Chefsessel: as a power-up and in the HUD while the player holds it. */
  goldenChute: { file: 'golden-chute.svg', x: 0, y: 0, width: 24, height: 24 },
  /** The parachute in gold, when a golden parachute caught the fall. */
  'parachute-gold': { file: 'parachute-gold.svg', x: -32, y: -50, width: 64, height: 56 },
  /** Swivel chair of Chefsessel, as wide as a platform; the seat's top is the platform's top. */
  'swivel-chair': { file: 'swivel-chair.svg', x: 0, y: -16, width: 68, height: 52 },
  /** The rival of Vertrieb, looking right; his box (RIVAL_WIDTH × RIVAL_HEIGHT) from its top middle. */
  rival: { file: 'rival.svg', x: -18, y: -5, width: 36, height: 48 },
  /**
   * Power-ups of Rentenhimmel; the hammock, the cocktail and the wings also in front of their bars in the
   * HUD, the pension raise in front of its percentage, the cocktail (smaller) in the player's hand.
   */
  hammock: { file: 'hammock.svg', x: 0, y: 0, width: 24, height: 24 },
  golf: { file: 'golf.svg', x: 0, y: 0, width: 24, height: 24 },
  cocktail: { file: 'cocktail.svg', x: 0, y: 0, width: 24, height: 24 },
  wings: { file: 'wings.svg', x: 0, y: 0, width: 24, height: 24 },
  hook: { file: 'hook.svg', x: 0, y: 0, width: 24, height: 24 },
  raise: { file: 'raise.svg', x: 0, y: 0, width: 24, height: 24 },
  cake: { file: 'cake.svg', x: 0, y: 0, width: 24, height: 24 },
  /** The former boss of Rentenhimmel on his cloud, looking right: his box (FORMER_BOSS_WIDTH × FORMER_BOSS_HEIGHT) from its top left. */
  'former-boss': { file: 'former-boss.svg', x: 0, y: 0, width: 44, height: 50 },
  /** Golf green of Rentenhimmel, its hole on the right (rentenhimmelArt.ts mirrors it), and the flag beside the hole, from its foot. */
  'platform-green': { file: 'platform-green.svg', x: 0, y: -4, width: GREEN_WIDTH, height: 30 },
  'flag-18': { file: 'flag-18.svg', x: -2, y: -36, width: 20, height: 36 },
  /** Cruise ship of Rentenhimmel, its bow to the right; its deck is the platform's top. */
  'platform-ship': { file: 'platform-ship.svg', x: 0, y: -20, width: SHIP_WIDTH, height: 50 },
  /** The IMP logo on every imp's shirt, centred on the anchor point. */
  'imp-logo': { file: 'imp-logo-shirt.svg', x: -7, y: -3.5, width: 14, height: 7 },
  // Accessories of the skin (2.4), drawn at the anchor points of the pose (skin.ts).
  ...accessories('hat', HATS, HAT_BOX),
  ...accessories('glasses', GLASSES, GLASSES_BOX),
} satisfies Record<string, SpriteSpec>;

function accessories<P extends string, T extends readonly (readonly [string, string])[]>(prefix: P, list: T, box: Omit<SpriteSpec, 'file'>) {
  return Object.fromEntries(list.slice(1).map(([id]) => [`${prefix}-${id}`, { file: `${prefix}-${id}.svg`, ...box }])) as Record<
    `${P}-${Exclude<T[number][0], 'none'>}`,
    SpriteSpec
  >;
}

export type SpriteName = keyof typeof SPRITES;

/** Imp sprites share one box; the zone tints them (body, shade, horns replace these placeholders). */
const IMP_BOX = { x: -6, y: -12, width: 62, height: 56 };
const IMP_SPRITES: readonly ImpSprite[] = ['telefon', 'pager', 'flieger', 'feature', 'deadline', 'quartalsziel', 'bug'];
const IMP_PLACEHOLDERS = { body: '#ff0080', shade: '#800040', horns: '#80ff00' };

export class Sprites {
  private readonly rasters = new Map<string, HTMLCanvasElement>();
  private scale = 0;

  private constructor(
    private readonly images: Map<string, HTMLImageElement>,
    private readonly specs: Map<string, SpriteSpec>,
    /** Sources of the player sprites, recoloured for every skin. */
    private readonly skinned: Map<string, string>,
  ) {}

  /** Loads all sprites; player sprites get the default skin until `setSkin`. */
  static async load(): Promise<Sprites> {
    const images = new Map<string, HTMLImageElement>();
    const specs = new Map<string, SpriteSpec>();
    const skinned = new Map<string, string>();
    const colors = skinColors(DEFAULT_SKIN);
    await Promise.all(
      (Object.entries(SPRITES) as [SpriteName, SpriteSpec][]).map(async ([name, spec]) => {
        const svg = await fetchSvg(spec.file);
        if (spec.skinned) {
          skinned.set(name, svg);
        }
        images.set(name, await svgImage(spec.skinned ? recolorSvg(svg, colors) : svg));
        specs.set(name, spec);
      }),
    );
    // Every imp look of every zone, e.g. the blue pager imp of operations.
    const impSvgs = new Map(await Promise.all(IMP_SPRITES.map(async (sprite) => [sprite, await fetchSvg(`imp-${sprite}.svg`)] as const)));
    await Promise.all(
      ZONES.flatMap((zone, index) =>
        (Object.keys(zone.imps) as MonsterKind[]).map(async (kind) => {
          const look = zone.imps[kind];
          const svg = impSvgs
            .get(look.sprite)!
            .replaceAll(IMP_PLACEHOLDERS.body, look.body[0])
            .replaceAll(IMP_PLACEHOLDERS.shade, look.body[1])
            .replaceAll(IMP_PLACEHOLDERS.horns, look.horns);
          const skin = impSkin(index, kind);
          images.set(skin, await svgImage(svg));
          specs.set(skin, { file: `imp-${look.sprite}.svg`, ...IMP_BOX });
        }),
      ),
    );
    return new Sprites(images, specs, skinned);
  }

  /** Recolours the player sprites once per round; there is no recolouring per frame. */
  async setSkin(colors: SkinColors) {
    await Promise.all(
      [...this.skinned].map(async ([name, svg]) => {
        this.images.set(name, await svgImage(recolorSvg(svg, colors)));
        this.rasters.delete(name);
      }),
    );
  }

  /** The figure of the team mate (Projektmanagement) in its own colours, once per round, like `setSkin`. */
  async setBuddySkin(colors: SkinColors) {
    await Promise.all(
      [...this.skinned].map(async ([name, svg]) => {
        const buddy = buddySprite(name);
        this.images.set(buddy, await svgImage(recolorSvg(svg, colors)));
        this.specs.set(buddy, this.specs.get(name)!);
        this.rasters.delete(buddy);
      }),
    );
  }

  /** Draws a sprite at world position (x, y); the context is already scaled to world pixels. */
  draw(ctx: CanvasRenderingContext2D, name: SpriteName, x: number, y: number, scale: number) {
    this.drawAny(ctx, name, x, y, scale);
  }

  /** Draws the team mate's figure in a pose, like the player's (`setBuddySkin` first). */
  drawBuddy(ctx: CanvasRenderingContext2D, pose: Pose, x: number, y: number, scale: number) {
    this.drawAny(ctx, buddySprite(`player-${pose}`), x, y, scale);
  }

  /** Draws an imp in the look given by its skin (see zones.ts, impSkin). */
  drawImp(ctx: CanvasRenderingContext2D, skin: string, x: number, y: number, scale: number) {
    this.drawAny(ctx, this.specs.has(skin) ? skin : impSkin(0, 'wobbler'), x, y, scale);
  }

  /** The imp as a white silhouette at `alpha`, laid over it for the hit flash. */
  drawImpFlash(ctx: CanvasRenderingContext2D, skin: string, x: number, y: number, scale: number, alpha: number) {
    const name = this.specs.has(skin) ? skin : impSkin(0, 'wobbler');
    const spec = this.specs.get(name)!;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.drawImage(this.silhouette(name, scale), x + spec.x, y + spec.y, spec.width, spec.height);
    ctx.restore();
  }

  private drawAny(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, scale: number) {
    const spec = this.specs.get(name)!;
    ctx.drawImage(this.raster(name, scale), x + spec.x, y + spec.y, spec.width, spec.height);
  }

  private raster(name: string, scale: number): HTMLCanvasElement {
    if (scale !== this.scale) {
      this.rasters.clear();
      this.scale = scale;
    }
    let canvas = this.rasters.get(name);
    if (!canvas) {
      const spec = this.specs.get(name)!;
      canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.ceil(spec.width * scale));
      canvas.height = Math.max(1, Math.ceil(spec.height * scale));
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(this.images.get(name)!, 0, 0, canvas.width, canvas.height);
      this.rasters.set(name, canvas);
    }
    return canvas;
  }

  /** White silhouette of a raster, cached like the raster itself. */
  private silhouette(name: string, scale: number): HTMLCanvasElement {
    const raster = this.raster(name, scale); // clears the cache on a new scale
    const key = `${name}#white`;
    let canvas = this.rasters.get(key);
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = raster.width;
      canvas.height = raster.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(raster, 0, 0);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      this.rasters.set(key, canvas);
    }
    return canvas;
  }
}

/** The team mate's version of a player sprite, e.g. "buddy-jump" for "player-jump". */
function buddySprite(playerSprite: string): string {
  return playerSprite.replace(/^player-/, 'buddy-');
}

let figureParts: Promise<FigureParts> | undefined;

/** SVG sources for whole figures (mini figures in the top list, skin editor preview); loaded once. */
export function loadFigureParts(): Promise<FigureParts> {
  figureParts ??= (async () => {
    const poses: Pose[] = ['stand', 'jump', 'fall', 'shoot', 'dead'];
    const [poseSvgs, hatSvgs, glassesSvgs, parachute] = await Promise.all([
      Promise.all(poses.map((pose) => fetchSvg(`player-${pose}.svg`))),
      Promise.all(HATS.slice(1).map(([id]) => fetchSvg(`hat-${id}.svg`))),
      Promise.all(GLASSES.slice(1).map(([id]) => fetchSvg(`glasses-${id}.svg`))),
      fetchSvg('parachute.svg'),
    ]);
    return {
      poses: Object.fromEntries(poses.map((pose, i) => [pose, poseSvgs[i]])) as Record<Pose, string>,
      hats: Object.fromEntries(HATS.slice(1).map(([id], i) => [id, hatSvgs[i]])),
      glasses: Object.fromEntries(GLASSES.slice(1).map(([id], i) => [id, glassesSvgs[i]])),
      parachute,
    };
  })();
  figureParts.catch(() => (figureParts = undefined));
  return figureParts;
}

async function fetchSvg(file: string): Promise<string> {
  const response = await fetch(`/sprites/${file}`);
  if (!response.ok) {
    throw new Error(`Sprite ${file} nicht ladbar (HTTP ${response.status})`);
  }
  return response.text();
}

/** An image of an SVG source; a data: URL is allowed by the CSP (img-src 'self' data:). */
export async function svgImage(svg: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = svgDataUrl(svg);
  await image.decode();
  return image;
}

export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
