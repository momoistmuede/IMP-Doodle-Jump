import { agentPlays, type GameEvent, type GameState, type MonsterKind } from '../game/engine';
import { promisesKept } from '../game/produktmanagement';
import { projectDone, releaseShipped, slaMet } from '../game/scoreboard';
import { figuresRight } from '../game/chefsessel';
import { quotaMet } from '../game/vertrieb';
import { ZONES } from '../game/zones';
import type { SoundName } from './effects';
import { sound } from './sound';

/** Seconds after losing the second-to-last heart at which the warning beeps (three times, then it stops). */
const WARNINGS = [0.45, 0.7, 0.95];

/** Each behaviour announces itself: phone ring, rustling paper, ticking clock, buzzing bug. */
const NEAR_SOUNDS: Record<MonsterKind, SoundName> = { wobbler: 'ring', flyer: 'rustle', chaser: 'tick', shooter: 'buzz' };

/** Stop the wind of the intro descent, the jetpack engine and Claude Code's typing. */
let stopWind = () => {};
let stopJetpack = () => {};
let stopTyping = () => {};

/** Turns the events of one `update` into sounds (the engine itself stays silent and testable). */
export function playEventSounds(events: readonly GameEvent[], state: GameState) {
  for (const event of events) {
    switch (event.type) {
      case 'jump':
        // The most frequent sound: slightly varied pitch, so it does not get on the nerves.
        sound.play('jump', { detune: (Math.random() - 0.5) * 200 });
        break;
      case 'spring':
      case 'shoot':
      case 'break':
      case 'vanish':
      case 'parachuteOpen':
      case 'parachuteLand':
      case 'heart':
      case 'heartBonus':
      case 'points':
      case 'star':
      case 'ticket':
      case 'prio':
      case 'escalation':
      case 'toolbox':
      case 'laptop':
      case 'tunnel':
      case 'remoteEnd':
      case 'toolboxEnd':
      case 'repair':
      case 'callback':
      case 'recall':
      case 'recallLand':
      case 'milestone':
      case 'buddy':
      case 'buddyEnd':
      case 'meeting':
      case 'meetingEnd':
      case 'commit':
      case 'tag':
      case 'hotfix':
      case 'roadmap':
      case 'promise':
      case 'promiseBroken':
      case 'praise':
      case 'praiseBlock':
      case 'praiseEnd':
      case 'notes':
      case 'postit':
      case 'postitOff':
      case 'notesEnd':
      case 'hurry':
      case 'scopeShrink':
      case 'later':
      case 'merged':
      case 'cable':
      case 'uplink':
      case 'uplinkDown':
      case 'ups':
      case 'upsSave':
      case 'trampoline':
      case 'diskFail':
      case 'rebuild':
      case 'deal':
      case 'bigDeal':
      case 'curve':
      case 'curveEnd':
      case 'card':
      case 'cardEnd':
      case 'rivalNear':
      case 'slump':
      case 'quarterReset':
      case 'figures':
      case 'budget':
      case 'budgetCut':
      case 'goldenChute':
      case 'severance':
      case 'drawerOpen':
      case 'drawerClose':
      case 'bossLeaves':
      case 'chairLand':
      case 'portrait':
      case 'dialogMove':
      case 'hammock':
      case 'hammockEnd':
      case 'golf':
      case 'cocktail':
      case 'cocktailEnd':
      case 'wings':
      case 'wingsEnd':
      case 'hook':
      case 'hookEnd':
      case 'raise':
      case 'cake':
      case 'holeInOne':
      case 'ship':
      case 'formerBossNear':
      case 'question':
      case 'questionEnd':
        sound.play(event.type);
        break;
      case 'swivel':
        sound.play('swivel', event.buddy ? { detune: 300, volume: 0.6 } : {}); // the team mate's: higher and softer
        break;
      case 'figuresReport':
        sound.play(figuresRight(event.report) ? 'figuresRight' : 'report');
        break;
      case 'finale':
        // The game pauses for the finale: its own fanfare instead of the zone's music.
        sound.stopMusic(0.6);
        stopJetpack();
        stopTyping();
        sound.play('finale', { delay: 0.3 });
        break;
      case 'review':
        // Each report of the review sounds as in its pause; leafing on rustles.
        if (!event.first) {
          sound.play('rustle');
        }
        if (event.sound) {
          playEventSounds([event.sound], state);
        }
        break;
      case 'retireQuestion':
      case 'ascend':
        sound.play('click');
        break;
      case 'retire':
        sound.play('gameOver', { delay: 0.2 });
        break;
      case 'quarter':
        sound.play('quarter', { detune: event.stage * 400 }); // higher with every stage
        break;
      case 'dealLost':
        sound.play(event.snatched ? 'dealSnatched' : 'dealMissed');
        break;
      case 'dealReport':
        sound.play(quotaMet(event.report) ? 'quota' : 'report');
        break;
      case 'agent':
        sound.play('agent'); // it asks
        break;
      case 'agentStart':
        sound.play('agentStart');
        stopTyping();
        stopTyping = sound.play('agentLoop', { delay: 0.25 });
        break;
      case 'agentEnd':
        stopTyping();
        sound.play(event.interrupted ? 'agentAbort' : 'agentDone');
        break;
      case 'agentReturn':
        sound.play('spring', { detune: 200, volume: 0.7 }); // back up from below, like the team mate
        break;
      case 'commitReport':
        sound.play(releaseShipped(event.report) ? 'release' : 'report');
        break;
      case 'cableReport':
        sound.play(slaMet(event.report) ? 'sla' : 'report');
        break;
      case 'satisfaction':
        sound.play('rating');
        break;
      case 'ticketReport':
        sound.play('report');
        break;
      case 'buddyShoot':
        sound.play('shoot', { detune: 300, volume: 0.6 }); // the team mate's shots: a little higher and softer
        break;
      case 'buddyReturn':
        sound.play('spring', { detune: 200, volume: 0.7 }); // back up from below, with a "boing"
        break;
      case 'buddyMeeting':
        sound.play('meeting', { detune: 300, volume: 0.6 }); // the team mate's meeting: a little higher and softer
        break;
      case 'milestoneReport':
        sound.play(projectDone(event.report) ? 'projectDone' : 'report');
        break;
      case 'roadmapReport':
        sound.play(promisesKept(event.report) ? 'promisesKept' : 'report');
        break;
      case 'introStart':
        // No zone music during the descent, only quiet wind.
        sound.stopMusic(1);
        stopWind();
        stopWind = sound.play('wind');
        break;
      case 'introLand':
        stopWind();
        sound.play('go');
        sound.playMusic(ZONES[0].track, 0);
        break;
      case 'jetpackStart':
        sound.play('jetpackIgnite');
        stopJetpack();
        stopJetpack = sound.play('jetpackLoop');
        break;
      case 'jetpackSputter':
        sound.play('jetpackSputter');
        break;
      case 'jetpackEnd':
        stopJetpack();
        sound.play('jetpackOff');
        break;
      case 'zoneChange':
        // The game pauses: quiet for the rating and the keys of the terminal.
        sound.stopMusic(0.6);
        stopJetpack();
        stopTyping();
        break;
      case 'terminalKey':
        sound.play(event.enter ? 'keyEnter' : 'key', { detune: (Math.random() - 0.5) * 300 });
        break;
      case 'zoneEnter':
        sound.play('fanfare');
        sound.playMusic(ZONES[event.zone].track);
        stopJetpack(); // after a jump of the cheat mode the flight's sound was not stopped
        if (state.jetpack > 0) {
          stopJetpack = sound.play('jetpackLoop'); // the flight goes on after the pause
        }
        stopTyping();
        if (agentPlays(state)) {
          stopTyping = sound.play('agentLoop'); // Claude Code goes on after the pause
        }
        break;
      case 'monsterNear':
        sound.play(NEAR_SOUNDS[event.kind]);
        break;
      case 'monsterHit':
        sound.play('monsterHit');
        break;
      case 'enemyShot':
        sound.play('zapp');
        break;
      case 'kill':
        sound.play(event.by === 'shot' ? 'killShot' : 'killStomp');
        break;
      case 'hurt':
        if (event.cause === 'spikes') {
          sound.play('spike');
        }
        sound.play(event.cause === 'fall' ? 'fall' : 'hurt');
        if (state.lives === 1) {
          WARNINGS.forEach((delay) => sound.play('warn', { delay }));
        }
        break;
      case 'cheat':
        sound.play(event.on ? 'insertCoin' : 'click');
        break;
      case 'death':
        stopTyping();
        sound.stopMusic(0);
        sound.play('gameOver', { delay: 0.2 });
        break;
    }
  }
}
