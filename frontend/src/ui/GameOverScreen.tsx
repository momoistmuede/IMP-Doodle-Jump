import ListIcon from '@mui/icons-material/List';
import PersonIcon from '@mui/icons-material/Person';
import RepeatIcon from '@mui/icons-material/Repeat';
import ReplayIcon from '@mui/icons-material/Replay';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Rating from '@mui/material/Rating';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useCallback, useEffect, useRef, useState } from 'react';
import { submitScore, type Highscore, type SubmitResult } from '../api';
import { sound } from '../audio/sound';
import { PALETTE } from '../game/palette';
import { formatSatisfaction, formatScore, placeFor, roundSatisfaction } from '../game/scoreboard';
import { KeyLegend, type KeyLegendEntry } from './Controls';
import { blink } from './theme';
import { Title } from './Title';

/** Keyboard legend under the buttons, in the style of the start screen. */
const GAME_OVER_KEYS: KeyLegendEntry[] = [{ groups: [['Leertaste']], action: 'nochmal' }];

interface Props {
  name: string;
  score: number;
  /** The cheat mode was on in this round: nothing is saved and there is no new highscore. */
  cheated: boolean;
  /** The round's seed: noted down, it brings back the same map. */
  seed: string;
  /** Customer satisfaction of the hotline (1 to 5, so far if the round ended there); null if no rating star was passed. */
  satisfaction: number | null;
  /** The top 10 before this round, for "NEUER HIGHSCORE – PLATZ 3!". */
  highscores: Highscore[];
  /** The score was saved; the caller reloads the top list. */
  onSaved: (result: SubmitResult) => void;
  /** Again: with an entered seed on the same map, otherwise on a new random one. */
  onReplay: () => void;
  /** Only with a random seed: this map once more. */
  onReplaySeed?: () => void;
  onChangePlayer: () => void;
  onHighscores: () => void;
}

type SaveState = { kind: 'saving' } | { kind: 'saved'; result: SubmitResult } | { kind: 'error'; message: string };

/**
 * After the round: the score is saved automatically under the player's name (the backend keeps only
 * the best one, so a bad round does no harm), unless the cheat mode was on. No "Continue?": whoever
 * dies starts again.
 */
export function GameOverScreen({ name, score, cheated, seed, satisfaction, highscores, onSaved, onReplay, onReplaySeed, onChangePlayer, onHighscores }: Props) {
  const [state, setState] = useState<SaveState>({ kind: 'saving' });
  const place = cheated
    ? null
    : placeFor(
        highscores.map((h) => h.score),
        score,
      );
  const onSavedRef = useRef(onSaved);
  onSavedRef.current = onSaved;
  const started = useRef(false);

  const save = useCallback(() => {
    setState({ kind: 'saving' });
    submitScore(name, score).then(
      (result) => {
        setState({ kind: 'saved', result });
        onSavedRef.current(result);
      },
      (e: unknown) => setState({ kind: 'error', message: e instanceof Error ? e.message : String(e) }),
    );
  }, [name, score]);

  // Exactly once, also under React's StrictMode double effects.
  useEffect(() => {
    if (!started.current && !cheated) {
      started.current = true;
      save();
    }
  }, [save, cheated]);

  // After the game-over melody: a jingle for a new highscore, then the calm title loop.
  useEffect(() => {
    if (place !== null) {
      sound.play('highscore', { delay: 1.2 });
    }
    const timer = setTimeout(() => sound.playMusic('title'), 2500);
    return () => clearTimeout(timer);
  }, [place]);

  // Space = again, with the same name and skin; the key held from the last jump does not count.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' && !event.repeat) {
        event.preventDefault();
        onReplay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onReplay]);

  const click = (action: () => void) => () => {
    sound.play('click');
    action();
  };

  return (
    <Card sx={{ width: '100%', maxWidth: 520 }}>
      <CardContent>
        <Stack spacing={3} sx={{ alignItems: 'center' }}>
          <Title logo={false} />
          <Typography variant="h1" component="h2" sx={{ color: PALETTE.red, animation: `${blink} 1s steps(1) infinite` }}>
            GAME OVER
          </Typography>
          <Stack spacing={1} sx={{ alignItems: 'center' }}>
            <Typography variant="h3" component="p">
              {formatScore(score)}
            </Typography>
            {place !== null && <Typography sx={{ color: PALETTE.yellow, textAlign: 'center' }}>NEUER HIGHSCORE – PLATZ {place}!</Typography>}
            {satisfaction !== null && (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
                <Rating
                  value={roundSatisfaction(satisfaction)}
                  precision={0.1}
                  readOnly
                  size="small"
                  getLabelText={() => `Kundenzufriedenheit ${formatSatisfaction(satisfaction)}`}
                  sx={{ color: PALETTE.yellow }}
                />
                <Typography variant="body2">KUNDENZUFRIEDENHEIT {formatSatisfaction(satisfaction)}</Typography>
              </Stack>
            )}
            <Typography variant="body2" color="text.secondary">
              SEED {seed}
            </Typography>
          </Stack>

          {cheated && (
            <Typography variant="body2" sx={{ color: PALETTE.yellow, textAlign: 'center' }}>
              CHEAT-RUNDE – NICHT GESPEICHERT
            </Typography>
          )}
          {!cheated && state.kind === 'saving' && (
            <Typography variant="body2" color="text.secondary">
              SPEICHERE FÜR {name.toUpperCase()} …
            </Typography>
          )}
          {state.kind === 'saved' && (
            <Typography variant="body2" sx={{ textAlign: 'center', color: state.result.newBest ? PALETTE.neon : 'text.secondary' }}>
              {state.result.newBest
                ? `NEUER REKORD FÜR ${name.toUpperCase()} – PLATZ ${state.result.rank}`
                : `${name.toUpperCase()}: REKORD BLEIBT BEI ${formatScore(state.result.best.score)}`}
            </Typography>
          )}
          {state.kind === 'error' && (
            <Alert
              severity="error"
              sx={{ width: '100%' }}
              action={
                <Button color="inherit" size="small" onClick={click(save)}>
                  Erneut versuchen
                </Button>
              }
            >
              {state.message}
            </Alert>
          )}

          <Button variant="contained" size="large" startIcon={<ReplayIcon />} onClick={onReplay} fullWidth>
            Nochmal
          </Button>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', justifyContent: 'center', rowGap: 1 }}>
            <Button startIcon={<PersonIcon />} onClick={click(onChangePlayer)}>
              Spieler wechseln
            </Button>
            <Button startIcon={<ListIcon />} color="secondary" onClick={click(onHighscores)}>
              Bestenliste
            </Button>
            {onReplaySeed && (
              <Button startIcon={<RepeatIcon />} color="secondary" onClick={onReplaySeed}>
                Gleicher Seed
              </Button>
            )}
          </Stack>
          <KeyLegend entries={GAME_OVER_KEYS} />
        </Stack>
      </CardContent>
    </Card>
  );
}
