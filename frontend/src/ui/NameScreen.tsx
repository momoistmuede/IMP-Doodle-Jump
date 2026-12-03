import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState, type FormEvent } from 'react';
import { MAX_NAME_LENGTH } from '../api';
import { sound } from '../audio/sound';
import { PALETTE } from '../game/palette';
import { normalizeSeed, SEED_MAX_LENGTH } from '../game/seed';
import { loadLastName } from './lastName';
import { Title } from './Title';

/** Trims and collapses inner whitespace, like the backend (PlayerName). */
export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

interface Props {
  /**
   * Called with the normalized name and the entered seed (null = a random seed per round); the caller
   * loads the skin, `loading` shows that.
   */
  onSubmit: (name: string, seed: string | null) => void;
  onBack: () => void;
  loading: boolean;
}

/**
 * Before the round: who is playing? Prefilled with the last name used in this browser. Hidden behind
 * "Seed eingeben": a seed for the same map in every round; the default is a random one per round.
 */
export function NameScreen({ onSubmit, onBack, loading }: Props) {
  const [name, setName] = useState(loadLastName);
  const [seedOpen, setSeedOpen] = useState(false);
  const [seed, setSeed] = useState('');
  const normalized = normalizeName(name);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (normalized && !loading) {
      sound.play('click');
      onSubmit(normalized, seed || null);
    }
  };

  return (
    <Card sx={{ width: '100%', maxWidth: 520 }}>
      <CardContent>
        <Stack component="form" onSubmit={submit} spacing={3} sx={{ alignItems: 'center' }}>
          <Title />
          <Typography variant="h2" component="h2" sx={{ color: PALETTE.yellow }}>
            DEIN NAME?
          </Typography>
          <TextField
            aria-label="Dein Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            // The key that opened this screen may still be held: no auto-repeated spaces.
            onKeyDown={(e) => {
              if (e.repeat && e.key === ' ') e.preventDefault();
            }}
            autoFocus
            fullWidth
            slotProps={{ htmlInput: { maxLength: MAX_NAME_LENGTH } }}
            helperText={`${name.length}/${MAX_NAME_LENGTH}`}
          />
          {seedOpen && (
            <TextField
              aria-label="Seed"
              placeholder="SEED (LEER = ZUFALL)"
              value={seed}
              onChange={(e) => setSeed(normalizeSeed(e.target.value))}
              autoFocus
              fullWidth
              slotProps={{ htmlInput: { maxLength: SEED_MAX_LENGTH } }}
              helperText="GLEICHER SEED = GLEICHE MAP"
            />
          )}
          <Button type="submit" variant="contained" size="large" endIcon={<ArrowForwardIcon />} disabled={!normalized} loading={loading} fullWidth>
            Weiter
          </Button>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', justifyContent: 'center', rowGap: 1 }}>
            <Button
              color="secondary"
              onClick={() => {
                sound.play('click');
                onBack();
              }}
            >
              Zur Bestenliste
            </Button>
            {!seedOpen && (
              <Button
                color="secondary"
                onClick={() => {
                  sound.play('click');
                  setSeedOpen(true);
                }}
              >
                Seed eingeben
              </Button>
            )}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
