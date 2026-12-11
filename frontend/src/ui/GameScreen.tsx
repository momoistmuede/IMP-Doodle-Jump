import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useEffect, useRef, useState } from 'react';
import type { Highscore } from '../api';
import { playEventSounds } from '../audio/gameSounds';
import { sound } from '../audio/sound';
import { buddyLook } from '../game/buddy';
import { cheatCodeKey, createCheatCode } from '../game/cheatCode';
import { createGame, createInput, jumpToZone, toggleCheat, update, VIEW_HEIGHT, WORLD_WIDTH, zoneResults, type ZoneResults } from '../game/engine';
import { createHud, FONT_FAMILY, scoreShake, updateHud } from '../game/hud';
import { loadPictures, type Pictures } from '../game/pictures';
import { viewBackground } from '../game/background';
import { Renderer } from '../game/render';
import { formatScore } from '../game/scoreboard';
import { seedNumber } from '../game/seed';
import { Sprites } from '../game/sprites';
import { PALETTE } from '../game/palette';
import { sanitizeSkin, skinColors, type Skin } from '../game/skin';
import { SoundSettings } from './SoundSettings';
import { ARCADE_FONT } from './theme';

/** Longest simulated step, so a stalled tab does not teleport the player. */
const MAX_STEP = 1 / 30;
/** Pause between falling off the screen and the game-over screen. */
const GAME_OVER_DELAY_MS = 600;

/**
 * Arrow keys or WASD (by key position, so it works on every keyboard layout). An action is on while
 * any of its keys is held; up also jumps (in cheat mode it flies up).
 */
const HELD_KEYS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  jump: ['Space', 'ArrowUp', 'KeyW'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
} as const;
const CONTROL_KEYS = new Set([...Object.values(HELD_KEYS).flat(), 'Enter', 'KeyF']);
/** In cheat mode the keys 1 to 9 (also on the number pad) jump to the start of zone 1 to 9. */
const ZONE_KEY = /^(?:Digit|Numpad)([1-9])$/;

/** Frame around the playfield, in CSS pixels. */
const FRAME = 4;
/** Space around the game, as in App.tsx (p: 2). */
const PAGE_PADDING = 16;
const MAX_HEIGHT = 900;

/**
 * The score sits in a tab on the top edge of the frame, centred on the frame line, in the colour of
 * the zone's background. Sizes in world pixels, so the tab scales with the playfield. It reaches
 * 24 world pixels (plus half the frame) into the playfield; the HI and NEXT lines start below it (hud.ts).
 */
const TAB_FONT = 32;
const TAB_PADDING = 8;
const TAB_OVERHANG = TAB_FONT / 2 + TAB_PADDING;
/** Size of the tab while the score pulses after bonus points. */
const SCORE_PULSE = 1.1;
const TAB_CENTERED = 'translate(-50%, -50%)';

/**
 * One world pixel in CSS pixels: the playfield plus the tab sticking out above it fit into the
 * window, but the playfield is never higher than MAX_HEIGHT.
 */
const UNIT = `min(
  (100vh - ${2 * PAGE_PADDING}px) / ${VIEW_HEIGHT + TAB_OVERHANG},
  (100vw - ${2 * PAGE_PADDING}px) / ${WORLD_WIDTH},
  ${MAX_HEIGHT / VIEW_HEIGHT}px
)`;
const world = (pixels: number) => `calc(var(--unit) * ${pixels})`;

/** Font, sprites and background pictures are loaded once; otherwise the first frame would show the fallback font. */
let assets: Promise<{ sprites: Sprites; pictures: Pictures }> | undefined;
function loadAssets(): Promise<{ sprites: Sprites; pictures: Pictures }> {
  assets ??= Promise.all([document.fonts.load(`32px ${FONT_FAMILY}`), Sprites.load(), loadPictures()]).then(([, sprites, pictures]) => ({ sprites, pictures }));
  assets.catch(() => (assets = undefined)); // try again next round
  return assets;
}

interface Props {
  /** The player's name, for the terminal prompt at every zone change. */
  name: string;
  /** The player's look; the sprites are recoloured once per round. */
  skin: Skin;
  /** The round's world comes from this seed (seed.ts); it is shown in the HUD. */
  seed: string;
  /** The top 10 for HI and NEXT in the HUD; place 1 (or 2, if that is the player) is the team mate in Projektmanagement. */
  highscores: Highscore[];
  /**
   * `cheated`: the cheat mode was on in this round. `zones`: what the collectibles of the zones brought
   * (so far, if the round ended in that zone); each null if the player passed none of them.
   */
  onGameOver: (score: number, cheated: boolean, zones: ZoneResults) => void;
}

