import { noteFrequency as n, type Tone } from './synth';

/**
 * All sound effects as 8-bit tone recipes (see docs/konzept-arcade.md, 6.1). They are rendered once
 * at start-up; nothing is loaded from the network.
 */
export const EFFECTS = {
  /** The most frequent sound: short and quiet. */
  jump: [{ wave: 'square', freq: 280, to: 620, duration: 0.09, volume: 0.18, duty: 0.25 }],
  spring: [{ wave: 'square', freq: 180, to: 900, duration: 0.35, volume: 0.3, vibrato: { depth: 2, rate: 18 } }],
  shoot: [{ wave: 'square', freq: 1400, to: 300, duration: 0.12, volume: 0.25, duty: 0.25 }],
  /** Hit, but not dead yet. */
  monsterHit: [
    { wave: 'noise', freq: 3000, duration: 0.03, volume: 0.4 },
    { wave: 'square', freq: 220, to: 160, duration: 0.06, volume: 0.3 },
  ],
  killShot: [
    { wave: 'noise', freq: 2400, to: 300, duration: 0.45, volume: 0.6 },
    { wave: 'square', freq: 200, to: 50, duration: 0.25, volume: 0.25, at: 0 },
  ],
  killStomp: [
    { wave: 'saw', freq: 300, to: 60, duration: 0.18, volume: 0.4 },
    { wave: 'noise', freq: 900, duration: 0.12, volume: 0.3, at: 0 },
  ],
  hurt: [
    { wave: 'square', freq: 700, to: 250, duration: 0.18, volume: 0.35 },
    { wave: 'triangle', freq: 110, to: 70, duration: 0.3, volume: 0.6 },
  ],
  /** Falling whistle when dropping below the screen. */
  fall: [{ wave: 'triangle', freq: 1800, to: 300, duration: 0.7, volume: 0.35, envelope: 'hold' }],
  /** Fabric opening. */
  parachuteOpen: [{ wave: 'noise', freq: 500, to: 200, duration: 0.3, volume: 0.6 }],
  parachuteLand: [{ wave: 'noise', freq: 700, duration: 0.08, volume: 0.45 }],
  break: [
    { wave: 'noise', freq: 4000, duration: 0.05, volume: 0.5 },
    { wave: 'noise', freq: 1500, duration: 0.12, volume: 0.4 },
  ],
  heart: arpeggio(['C5', 'E5', 'G5', 'C6'], 0.07, 'square', 0.25),
  /** Coin "kling". */
  heartBonus: [
    { wave: 'square', freq: n('B5'), duration: 0.06, volume: 0.25, envelope: 'hold' },
    { wave: 'square', freq: n('E6'), duration: 0.3, volume: 0.25 },
  ],
  warn: [{ wave: 'square', freq: 880, duration: 0.09, volume: 0.25, envelope: 'hold', duty: 0.25 }],
  /** NEXT moved on: a place was overtaken. */
  overtake: [
    { wave: 'triangle', freq: n('E6'), duration: 0.08, volume: 0.5, envelope: 'hold' },
    { wave: 'triangle', freq: n('A6'), duration: 0.2, volume: 0.5 },
  ],
  /** The phone imp is about to appear: a ringing trill. */
  ring: ringing(10),
  /** Collected a "Rückruf" phone: it rings twice. */
  callback: [...ringing(6), ...ringing(6, 0.32)],
  /** Called back after a fall: a ring, then the cord pulls the player up with a springy glide. */
  recall: [...ringing(8), { wave: 'square', freq: 180, to: 1100, duration: 0.75, volume: 0.22, at: 0.45, vibrato: { depth: 1.5, rate: 14 } }],
  /** Set down on the platform: a soft landing and the click of a handset hung up. */
  recallLand: [
    { wave: 'noise', freq: 700, duration: 0.08, volume: 0.45 },
    { wave: 'square', freq: 520, to: 260, duration: 0.05, volume: 0.25, at: 0.12 },
    { wave: 'square', freq: 260, duration: 0.04, volume: 0.2, at: 0.17 },
  ],
  /** A key of the terminal in the zone change: a short mechanical click. */
  key: [
    { wave: 'noise', freq: 6000, duration: 0.012, volume: 0.35 },
    { wave: 'square', freq: 140, to: 90, duration: 0.025, volume: 0.18, at: 0 },
  ],
  /** Enter: a heavier click, and the key coming back up. */
  keyEnter: [
    { wave: 'noise', freq: 4000, duration: 0.02, volume: 0.45 },
    { wave: 'square', freq: 110, to: 70, duration: 0.05, volume: 0.25, at: 0 },
    { wave: 'noise', freq: 2500, duration: 0.015, volume: 0.3, at: 0.07 },
  ],
  gameOver: [
    ...arpeggio(['G4', 'F#4', 'F4'], 0.2, 'square', 0.3, 'hold'),
    { wave: 'square', freq: n('E4'), to: n('C4'), duration: 0.7, volume: 0.3, vibrato: { depth: 0.4, rate: 6 } },
  ],
  highscore: [
    ...arpeggio(['C5', 'E5', 'G5'], 0.1, 'square', 0.25, 'hold'),
    ...arpeggio(['C6', 'G5', 'C6'], 0.1, 'square', 0.25, 'hold'),
    { wave: 'square', freq: n('E6'), duration: 0.5, volume: 0.25, vibrato: { depth: 0.3, rate: 7 } },
  ],
  insertCoin: [
    { wave: 'square', freq: n('B5'), duration: 0.07, volume: 0.25, envelope: 'hold' },
    { wave: 'square', freq: n('E6'), duration: 0.25, volume: 0.25 },
    ...arpeggio(['G5', 'C6', 'E6', 'G6'], 0.05, 'triangle', 0.4),
  ],
  click: [{ wave: 'square', freq: 1200, duration: 0.025, volume: 0.15, duty: 0.25 }],
  /** Points power-up: a bright double "kling", the same in every zone. */
  points: [
    { wave: 'square', freq: n('E6'), duration: 0.05, volume: 0.22, envelope: 'hold', duty: 0.25 },
    { wave: 'square', freq: n('B6'), duration: 0.05, volume: 0.22, envelope: 'hold', duty: 0.25 },
    { wave: 'square', freq: n('E7'), duration: 0.25, volume: 0.2, duty: 0.25 },
  ],
  /** Rating star of the hotline: a quick rising sparkle, lighter than the points. */
  star: arpeggio(['A5', 'E6', 'A6'], 0.045, 'triangle', 0.4),
  /** Ticket of Professional Service fixed: a short "done" double blip, lower and drier than the points. */
  ticket: [
    { wave: 'square', freq: n('G5'), duration: 0.04, volume: 0.2, envelope: 'hold', duty: 0.25 },
    { wave: 'square', freq: n('D6'), duration: 0.14, volume: 0.2, duty: 0.25 },
  ],
  /** Priority ticket fixed: a stamp, then a bright run up. */
  prio: [
    { wave: 'noise', freq: 900, duration: 0.05, volume: 0.4 },
    ...arpeggio(['C6', 'E6', 'G6'], 0.05, 'square', 0.22, 'hold'),
    { wave: 'square', freq: n('C7'), duration: 0.22, volume: 0.2 },
  ],
  /** Priority ticket escalated (left the screen uncollected): a falling two-tone alarm and a low thud. */
  escalation: [
    { wave: 'square', freq: 990, to: 620, duration: 0.16, volume: 0.25, envelope: 'hold' },
    { wave: 'square', freq: 990, to: 620, duration: 0.16, volume: 0.25, envelope: 'hold' },
    { wave: 'triangle', freq: 110, to: 55, duration: 0.35, volume: 0.6 },
  ],
  /** Remote laptop collected, remote maintenance starts: a short modem handshake, then the "connected" ping. */
  laptop: [
    ...Array.from({ length: 6 }, (_, i): Tone => ({ wave: 'square', freq: i % 2 === 0 ? 1300 : 2100, duration: 0.04, volume: 0.14, envelope: 'hold', duty: 0.5, at: i * 0.045 })),
    { wave: 'noise', freq: 6000, duration: 0.1, volume: 0.12, at: 0.28 },
    { wave: 'square', freq: n('E6'), duration: 0.08, volume: 0.2, at: 0.4 },
    { wave: 'square', freq: n('B6'), duration: 0.16, volume: 0.2, at: 0.48 },
  ],
  /** Remote maintenance shoots a VPN tunnel to a ticket: a rising zap, then the data hiss. */
  tunnel: [
    { wave: 'square', freq: 600, to: 2400, duration: 0.12, volume: 0.15, duty: 0.25 },
    { wave: 'noise', freq: 8000, duration: 0.05, volume: 0.08, at: 0.1 },
  ],
  /** Remote maintenance runs out: the connection drops, two falling beeps. */
  remoteEnd: [
    { wave: 'square', freq: n('B5'), duration: 0.08, volume: 0.18 },
    { wave: 'square', freq: n('E5'), duration: 0.16, volume: 0.18, at: 0.09 },
  ],
  /** Toolbox collected: the lid clanks open, then a quick ratchet up. */
  toolbox: [
    { wave: 'noise', freq: 2500, duration: 0.05, volume: 0.45 },
    { wave: 'square', freq: 330, to: 220, duration: 0.06, volume: 0.25, at: 0 },
    ...Array.from({ length: 4 }, (_, i): Tone => ({ wave: 'square', freq: n('C5') * 1.26 ** i, duration: 0.045, volume: 0.2, envelope: 'hold', duty: 0.25, at: 0.1 + i * 0.05 })),
    { wave: 'square', freq: n('C6'), duration: 0.18, volume: 0.2, at: 0.3 },
  ],
  /** A breaking platform repaired: two turns of the wrench and a metallic "kling". */
  repair: [
    { wave: 'noise', freq: 5000, duration: 0.025, volume: 0.35 },
    { wave: 'noise', freq: 5000, duration: 0.025, volume: 0.35, at: 0.07 },
    { wave: 'triangle', freq: n('A6'), duration: 0.18, volume: 0.35, at: 0.13 },
  ],
  /** The toolbox runs out: the lid falls shut. */
  toolboxEnd: [
    { wave: 'square', freq: 440, to: 220, duration: 0.1, volume: 0.25 },
    { wave: 'noise', freq: 1200, duration: 0.08, volume: 0.4 },
  ],
  /** The ticket report of Professional Service: a stamp on the report, then a short jingle. */
  report: [
    { wave: 'noise', freq: 600, duration: 0.07, volume: 0.5 },
    ...arpeggio(['C5', 'E5', 'G5', 'C6'], 0.08, 'square', 0.22, 'hold'),
    { wave: 'square', freq: n('E6'), duration: 0.4, volume: 0.22, vibrato: { depth: 0.3, rate: 7 } },
  ],
  /** Milestone reached (Projektmanagement): the flag flaps, then a bright run up to a held note. */
  milestone: [
    { wave: 'noise', freq: 3000, to: 1200, duration: 0.06, volume: 0.25 },
    ...arpeggio(['G5', 'C6', 'E6'], 0.05, 'square', 0.2, 'hold'),
    { wave: 'square', freq: n('G6'), duration: 0.22, volume: 0.2, vibrato: { depth: 0.3, rate: 8 } },
  ],
  /** The team mate joins: a high five, then a friendly "hey!" going up. */
  buddy: [
    { wave: 'noise', freq: 5000, duration: 0.04, volume: 0.5 },
    { wave: 'square', freq: n('C5'), to: n('G5'), duration: 0.12, volume: 0.22, at: 0.08, duty: 0.25 },
    { wave: 'square', freq: n('E5'), to: n('C6'), duration: 0.18, volume: 0.22, at: 0.2, duty: 0.25 },
  ],
  /** The team mate leaves: "bye-bye", two soft falling tones. */
  buddyEnd: [
    { wave: 'triangle', freq: n('G5'), to: n('E5'), duration: 0.12, volume: 0.4 },
    { wave: 'triangle', freq: n('E5'), to: n('C5'), duration: 0.2, volume: 0.4, at: 0.14 },
  ],
  /** Landed on a calendar: the reminder of a meeting, "ding-dong", and a sigh. */
  meeting: [
    { wave: 'triangle', freq: n('E6'), duration: 0.18, volume: 0.45, envelope: 'hold' },
    { wave: 'triangle', freq: n('C6'), duration: 0.35, volume: 0.45, at: 0.18 },
    { wave: 'noise', freq: 900, to: 400, duration: 0.4, volume: 0.12, at: 0.55 },
  ],
  /** The meeting is over: a short "pling", free to go. */
  meetingEnd: [
    { wave: 'square', freq: n('C6'), duration: 0.05, volume: 0.18, envelope: 'hold', duty: 0.25 },
    { wave: 'square', freq: n('G6'), duration: 0.14, volume: 0.18, duty: 0.25 },
  ],
  /** Every milestone reached: the project is done, a stamp and a short fanfare. */
  projectDone: [
    { wave: 'noise', freq: 600, duration: 0.07, volume: 0.5 },
    ...arpeggio(['C5', 'E5', 'G5', 'C6', 'E6'], 0.08, 'square', 0.22, 'hold'),
    { wave: 'square', freq: n('G6'), duration: 0.6, volume: 0.22, vibrato: { depth: 0.3, rate: 7 } },
  ],
  /** Commit merged (Development): the dry clack of a key, then a bright blip up a fifth, "committed". */
  commit: [
    { wave: 'noise', freq: 5000, duration: 0.018, volume: 0.35 },
    { wave: 'square', freq: n('D6'), duration: 0.035, volume: 0.2, envelope: 'hold', duty: 0.25, at: 0.03 },
    { wave: 'square', freq: n('A6'), duration: 0.12, volume: 0.18, duty: 0.25, at: 0.065 },
  ],
  /** Release tag collected: a champagne cork pops, then a short bright chord. */
  tag: [
    { wave: 'sine', freq: 300, to: 1400, duration: 0.05, volume: 0.6 },
    { wave: 'noise', freq: 3000, duration: 0.04, volume: 0.35 },
    ...['E6', 'G#6', 'B6'].map((note): Tone => ({ wave: 'triangle', freq: n(note), duration: 0.3, volume: 0.3, at: 0.08 })),
  ],
  /** A release tag missed: a hotfix, like a failed build. Two low, scratchy tones going down. */
  hotfix: [
    { wave: 'saw', freq: n('E3'), duration: 0.16, volume: 0.3, envelope: 'hold', vibrato: { depth: 0.4, rate: 30 } },
    { wave: 'saw', freq: n('A#2'), duration: 0.35, volume: 0.3, at: 0.2, vibrato: { depth: 0.4, rate: 30 } },
  ],
  /** The halves of a merge platform met with the player on one: two tones run together into one. */
  merged: [
    { wave: 'square', freq: n('C5'), to: n('G5'), duration: 0.14, volume: 0.16, duty: 0.25 },
    { wave: 'square', freq: n('C6'), to: n('G5'), duration: 0.14, volume: 0.16, duty: 0.25, at: 0 },
    { wave: 'square', freq: n('G5'), duration: 0.05, volume: 0.2, envelope: 'hold', at: 0.15 },
    { wave: 'square', freq: n('D6'), duration: 0.18, volume: 0.2, at: 0.2 },
  ],
  /** Claude Code collected: a few keystrokes, then the "pling" of its question. */
  agent: [
    ...[0, 0.07, 0.12, 0.2, 0.26].map((at): Tone => ({ wave: 'noise', freq: 6000, duration: 0.014, volume: 0.3, at })),
    { wave: 'triangle', freq: n('E6'), duration: 0.08, volume: 0.45, envelope: 'hold', at: 0.36 },
    { wave: 'triangle', freq: n('B6'), duration: 0.3, volume: 0.45, at: 0.44 },
  ],
  /** The player said yes to Claude Code: Enter, and it starts. */
  agentStart: [
    { wave: 'noise', freq: 3500, duration: 0.025, volume: 0.4 },
    { wave: 'square', freq: n('G5'), to: n('D6'), duration: 0.1, volume: 0.18, duty: 0.25, at: 0.04 },
  ],
  /** While Claude Code plays (AGENT_DURATION): quiet typing, a little uneven; stopped when it is done. */
  agentLoop: Array.from({ length: 88 }, (_, i): Tone => ({ wave: 'noise', freq: 4500 + ((i * 1300) % 2400), duration: 0.014, volume: 0.08, at: i * 0.18 + ((i * 37) % 7) * 0.015 })),
  /** Claude Code is done: a friendly "done" chime. */
  agentDone: [
    ...arpeggio(['C6', 'E6', 'G6'], 0.06, 'triangle', 0.45, 'hold'),
    { wave: 'triangle', freq: n('C7'), duration: 0.35, volume: 0.45 },
  ],
  /** Claude Code interrupted by a key: Ctrl+C, two clicks and a falling blip. */
  agentAbort: [
    { wave: 'noise', freq: 4000, duration: 0.02, volume: 0.4 },
    { wave: 'noise', freq: 4000, duration: 0.02, volume: 0.4, at: 0.06 },
    { wave: 'square', freq: 700, to: 300, duration: 0.12, volume: 0.2, at: 0.1, duty: 0.25 },
  ],
  /** Every release tag collected: the release is shipped, a stamp and a fanfare. */
  release: [
    { wave: 'noise', freq: 600, duration: 0.07, volume: 0.5 },
    ...arpeggio(['G4', 'C5', 'E5', 'G5', 'C6'], 0.07, 'square', 0.22, 'hold'),
    { wave: 'square', freq: n('E6'), duration: 0.12, volume: 0.22, envelope: 'hold' },
    { wave: 'square', freq: n('G6'), duration: 0.6, volume: 0.22, vibrato: { depth: 0.3, rate: 7 } },
  ],
  /** Patch cable collected (Operations): the latch of the RJ45 plug clicks in, then the link comes up, two quick blips. */
  cable: [
    { wave: 'noise', freq: 7000, duration: 0.012, volume: 0.45 },
    { wave: 'noise', freq: 3000, duration: 0.02, volume: 0.3, at: 0.025 },
    { wave: 'square', freq: n('E6'), duration: 0.04, volume: 0.16, envelope: 'hold', duty: 0.25, at: 0.07 },
    { wave: 'square', freq: n('B6'), duration: 0.1, volume: 0.16, duty: 0.25, at: 0.12 },
  ],
  /** Fibre uplink patched: the LC plug clicks in, the laser sweeps up, then link up, a bright chord. */
  uplink: [
    { wave: 'noise', freq: 4500, duration: 0.02, volume: 0.45 },
    { wave: 'square', freq: 600, to: 2400, duration: 0.08, volume: 0.12, duty: 0.125, at: 0.03 },
    ...['C6', 'E6', 'G6', 'C7'].map((note, i): Tone => ({ wave: 'triangle', freq: n(note), duration: 0.32 - i * 0.04, volume: 0.28, at: 0.11 + i * 0.035 })),
  ],
  /** A fibre uplink missed: the link goes down, two flat alarm beeps and a falling buzz. */
  uplinkDown: [
    { wave: 'square', freq: n('F5'), duration: 0.09, volume: 0.2, envelope: 'hold', duty: 0.5 },
    { wave: 'square', freq: n('F5'), duration: 0.09, volume: 0.2, envelope: 'hold', duty: 0.5, at: 0.13 },
    { wave: 'saw', freq: n('C4'), to: n('F#3'), duration: 0.35, volume: 0.25, at: 0.27, vibrato: { depth: 0.4, rate: 25 } },
  ],
  /** Every uplink up: the SLA is met, a stamp and a fanfare. */
  sla: [
    { wave: 'noise', freq: 600, duration: 0.07, volume: 0.5 },
    ...arpeggio(['A4', 'D5', 'F#5', 'A5', 'D6'], 0.07, 'square', 0.22, 'hold'),
    { wave: 'square', freq: n('F#6'), duration: 0.12, volume: 0.22, envelope: 'hold' },
    { wave: 'square', freq: n('A6'), duration: 0.6, volume: 0.22, vibrato: { depth: 0.3, rate: 7 } },
  ],
  /** UPS collected: a switch clicks and the battery charges, a hum rising to a held tone. */
  ups: [
    { wave: 'noise', freq: 2000, duration: 0.03, volume: 0.45 },
    { wave: 'saw', freq: 110, to: 440, duration: 0.3, volume: 0.18, envelope: 'hold', at: 0.04, vibrato: { depth: 0.3, rate: 50 } },
    { wave: 'square', freq: n('A5'), duration: 0.16, volume: 0.18, duty: 0.25, at: 0.36 },
  ],
  /**
   * The UPS bridged a hit: a power cut, the mains hum dies away; the relay clunks over to battery as the
   * lights flicker back, and it beeps twice, like a UPS on battery power.
   */
  upsSave: [
    { wave: 'saw', freq: 120, to: 40, duration: 0.14, volume: 0.3 },
    { wave: 'noise', freq: 400, duration: 0.06, volume: 0.55, at: 0.1 },
    { wave: 'square', freq: 1000, duration: 0.11, volume: 0.2, envelope: 'hold', duty: 0.5, at: 0.2 },
    { wave: 'square', freq: 1000, duration: 0.11, volume: 0.2, envelope: 'hold', duty: 0.5, at: 0.45 },
  ],
  /** Jumped off a cable trampoline: the spanned cable twangs, a plucked tone bending up. */
  trampoline: [
    { wave: 'triangle', freq: 160, to: 520, duration: 0.28, volume: 0.5, vibrato: { depth: 0.8, rate: 22 } },
    { wave: 'square', freq: 320, to: 1040, duration: 0.16, volume: 0.12, duty: 0.25, at: 0.02 },
  ],
  /** A disk of a RAID platform failed: it clunks out and spins down. */
  diskFail: [
    { wave: 'noise', freq: 900, duration: 0.05, volume: 0.5 },
    { wave: 'square', freq: 600, to: 70, duration: 0.45, volume: 0.15, duty: 0.25, at: 0.04 },
  ],
  /** A RAID platform rebuilt with the toolbox: the new disk slides in, spins up and syncs. */
  rebuild: [
    { wave: 'noise', freq: 3000, duration: 0.03, volume: 0.4 },
    { wave: 'square', freq: 70, to: 600, duration: 0.25, volume: 0.15, duty: 0.25, at: 0.04 },
    { wave: 'triangle', freq: n('E6'), duration: 0.06, volume: 0.35, envelope: 'hold', at: 0.3 },
    { wave: 'triangle', freq: n('A6'), duration: 0.18, volume: 0.35, at: 0.36 },
  ],
  /** Deal collected (Vertrieb): two claps of the handshake, then the bright "ka-ching" of a till. */
  deal: [
    { wave: 'noise', freq: 2500, duration: 0.03, volume: 0.4 },
    { wave: 'noise', freq: 2500, duration: 0.03, volume: 0.4, at: 0.08 },
    { wave: 'square', freq: n('E6'), duration: 0.05, volume: 0.16, envelope: 'hold', duty: 0.25, at: 0.15 },
    { wave: 'triangle', freq: n('B6'), duration: 0.25, volume: 0.3, at: 0.19 },
  ],
  /** Big deal collected: a fuller "ka-ching", with a chord going up. */
  bigDeal: [
    { wave: 'noise', freq: 2500, duration: 0.03, volume: 0.4 },
    { wave: 'square', freq: n('E6'), duration: 0.05, volume: 0.16, envelope: 'hold', duty: 0.25, at: 0.05 },
    { wave: 'triangle', freq: n('B6'), duration: 0.2, volume: 0.28, at: 0.09 },
    ...['G5', 'C6', 'E6', 'G6'].map((note, i): Tone => ({ wave: 'square', freq: n(note), duration: 0.3 - i * 0.04, volume: 0.13, at: 0.16 + i * 0.05 })),
  ],
  /** A rival snatched a deal: "hehe", two short falling tones. */
  dealSnatched: [
    { wave: 'square', freq: n('A5'), to: n('E5'), duration: 0.08, volume: 0.2, duty: 0.25 },
    { wave: 'square', freq: n('G5'), to: n('D5'), duration: 0.1, volume: 0.2, duty: 0.25, at: 0.13 },
  ],
  /** A big deal missed: a short trombone going down. */
  dealMissed: [
    { wave: 'saw', freq: n('D4'), to: n('C#4'), duration: 0.18, volume: 0.22, envelope: 'hold' },
    { wave: 'saw', freq: n('C4'), to: n('A3'), duration: 0.4, volume: 0.22, at: 0.2, vibrato: { depth: 0.5, rate: 6 } },
  ],
  /** Every big deal closed: the quota is met, a stamp and a fanfare. */
  quota: [
    { wave: 'noise', freq: 600, duration: 0.07, volume: 0.5 },
    ...arpeggio(['F4', 'A4', 'C5', 'F5', 'A5'], 0.07, 'square', 0.22, 'hold'),
    { wave: 'square', freq: n('C6'), duration: 0.12, volume: 0.22, envelope: 'hold' },
    { wave: 'square', freq: n('F6'), duration: 0.6, volume: 0.22, vibrato: { depth: 0.3, rate: 7 } },
  ],
  /** Revenue curve collected: "ka-ching", a quick run up, then a tone rising as long as the ride (CURVE_DURATION). */
  curve: [
    { wave: 'square', freq: n('E6'), duration: 0.05, volume: 0.16, envelope: 'hold', duty: 0.25 },
    { wave: 'triangle', freq: n('B6'), duration: 0.15, volume: 0.28, at: 0.04 },
    ...arpeggio(['C5', 'E5', 'G5', 'C6'], 0.04, 'square', 0.14, 'hold').map((tone, i): Tone => ({ ...tone, at: 0.12 + i * 0.04 })),
    { wave: 'square', freq: 300, to: 1500, duration: 2.3, volume: 0.07, envelope: 'hold', duty: 0.25, at: 0.28, vibrato: { depth: 0.6, rate: 12 } },
  ],
  /** The ride on the revenue curve ends: a bright chord. */
  curveEnd: ['C6', 'E6', 'G6'].map((note): Tone => ({ wave: 'triangle', freq: n(note), duration: 0.35, volume: 0.25 })),
  /** Business card collected: it flicks out of its case, then a "pling". */
  card: [
    { wave: 'noise', freq: 6000, to: 2000, duration: 0.04, volume: 0.35 },
    { wave: 'sine', freq: n('A6'), duration: 0.3, volume: 0.4, at: 0.05 },
  ],
  /** The business card runs out: two falling tones. */
  cardEnd: [
    { wave: 'square', freq: n('A5'), duration: 0.08, volume: 0.18 },
    { wave: 'square', freq: n('D5'), duration: 0.16, volume: 0.18, at: 0.09 },
  ],
  /** A rival is about to appear: a smug whistle, two tones going up. */
  rivalNear: [
    { wave: 'sine', freq: n('G5'), to: n('B5'), duration: 0.16, volume: 0.35, envelope: 'hold', vibrato: { depth: 0.3, rate: 9 } },
    { wave: 'sine', freq: n('D6'), to: n('G6'), duration: 0.3, volume: 0.35, at: 0.2, vibrato: { depth: 0.4, rate: 9 } },
  ],
  /** Landed on a price drop: a trombone "wah-wah" going down. */
  slump: [
    { wave: 'saw', freq: n('G3'), to: n('F#3'), duration: 0.2, volume: 0.18, envelope: 'hold', vibrato: { depth: 0.6, rate: 5 } },
    { wave: 'saw', freq: n('F3'), to: n('D3'), duration: 0.45, volume: 0.18, at: 0.24, vibrato: { depth: 0.8, rate: 6 } },
  ],
  /** The quarter column grows a stage (played higher with every stage). */
  quarter: [{ wave: 'square', freq: n('C6'), duration: 0.1, volume: 0.15, duty: 0.25 }],
  /** The quarter column drops back to Q1: a sweep down. */
  quarterReset: [{ wave: 'square', freq: n('C6'), to: n('C5'), duration: 0.3, volume: 0.14, duty: 0.25 }],
  /** A report delivered (Chefsessel): paper slides over the desk, then a short "pling" of approval. */
  figures: [
    { wave: 'noise', freq: 5000, to: 2500, duration: 0.06, volume: 0.3 },
    { wave: 'square', freq: n('G5'), duration: 0.05, volume: 0.15, envelope: 'hold', duty: 0.25, at: 0.06 },
    { wave: 'triangle', freq: n('D6'), duration: 0.2, volume: 0.3, at: 0.1 },
  ],
  /** The budget folder delivered: the folder thumps on the desk, and a chord goes up. */
  budget: [
    { wave: 'triangle', freq: 140, to: 70, duration: 0.1, volume: 0.6 },
    { wave: 'noise', freq: 900, duration: 0.05, volume: 0.35, at: 0 },
    ...['C5', 'E5', 'G5', 'C6'].map((note, i): Tone => ({ wave: 'square', freq: n(note), duration: 0.28 - i * 0.04, volume: 0.13, at: 0.1 + i * 0.05 })),
  ],
  /** A budget folder missed: the budget is cut, a pair of scissors and a trombone going down. */
  budgetCut: [
    { wave: 'noise', freq: 6000, duration: 0.03, volume: 0.35 },
    { wave: 'noise', freq: 6000, duration: 0.03, volume: 0.35, at: 0.07 },
    { wave: 'saw', freq: n('E4'), to: n('B3'), duration: 0.45, volume: 0.2, at: 0.14, vibrato: { depth: 0.5, rate: 6 } },
  ],
  /** Every budget folder delivered: the figures are right, a stamp and a fanfare. */
  figuresRight: [
    { wave: 'noise', freq: 600, duration: 0.07, volume: 0.5 },
    ...arpeggio(['D4', 'F#4', 'A4', 'D5', 'F#5'], 0.07, 'square', 0.22, 'hold'),
    { wave: 'square', freq: n('A5'), duration: 0.12, volume: 0.22, envelope: 'hold' },
    { wave: 'square', freq: n('D6'), duration: 0.6, volume: 0.22, vibrato: { depth: 0.3, rate: 7 } },
  ],
  /** A golden parachute collected: a coin chime and a glittering run up. */
  goldenChute: [
    { wave: 'triangle', freq: n('E6'), duration: 0.06, volume: 0.3, envelope: 'hold' },
    ...arpeggio(['A5', 'C#6', 'E6', 'A6'], 0.05, 'triangle', 0.25),
  ],
  /** The golden parachute caught a fall: the fabric opens, then the severance rings like a till. */
  severance: [
    { wave: 'noise', freq: 500, to: 200, duration: 0.3, volume: 0.5 },
    { wave: 'square', freq: n('E6'), duration: 0.05, volume: 0.16, envelope: 'hold', duty: 0.25, at: 0.3 },
    { wave: 'triangle', freq: n('B6'), duration: 0.2, volume: 0.28, at: 0.34 },
    { wave: 'triangle', freq: n('E7'), duration: 0.35, volume: 0.22, at: 0.5 },
  ],
  /** A desk drawer slides out: wood gliding. */
  drawerOpen: [{ wave: 'noise', freq: 700, to: 1100, duration: 0.25, volume: 0.25 }],
  /** A desk drawer shuts: a dull "klonk". */
  drawerClose: [
    { wave: 'noise', freq: 1100, to: 600, duration: 0.18, volume: 0.25 },
    { wave: 'triangle', freq: 120, to: 60, duration: 0.15, volume: 0.6, at: 0.16 },
  ],
  /** Thrown by the swivel chair: the spring, the squeak of its joint and a "whoosh". */
  swivel: [
    { wave: 'square', freq: 180, to: 900, duration: 0.3, volume: 0.22, vibrato: { depth: 2, rate: 18 } },
    { wave: 'sine', freq: 1900, to: 2300, duration: 0.12, volume: 0.18, vibrato: { depth: 3, rate: 40 }, at: 0.05 },
    { wave: 'noise', freq: 1500, to: 400, duration: 0.35, volume: 0.3, at: 0.1 },
  ],
  /** The finale begins: a long fanfare. */
  finale: [
    ...arpeggio(['C4', 'E4', 'G4', 'C5'], 0.12, 'square', 0.26, 'hold'),
    { wave: 'square', freq: n('E5'), duration: 0.2, volume: 0.26, envelope: 'hold' },
    { wave: 'square', freq: n('G5'), duration: 0.2, volume: 0.26, envelope: 'hold' },
    { wave: 'square', freq: n('C6'), duration: 0.9, volume: 0.26, vibrato: { depth: 0.3, rate: 7 } },
    { wave: 'triangle', freq: n('C3'), duration: 1.6, volume: 0.5, at: 0.48, envelope: 'hold' },
  ],
  /** The boss floats up into Rentenhimmel: a rising glockenspiel. */
  bossLeaves: ['C6', 'D6', 'E6', 'G6', 'A6', 'C7', 'D7', 'E7'].map((note, i): Tone => ({ wave: 'sine', freq: n(note), duration: 0.35, volume: 0.3, at: i * 0.11 })),
  /** Landed in the boss's chair: the leather creaks. */
  chairLand: [
    { wave: 'triangle', freq: 110, to: 60, duration: 0.12, volume: 0.6 },
    { wave: 'saw', freq: 90, to: 140, duration: 0.3, volume: 0.15, at: 0.08, vibrato: { depth: 3, rate: 22 } },
  ],
  /** The photo for "Mitarbeiter des Monats": the camera clicks, the flash whines. */
  portrait: [
    { wave: 'noise', freq: 4000, duration: 0.03, volume: 0.45 },
    { wave: 'noise', freq: 2000, duration: 0.04, volume: 0.35, at: 0.06 },
    { wave: 'sine', freq: 2500, to: 5000, duration: 0.4, volume: 0.12, at: 0.1 },
  ],
  /** The dialog: a choice moves. */
  dialogMove: [{ wave: 'square', freq: n('A5'), duration: 0.05, volume: 0.15, duty: 0.25 }],
  /** Hammock collected (Rentenhimmel): a quiet lullaby of four tones. */
  hammock: ['G5', 'E5', 'G5', 'C5'].map((note, i): Tone => ({ wave: 'triangle', freq: n(note), duration: 0.24, volume: 0.3, at: i * 0.22 })),
  /** The hammock is done: two bright tones. */
  hammockEnd: [
    { wave: 'triangle', freq: n('C6'), duration: 0.08, volume: 0.3, envelope: 'hold' },
    { wave: 'triangle', freq: n('G6'), duration: 0.2, volume: 0.3, at: 0.09 },
  ],
  /** Golf club collected: the swoosh of the swing, the click of the club on the ball, a rising whistle. */
  golf: [
    { wave: 'noise', freq: 900, to: 4000, duration: 0.14, volume: 0.35 },
    { wave: 'square', freq: 1500, to: 900, duration: 0.03, volume: 0.3, duty: 0.25, at: 0.14 },
    { wave: 'sine', freq: 600, to: 1900, duration: 0.55, volume: 0.3, at: 0.18 },
  ],
  /** Cocktail collected: ice cubes clink, then a relaxed "aaah" going down. */
  cocktail: [
    { wave: 'sine', freq: n('E7'), duration: 0.05, volume: 0.3 },
    { wave: 'sine', freq: n('B6'), duration: 0.07, volume: 0.3, at: 0.07 },
    { wave: 'triangle', freq: 520, to: 330, duration: 0.6, volume: 0.35, at: 0.18, vibrato: { depth: 0.4, rate: 6 } },
  ],
  /** The cocktail runs out: the glass is put down. */
  cocktailEnd: [
    { wave: 'noise', freq: 1200, duration: 0.03, volume: 0.3 },
    { wave: 'sine', freq: n('A6'), duration: 0.12, volume: 0.2, at: 0.03 },
  ],
  /** Angel wings collected: a harp going up. */
  wings: ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].map((note, i): Tone => ({ wave: 'triangle', freq: n(note), duration: 0.3, volume: 0.25, at: i * 0.05 })),
  /** The wings are done: the harp going down. */
  wingsEnd: ['G6', 'E6', 'C6', 'G5', 'E5', 'C5'].map((note, i): Tone => ({ wave: 'triangle', freq: n(note), duration: 0.25, volume: 0.22, at: i * 0.05 })),
  /** Fishing hook collected: the reel rattles as long as the line pulls (HOOK_LOWER + HOOK_PULL). */
  hook: Array.from({ length: 26 }, (_, i): Tone => ({ wave: 'square', freq: i % 2 ? 900 : 700, duration: 0.02, volume: 0.12, duty: 0.25, at: 0.3 + i * 0.05 })),
  /** The hook lets go: "plop". */
  hookEnd: [{ wave: 'sine', freq: 260, to: 1100, duration: 0.1, volume: 0.5 }],
  /** Pension raise collected: a stamp, then a short "ka-ching" with a third going up. */
  raise: [
    { wave: 'noise', freq: 600, duration: 0.07, volume: 0.5 },
    { wave: 'square', freq: n('C6'), duration: 0.06, volume: 0.16, envelope: 'hold', duty: 0.25, at: 0.1 },
    { wave: 'triangle', freq: n('E6'), duration: 0.25, volume: 0.3, at: 0.16 },
  ],
  /** Coffee and cake: porcelain, a bright "kling". */
  cake: [
    { wave: 'sine', freq: n('G6'), duration: 0.05, volume: 0.3, envelope: 'hold' },
    { wave: 'sine', freq: n('D7'), duration: 0.22, volume: 0.3, at: 0.05 },
  ],
  /** Hole in one: the ball rolls, drops into the cup with a "plop", short applause. */
  holeInOne: [
    { wave: 'noise', freq: 300, duration: 0.35, volume: 0.25, envelope: 'hold' },
    { wave: 'sine', freq: 500, to: 160, duration: 0.12, volume: 0.5, at: 0.36 },
    ...Array.from({ length: 10 }, (_, i): Tone => ({ wave: 'noise', freq: 2500 + (i % 3) * 800, duration: 0.03, volume: 0.3, at: 0.55 + i * 0.06 + (i % 2) * 0.02 })),
  ],
  /** On board a cruise ship: its horn, a deep "tuuut". */
  ship: [
    { wave: 'saw', freq: 110, duration: 0.9, volume: 0.25, envelope: 'hold', vibrato: { depth: 0.2, rate: 5 } },
    { wave: 'square', freq: 55, duration: 0.9, volume: 0.15, envelope: 'hold', at: 0 },
  ],
  /** A former boss is about to appear: an old phone rings twice. */
  formerBossNear: [...ringing(10), ...ringing(10, 0.5)],
  /** His question holds the player: a ring, then a mumbled "ähm" of three low tones. */
  question: [
    ...ringing(6),
    ...[180, 160, 170].map((freq, i): Tone => ({ wave: 'triangle', freq, duration: 0.16, volume: 0.5, envelope: 'hold', at: 0.3 + i * 0.18, vibrato: { depth: 1, rate: 8 } })),
  ],
  /** He hangs up: the click of the handset. */
  questionEnd: [
    { wave: 'square', freq: 520, to: 260, duration: 0.05, volume: 0.25 },
    { wave: 'square', freq: 260, duration: 0.04, volume: 0.2, at: 0.05 },
  ],
  /** The customer satisfaction of the hotline is shown. */
  rating: [
    ...arpeggio(['E5', 'G5', 'B5'], 0.08, 'square', 0.22, 'hold'),
    { wave: 'square', freq: n('E6'), duration: 0.4, volume: 0.22, vibrato: { depth: 0.3, rate: 7 } },
  ],
  /** Roadmap item collected (Produktmanagement): the post-it is peeled off, a short rasp, and sticks with a bright "plop". */
  roadmap: [
    { wave: 'noise', freq: 5000, to: 1500, duration: 0.06, volume: 0.3 },
    { wave: 'sine', freq: 500, to: 1400, duration: 0.07, volume: 0.45, at: 0.07 },
    { wave: 'triangle', freq: n('A6'), duration: 0.12, volume: 0.2, at: 0.12 },
  ],
  /** Customer promise kept: the pin is pressed in, a "tock", and a bright chord going up. */
  promise: [
    { wave: 'noise', freq: 900, duration: 0.04, volume: 0.5 },
    ...['D6', 'F#6', 'A6', 'D7'].map((note, i): Tone => ({ wave: 'triangle', freq: n(note), duration: 0.3 - i * 0.04, volume: 0.26, at: 0.06 + i * 0.04 })),
  ],
  /** A customer promise broken: two falling tones and a disappointed "wah-wah". */
  promiseBroken: [
    { wave: 'square', freq: n('E5'), duration: 0.1, volume: 0.18, envelope: 'hold', duty: 0.5 },
    { wave: 'square', freq: n('C5'), duration: 0.12, volume: 0.18, envelope: 'hold', duty: 0.5, at: 0.13 },
    { wave: 'saw', freq: n('A3'), to: n('E3'), duration: 0.45, volume: 0.2, at: 0.3, vibrato: { depth: 0.8, rate: 5 } },
  ],
  /** Every customer promise kept: a stamp and a fanfare. */
  promisesKept: [
    { wave: 'noise', freq: 600, duration: 0.07, volume: 0.5 },
    ...arpeggio(['B4', 'E5', 'G#5', 'B5', 'E6'], 0.07, 'square', 0.22, 'hold'),
    { wave: 'square', freq: n('G#6'), duration: 0.12, volume: 0.22, envelope: 'hold' },
    { wave: 'square', freq: n('B6'), duration: 0.6, volume: 0.22, vibrato: { depth: 0.3, rate: 7 } },
  ],
  /** Customer praise collected: a short applause, then a bright bell chord. */
  praise: [
    ...[0, 0.05, 0.09, 0.14, 0.2, 0.24].map((at): Tone => ({ wave: 'noise', freq: 3500, duration: 0.03, volume: 0.3, at })),
    ...['C6', 'E6', 'G6'].map((note): Tone => ({ wave: 'triangle', freq: n(note), duration: 0.45, volume: 0.22, at: 0.3 })),
  ],
  /** A hit bounced off the praise: a soft "bong", like a rubber wall. */
  praiseBlock: [{ wave: 'sine', freq: 330, to: 180, duration: 0.25, volume: 0.55, vibrato: { depth: 0.5, rate: 16 } }],
  /** Customer praise runs out: two falling tones. */
  praiseEnd: [
    { wave: 'square', freq: n('E6'), duration: 0.08, volume: 0.16 },
    { wave: 'square', freq: n('A5'), duration: 0.16, volume: 0.16, at: 0.09 },
  ],
  /** Post-it pad collected: leafing through the pad. */
  notes: [0, 0.04, 0.08, 0.12, 0.16].map((at, i): Tone => ({ wave: 'noise', freq: 4000 + i * 500, duration: 0.025, volume: 0.3, at })),
  /** A post-it stuck under the feet: torn off the pad and slapped on, "ratsch-klapp". */
  postit: [
    { wave: 'noise', freq: 6000, to: 2000, duration: 0.07, volume: 0.35 },
    { wave: 'noise', freq: 500, duration: 0.04, volume: 0.5, at: 0.08 },
  ],
  /** A post-it comes off: a soft flutter going down. */
  postitOff: [{ wave: 'triangle', freq: 900, to: 300, duration: 0.35, volume: 0.15, vibrato: { depth: 1.5, rate: 20 } }],
  /** The post-it pad runs out: two falling tones. */
  notesEnd: [
    { wave: 'square', freq: n('G5'), duration: 0.08, volume: 0.16 },
    { wave: 'square', freq: n('C5'), duration: 0.16, volume: 0.16, at: 0.09 },
  ],
  /** Standing on "Schnell weiter" cost points: a short, high double tick, like a clock pressing on. */
  hurry: [
    { wave: 'square', freq: 2200, duration: 0.02, volume: 0.15, duty: 0.25 },
    { wave: 'square', freq: 1800, duration: 0.02, volume: 0.15, duty: 0.25, at: 0.06 },
  ],
  /** Scope creep shrank: a short squeak going down, like rubber being squeezed. */
  scopeShrink: [{ wave: 'square', freq: 1400, to: 500, duration: 0.14, volume: 0.14, duty: 0.25, vibrato: { depth: 1, rate: 30 } }],
  /** "Kommt in Q3" dodged: a whoosh up and the "ding" of a calendar reminder. */
  later: [
    { wave: 'noise', freq: 400, to: 3000, duration: 0.2, volume: 0.3 },
    { wave: 'sine', freq: n('A6'), duration: 0.35, volume: 0.35, at: 0.18 },
  ],
  jetpackIgnite: [{ wave: 'noise', freq: 5000, to: 900, duration: 0.3, volume: 0.45 }],
  /** Engine noise for the whole flight; stopped when the jetpack falls off. */
  jetpackLoop: [{ wave: 'noise', freq: 700, duration: 3.2, volume: 0.15, envelope: 'hold' }],
  jetpackSputter: [
    { wave: 'noise', freq: 400, duration: 0.1, volume: 0.4 },
    { wave: 'noise', freq: 350, duration: 0.12, volume: 0.4, at: 0.25 },
  ],
  /** The empty jetpack falls off. */
  jetpackOff: [
    { wave: 'square', freq: 320, to: 120, duration: 0.08, volume: 0.3 },
    { wave: 'triangle', freq: 90, duration: 0.15, volume: 0.5 },
  ],
  /** The imps announce themselves before they come into view. */
  rustle: Array.from({ length: 4 }, (_, i): Tone => ({ wave: 'noise', freq: 5000 - i * 600, duration: 0.07, volume: 0.25, at: i * 0.09 })),
  tick: Array.from({ length: 4 }, (_, i): Tone => ({ wave: 'square', freq: i % 2 ? 1800 : 1500, duration: 0.02, volume: 0.25, at: i * 0.18 })),
  buzz: [{ wave: 'saw', freq: 140, duration: 0.6, volume: 0.25, envelope: 'hold', vibrato: { depth: 1.5, rate: 24 } }],
  /** A bug imp throws an exception. */
  zapp: [{ wave: 'saw', freq: 1600, to: 200, duration: 0.2, volume: 0.25, vibrato: { depth: 2, rate: 30 } }],
  vanish: [{ wave: 'sine', freq: 300, to: 1100, duration: 0.09, volume: 0.5 }],
  /** Landed on spikes. */
  spike: [
    { wave: 'square', freq: 2400, to: 1600, duration: 0.05, volume: 0.25, duty: 0.25 },
    { wave: 'noise', freq: 8000, duration: 0.05, volume: 0.25, at: 0 },
  ],
  /** New zone reached. */
  fanfare: [
    ...arpeggio(['G4', 'C5', 'E5'], 0.1, 'square', 0.28, 'hold'),
    { wave: 'square', freq: n('G5'), duration: 0.3, volume: 0.28, envelope: 'hold' },
    { wave: 'square', freq: n('E5'), duration: 0.1, volume: 0.28, envelope: 'hold' },
    { wave: 'square', freq: n('G5'), duration: 0.6, volume: 0.28, vibrato: { depth: 0.3, rate: 7 } },
    { wave: 'triangle', freq: n('C3'), duration: 1.2, volume: 0.5, at: 0.3, envelope: 'hold' },
  ],
  /** Quiet wind during the descent at the start of a round (as long as the intro). */
  wind: [
    { wave: 'noise', freq: 900, duration: 5, volume: 0.1, envelope: 'hold' },
    { wave: 'noise', freq: 600, duration: 5.5, volume: 0.1, envelope: 'hold', at: 4.5 },
  ],
  /** Landing after the intro: the round starts. */
  go: [
    { wave: 'noise', freq: 700, duration: 0.08, volume: 0.45 },
    ...arpeggio(['C5', 'G5', 'C6'], 0.06, 'square', 0.25, 'hold'),
    { wave: 'square', freq: n('G6'), duration: 0.3, volume: 0.25 },
  ],
} satisfies Record<string, Tone[]>;

export type SoundName = keyof typeof EFFECTS;

/** A phone bell: `count` short alternating tones, from `at` seconds on. */
function ringing(count: number, at = 0): Tone[] {
  return Array.from({ length: count }, (_, i): Tone => ({ wave: 'square', freq: i % 2 ? 1300 : 1050, duration: 0.035, volume: 0.15, envelope: 'hold', duty: 0.25, at: at + i * 0.035 }));
}

function arpeggio(notes: string[], step: number, wave: Tone['wave'], volume: number, envelope: Tone['envelope'] = 'fade'): Tone[] {
  return notes.map((note) => ({ wave, freq: n(note), duration: step, volume, envelope }));
}
