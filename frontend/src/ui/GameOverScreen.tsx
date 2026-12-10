import ListIcon from '@mui/icons-material/List';
import PersonIcon from '@mui/icons-material/Person';
import RepeatIcon from '@mui/icons-material/Repeat';
import ReplayIcon from '@mui/icons-material/Replay';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Rating from '@mui/material/Rating';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { keyframes } from '@mui/material/styles';
import { useCallback, useEffect, useRef, useState } from 'react';
import { submitScore, type Highscore, type SubmitResult } from '../api';
import { sound } from '../audio/sound';
import { TICKET_TOTAL, type ZoneResults } from '../game/engine';
import { PALETTE } from '../game/palette';
import {
  fixedLabel,
  formatCount,
  formatMilestones,
  formatSatisfaction,
  formatScore,
  MILESTONES_REACHED,
  placeFor,
  PROJECT_DONE,
  projectDone,
  projectProgress,
  roundSatisfaction,
  TICKET_PARTS,
} from '../game/scoreboard';
import type { MilestoneReport, TicketReport } from '../game/zoneChange';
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
  /**
   * What the zones' collectibles brought (so far, if the round ended in that zone): the customer
   * satisfaction of the hotline, the tickets of Professional Service, the milestones of
   * Projektmanagement; each null if the player passed none of them.
   */
  zones: ZoneResults;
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
export function GameOverScreen({ name, score, cheated, seed, zones, highscores, onSaved, onReplay, onReplaySeed, onChangePlayer, onHighscores }: Props) {
  const { satisfaction, stars, tickets, milestones } = zones;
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
                {stars !== null && <Typography variant="body2">· {formatCount(stars.collected, stars.total)} STERNE</Typography>}
              </Stack>
            )}
            {tickets !== null && <TicketSummary report={tickets} />}
            {milestones !== null && <MilestoneSummary report={milestones} />}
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

/**
 * The tickets of Professional Service: how many of all were fixed, and a bar in traffic-light colours
 * as at the end of the zone; ended within the zone, the tickets not yet passed stay dark.
 */
function TicketSummary({ report }: { report: TicketReport }) {
  const legend = TICKET_PARTS.map((part) => `${report[part.key]} ${part.label}`).join(' · ');
  const ahead = TICKET_TOTAL - TICKET_PARTS.reduce((sum, part) => sum + report[part.key], 0);
  return (
    <Stack spacing={0.5} sx={{ alignItems: 'center', width: '100%', maxWidth: 300 }}>
      <Typography variant="body2">
        {formatCount(report.fixed, TICKET_TOTAL)} {fixedLabel(report.fixed)}
      </Typography>
      <Box role="img" aria-label={legend} sx={{ display: 'flex', width: '100%', height: 12, bgcolor: PALETTE.black, border: `2px solid ${PALETTE.ink}` }}>
        {TICKET_PARTS.map((part) => (report[part.key] > 0 ? <Box key={part.key} sx={{ flexGrow: report[part.key], bgcolor: part.color }} /> : null))}
        {ahead > 0 && <Box sx={{ flexGrow: ahead }} />}
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
        {legend}
      </Typography>
    </Stack>
  );
}

/** The progress bar of the milestones fills in this many seconds, as at the end of the zone. */
const MILESTONE_FILL_SECONDS = 1.2;
const fillUp = keyframes`
  from { width: 0; }
`;
const reachMilestone = keyframes`
  from { background-color: ${PALETTE.grey}; }
  to { background-color: ${PALETTE.red}; }
`;
const stamp = keyframes`
  from { opacity: 0; transform: scale(1.6); }
  to { opacity: 1; transform: scale(1); }
`;
/** Without motion for those who asked for less of it. */
const STILL = { '@media (prefers-reduced-motion: reduce)': { animation: 'none' } };

/**
 * The milestones of Projektmanagement, as at the end of the zone: how many of the plan were reached and
 * the project's progress, a bar that fills from the left with a diamond per milestone (red once the
 * bar has reached it). With all of them reached "PROJEKT ABGESCHLOSSEN!" comes in below in gold.
 */
function MilestoneSummary({ report }: { report: MilestoneReport }) {
  const progress = projectProgress(report);
  const fill = MILESTONE_FILL_SECONDS * (progress / 100); // the bar fills evenly: shorter for less progress
  return (
    <Stack spacing={0.5} sx={{ alignItems: 'center', width: '100%', maxWidth: 300 }}>
      <Typography variant="body2">
        {formatMilestones(report)} {MILESTONES_REACHED}
      </Typography>
      <Box
        role="progressbar"
        aria-label="Projektfortschritt"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        sx={{ position: 'relative', width: '100%', height: 14, bgcolor: PALETTE.paper, border: `2px solid ${PALETTE.ink}`, borderRadius: 7, overflow: 'hidden' }}
      >
        <Box sx={{ width: `${progress}%`, height: '100%', bgcolor: PALETTE.violet, animation: `${fillUp} ${fill}s linear`, ...STILL }} />
        {Array.from({ length: report.total }, (_, i) => {
          const at = (i + 0.5) / report.total;
          const reached = i < report.reached;
          return (
            <Box
              key={i}
              sx={{
                position: 'absolute',
                left: `${at * 100}%`,
                top: '50%',
                width: 7,
                height: 7,
                transform: 'translate(-50%, -50%) rotate(45deg)',
                bgcolor: reached ? PALETTE.red : PALETTE.grey,
                border: `1px solid ${PALETTE.ink}`,
                animation: reached ? `${reachMilestone} 0.1s linear ${MILESTONE_FILL_SECONDS * at}s both` : 'none',
                ...STILL,
              }}
            />
          );
        })}
      </Box>
      <Typography variant="caption" color="text.secondary">
        PROJEKTFORTSCHRITT {progress} %
      </Typography>
      {projectDone(report) && (
        <Typography variant="body2" sx={{ color: PALETTE.gold, animation: `${stamp} 0.25s ease-out ${MILESTONE_FILL_SECONDS}s both`, ...STILL }}>
          {PROJECT_DONE}
        </Typography>
      )}
    </Stack>
  );
}