export function GameScreen({ name, skin, seed, highscores, onGameOver }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tabRef = useRef<HTMLDivElement>(null);
  /** The sound settings are open: the game stands still (the music keeps playing, to hear the volume). */
  const pausedRef = useRef(false);
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;
  const topRef = useRef(highscores.map((h) => h.score));
  /** Place 1 helps out as the team mate (place 2 if the player is place 1); else a random colleague. Fixed for the round. */
  const buddyRef = useRef(buddyLook(highscores, name));
  const skinRef = useRef(skin);
  const seedRef = useRef(seed);
  const nameRef = useRef(name);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const tab = tabRef.current!;
    const state = createGame(seedNumber(seedRef.current), { intro: true });
    const input = createInput();
    /** Control keys held right now (event.code). */
    const held = new Set<string>();
    const cheatCode = createCheatCode();
    const hud = createHud(topRef.current, seedRef.current, nameRef.current);
    let renderer: Renderer | undefined;
    let frame = 0;
    let last = 0;
    let stopped = false;
    let muffled = false;
    let gameOverTimer: ReturnType<typeof setTimeout> | undefined;
    let shownScore = '';
    let shownTransform = '';
    let shownBackground = '';

    /**
     * Writes score and background straight into the tab, so React does not re-render every frame. It
     * pulses after bonus points; after deducted points it flashes red and shakes.
     */
    const updateTab = () => {
      const score = formatScore(state.score);
      if (score !== shownScore) {
        tab.textContent = shownScore = score;
      }
      const shake = scoreShake(hud);
      const transform =
        hud.pulse > 0 || shake !== 0 ? `${TAB_CENTERED} translateX(${world(shake)}) scale(${hud.pulse > 0 ? SCORE_PULSE : 1})` : '';
      if (transform !== shownTransform) {
        tab.style.transform = shownTransform = transform;
      }
      const background = hud.alarm > 0 ? PALETTE.red : viewBackground(state).color;
      if (background !== shownBackground) {
        tab.style.backgroundColor = shownBackground = background;
      }
    };

    const setKey = (event: KeyboardEvent, down: boolean) => {
      // While paused the keys belong to the sound settings (switch, sliders, Esc).
      if (pausedRef.current || !CONTROL_KEYS.has(event.code)) {
        return;
      }
      event.preventDefault(); // no page scrolling, no button clicks
      // Space or Enter skips the intro; only a new key press counts, not the key repeat.
      if (down && !event.repeat && (event.code === 'Space' || event.code === 'Enter')) {
        input.skip = true;
      }
      if (down) {
        held.add(event.code);
      } else {
        held.delete(event.code);
      }
      for (const [action, keys] of Object.entries(HELD_KEYS) as [keyof typeof HELD_KEYS, readonly string[]][]) {
        input[action] = keys.some((key) => held.has(key));
      }
      if (event.code === 'KeyF' && down && !event.repeat) {
        input.fire = true;
      }
    };
    /** Forgets all held keys, e.g. when the window loses focus. */
    const releaseAll = () => {
      held.clear();
      Object.assign(input, createInput());
    };
    const onKeyDown = (event: KeyboardEvent) => {
      // Ü three times: debug mode on or off (see cheatCode.ts).
      if (!pausedRef.current && !event.repeat && cheatCodeKey(cheatCode, event.key, event.timeStamp)) {
        toggleCheat(state);
      }
      const zoneKey = ZONE_KEY.exec(event.code);
      if (zoneKey && !pausedRef.current && !event.repeat) {
        jumpToZone(state, Number(zoneKey[1]) - 1); // only in cheat mode
      }
      // A new press of a control key or Esc takes the controls back from Claude Code; a held one does
      // not. Not the Esc that closes the sound settings (the HUD is still paused then).
      if (!pausedRef.current && !hud.paused && !event.repeat && (CONTROL_KEYS.has(event.code) || event.code === 'Escape')) {
        input.interrupt = true;
        if (event.code === 'Escape') {
          input.escape = true; // and Esc skips the review of the finale
        }
      }
      setKey(event, true);
    };
    const onKeyUp = (event: KeyboardEvent) => setKey(event, false);
    const onBlur = releaseAll;
    /** The mouse over the playfield, in world pixels: it chooses in the dialog of the finale. */
    const point = (event: MouseEvent, click: boolean) => {
      input.pointer = { x: (event.offsetX / canvas.clientWidth) * WORLD_WIDTH, y: (event.offsetY / canvas.clientHeight) * VIEW_HEIGHT, click };
    };
    const onMouseMove = (event: MouseEvent) => point(event, false);
    const onClick = (event: MouseEvent) => point(event, true);
    const onMouseLeave = () => (input.pointer = null);

    const loop = (now: number) => {
      // The first frame's timestamp can lie before `last` (taken with performance.now()): never negative.
      const dt = Math.max(0, Math.min(MAX_STEP, (now - last) / 1000));
      last = now;
      if (pausedRef.current !== hud.paused) {
        hud.paused = pausedRef.current;
        releaseAll(); // no key stays held across the pause
      }
      if (!hud.paused) {
        update(state, input, dt);
        input.fire = false;
        input.skip = false;
        input.interrupt = false;
        input.escape = false;
        if (input.pointer) {
          input.pointer.click = false;
        }
        if (updateHud(hud, state, dt)) {
          sound.play('overtake');
        }
        playEventSounds(state.events, state);
        state.events = [];
        if (state.parachute !== muffled) {
          muffled = state.parachute;
          sound.setMuffled(muffled);
        }
      }
      hud.muted = sound.current.muted;
      updateTab();

      // Canvas resolution follows its CSS size and the device pixel ratio.
      const width = Math.round(canvas.clientWidth * devicePixelRatio);
      if (canvas.width !== width) {
        canvas.width = width;
        canvas.height = Math.round((width * VIEW_HEIGHT) / WORLD_WIDTH);
      }
      renderer!.render(state, hud, canvas.width / WORLD_WIDTH);

      if (state.over) {
        gameOverTimer = setTimeout(
          () => onGameOverRef.current(state.score, state.cheated, zoneResults(state)),
          GAME_OVER_DELAY_MS,
        );
      } else {
        frame = requestAnimationFrame(loop);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('click', onClick);
    canvas.addEventListener('mouseleave', onMouseLeave);
    loadAssets()
      .then(async (assets) => {
        await assets.sprites.setSkin(skinColors(skinRef.current));
        await assets.sprites.setBuddySkin(skinColors(buddyRef.current.skin));
        return assets;
      })
      .then(
        ({ sprites, pictures }) => {
          if (stopped) return;
          renderer = new Renderer(ctx, sprites, pictures, sanitizeSkin(skinRef.current), buddyRef.current);
          updateTab();
          tab.style.visibility = 'visible'; // only now, with the arcade font loaded
          last = performance.now();
          frame = requestAnimationFrame(loop);
        },
        (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
      );
    return () => {
      stopped = true;
      sound.setMuffled(false);
      cancelAnimationFrame(frame);
      clearTimeout(gameOverTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return (
    <Box
      sx={{
        '--unit': UNIT,
        position: 'relative',
        width: world(WORLD_WIDTH),
        height: world(VIEW_HEIGHT),
        mt: world(TAB_OVERHANG),
      }}
    >
      <Box
        component="canvas"
        ref={canvasRef}
        aria-label="Spielfeld"
        sx={{ display: 'block', width: '100%', height: '100%', bgcolor: PALETTE.paper, outline: `${FRAME}px solid ${PALETTE.slate}` }}
      />
      <Box
        ref={tabRef}
        sx={{
          visibility: 'hidden',
          position: 'absolute',
          top: -FRAME / 2,
          left: '50%',
          transform: TAB_CENTERED,
          p: world(TAB_PADDING),
          border: `${FRAME}px solid ${PALETTE.slate}`,
          bgcolor: PALETTE.paper,
          // White with a dark outline like the HUD texts (hud.ts), readable on every zone's colour.
          color: PALETTE.white,
          WebkitTextStroke: `${world(TAB_FONT / 5)} ${PALETTE.ink}`,
          paintOrder: 'stroke fill',
          fontFamily: ARCADE_FONT,
          fontSize: world(TAB_FONT),
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      />
      {/* Over the speaker the HUD draws at the top left: opens the sound settings and pauses. */}
      <SoundSettings
        overlay
        onOpenChange={(open) => (pausedRef.current = open)}
        sx={{ position: 'absolute', left: world(2), top: world(4), width: world(32), height: world(28) }}
      />
      {error && (
        <Typography color="error" sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', p: 2, textAlign: 'center' }}>
          {error}
        </Typography>
      )}
    </Box>
  );
}
