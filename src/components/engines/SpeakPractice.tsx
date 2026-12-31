import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Mic, MicOff, Check, RotateCcw, SkipForward, ShieldCheck, Settings } from 'lucide-react';
import {
  canListen, listenOnce, readListenConsent, requestMicPermission, stopListening, writeListenConsent, type ListenConsent,
} from '../../lib/listen';
import { isNativeApp, openAppSettings } from '../../lib/native';
import { matchSpoken, normalize, type SpeakTarget } from '../../lib/match';
import { speak, stopSpeaking } from '../../lib/speech';
import { sfx } from '../../lib/sfx';
import { burst } from '../../lib/confetti';
import { Button } from '../ui/Button';
import { MascotSays } from '../ui/Mascot';
import { FeedbackSheet, RoundProgress, RoundSummary } from '../ui/RoundSummary';
import type { Level } from '../../types';

export interface SpeakItem {
  key: string;
  target: SpeakTarget;
  /** What Ollie says, e.g. "Say the word you see!" */
  prompt: string;
  visual?: ReactNode;
  /** Show the written target (hide it for picture-only items for pre-readers). */
  showText?: boolean;
  /** Plays the model pronunciation. */
  model: () => void | Promise<void>;
}

interface Props {
  makeItem: (level: Level, phase: number) => SpeakItem;
  phase: number;
  level: Level;
  rounds?: number;
  onResult: (correct: boolean) => void;
  onExit: () => void;
}

type Phase =
  | { k: 'ready' }
  | { k: 'listening' }
  | { k: 'right'; heard?: string; byGrownUp?: boolean }
  | { k: 'wrong'; heard: string; missing: string[] }
  | { k: 'quiet' };

type Mode = 'mic' | 'grown-up';

const MIC_PROBLEMS = {
  denied: isNativeApp()
    ? 'The microphone is not allowed. A grown-up can allow it in the phone’s settings for WonderKids (Permissions → Microphone) – or check by ear below.'
    : 'The microphone is blocked. A grown-up can allow it in the browser’s site settings (the icon left of the address) and in the computer’s privacy settings for the microphone – or check by ear below.',
  'no-mic': 'No working microphone was found. Check that one is plugged in, switched on and not used by another app (a video call, for example) – or check by ear below.',
  offline: 'Listening needs the internet in this browser. A grown-up can check by ear instead.',
  unsupported: 'This browser can’t listen. A grown-up can check by ear instead.',
  error: 'Listening didn’t work this time. A grown-up can check by ear instead.',
} as const;

export function SpeakPractice({ makeItem, level, phase: gamePhase, rounds = 6, onResult, onExit }: Props) {
  const seen = useRef(new Set<string>());
  const fresh = useCallback((): SpeakItem => {
    let it = makeItem(level, gamePhase);
    for (let i = 0; i < 30 && seen.current.has(it.key); i++) it = makeItem(level, gamePhase);
    seen.current.add(it.key);
    return it;
  }, [makeItem, level, gamePhase]);

  const [item, setItem] = useState<SpeakItem>(fresh);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<(boolean | null)[]>(() => Array(rounds).fill(null));
  const [phase, setPhase] = useState<Phase>({ k: 'ready' });
  const [tries, setTries] = useState(0);
  const [finished, setFinished] = useState(false);
  const [consent, setConsent] = useState<ListenConsent>(readListenConsent);
  const [micProblem, setMicProblem] = useState<keyof typeof MIC_PROBLEMS | null>(canListen() ? null : 'unsupported');
  const mode: Mode = consent === 'allowed' && !micProblem ? 'mic' : 'grown-up';
  const needsConsent = consent === undefined && canListen();

  useEffect(() => () => { stopListening(); stopSpeaking(); }, []);
  useEffect(() => { if (!finished) void item.model(); }, [item, finished]);

  const mark = (ok: boolean) => setResults(r => r.map((v, i) => (i === index ? ok : v)));
  const solved = phase.k === 'right';

  const succeed = (heard?: string, byGrownUp = false) => {
    setPhase({ k: 'right', heard, byGrownUp });
    sfx.correct();
    burst();
    if (tries === 0) { onResult(true); mark(true); }
    void speak(byGrownUp ? 'Well said!' : 'I heard you! Well said!');
  };

  const fail = (heard: string, missing: string[]) => {
    setPhase({ k: 'wrong', heard, missing });
    sfx.wrong();
    if (tries === 0) { onResult(false); mark(false); }
    setTries(t => t + 1);
    void speak('Listen, and try again.').then(() => item.model());
  };

  const listen = async () => {
    stopSpeaking();
    setPhase({ k: 'listening' });
    const outcome = await listenOnce('en-US');
    if (outcome.ok) {
      const r = matchSpoken(item.target, outcome.alternatives);
      if (r.ok) succeed(r.heard);
      else fail(r.heard, r.missing);
      return;
    }
    if (outcome.reason === 'no-speech' || outcome.reason === 'stopped') { setPhase({ k: 'quiet' }); return; }
    setMicProblem(outcome.reason === 'denied' || outcome.reason === 'no-mic' || outcome.reason === 'offline' || outcome.reason === 'unsupported' ? outcome.reason : 'error');
    setPhase({ k: 'ready' });
  };

  const grownUp = (ok: boolean) => {
    if (ok) succeed(undefined, true);
    else fail('', []);
  };

  const next = () => {
    stopListening();
    if (index + 1 >= rounds) { setFinished(true); sfx.win(); return; }
    setIndex(i => i + 1);
    setTries(0);
    setPhase({ k: 'ready' });
    setItem(fresh());
  };

  const restart = () => {
    seen.current.clear();
    setResults(Array(rounds).fill(null));
    setIndex(0);
    setTries(0);
    setPhase({ k: 'ready' });
    setFinished(false);
    setItem(fresh());
  };

  if (finished) {
    return <RoundSummary correct={results.filter(r => r === true).length} total={rounds} onAgain={restart} onExit={onExit} />;
  }

  const listening = phase.k === 'listening';
  const goalWords = normalize(item.target.text).split(' ');

  return (
    <div className={`mx-auto w-full max-w-2xl ${solved ? 'pb-44 sm:pb-32' : 'pb-10'}`}>
      <RoundProgress total={rounds} index={index} results={results} />
      <div className="mb-5"><MascotSays onSpeak={() => void item.model()}>{item.prompt}</MascotSays></div>

      <div className="chunky mb-5 flex min-h-40 flex-col items-center justify-center gap-2 rounded-[2rem] bg-accent-soft p-5 text-center">
        {item.visual}
        {item.showText !== false && (
          <p className={`font-black text-ink ${item.target.text.length > 12 ? 'text-3xl sm:text-4xl' : 'text-5xl sm:text-6xl'}`}>
            {item.target.kind === 'sentence' && phase.k === 'wrong'
              ? goalWords.map((w, i) => (
                <span key={i} className={phase.missing.includes(w) ? 'rounded-lg bg-oops px-1 text-white' : ''}>{w}{' '}</span>
              ))
              : item.target.text}
          </p>
        )}
      </div>

      {needsConsent ? (
        <ConsentCard onChoose={async v => {
          writeListenConsent(v);
          setConsent(v);
          // In the Android app, ask for the microphone right away, while the grown-up is here.
          if (v === 'allowed') {
            const perm = await requestMicPermission();
            if (perm !== 'granted') setMicProblem('denied');
          }
        }} />
      ) : mode === 'mic' ? (
        <div className="flex flex-col items-center gap-3">
          <motion.button
            type="button"
            data-mic
            onClick={() => (listening ? stopListening() : void listen())}
            disabled={solved}
            animate={listening ? { scale: [1, 1.08, 1] } : { scale: 1 }}
            transition={listening ? { repeat: Infinity, duration: 1 } : {}}
            aria-label={listening ? 'Stop listening' : 'Tap and speak'}
            className={`chunky relative flex h-28 w-28 items-center justify-center rounded-full text-white disabled:opacity-40
              ${listening ? 'bg-oops' : 'bg-accent'}`}
          >
            {listening && <span className="absolute inset-0 animate-ping rounded-full bg-oops/40" />}
            <Mic size={52} strokeWidth={2.5} />
          </motion.button>
          <p className="text-lg font-black" role="status">
            {listening ? 'Listening… say it now!' : solved ? '' : 'Tap the mic, then say it'}
          </p>
        </div>
      ) : (
        <GrownUpCheck problem={micProblem} disabled={solved} onMark={grownUp}
          onRetryMic={consent === 'allowed' && micProblem && micProblem !== 'unsupported' ? async () => {
            if (micProblem === 'denied' && (await requestMicPermission()) !== 'granted') return;
            setMicProblem(null);
          } : undefined}
          onOpenSettings={micProblem === 'denied' && isNativeApp() ? () => void openAppSettings() : undefined}
          onEnableMic={consent === 'declined' && canListen() ? () => { writeListenConsent('allowed'); setConsent('allowed'); } : undefined} />
      )}

      <AnimatePresence>
        {phase.k === 'quiet' && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="chunky-sm mt-5 rounded-2xl bg-paper p-3 text-center text-lg font-bold">
            🤫 I didn’t hear anything. Tap the mic and speak nice and loud!
          </motion.p>
        )}
        {phase.k === 'wrong' && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="chunky-sm mt-5 rounded-2xl bg-oops-soft p-4 text-center">
            {phase.heard
              ? <p className="text-lg font-bold">I heard “<b>{phase.heard}</b>”. Listen again and have another go!</p>
              : <p className="text-lg font-bold">Let’s listen again and have another go!</p>}
            {tries >= 2 && mode === 'mic' && (
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <span className="w-full text-sm font-bold text-ink-soft">Grown-up: did it sound right? Listening to young voices is tricky.</span>
                <Button size="sm" variant="good" onClick={() => grownUp(true)}><Check className="mr-1 inline" size={18} />Sounded right</Button>
                <Button size="sm" variant="paper" onClick={next}><SkipForward className="mr-1 inline" size={18} />Skip</Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <FeedbackSheet
        show={solved}
        tone="good"
        title={phase.k === 'right' && phase.byGrownUp ? 'Well said!' : 'I heard you – well said!'}
        action={<Button size="lg" variant="good" className="sm:w-56" onClick={next}>{index + 1 >= rounds ? 'Finish 🎉' : 'Next ➜'}</Button>}
      >
        {phase.k === 'right' && phase.heard ? `I heard “${phase.heard}”.` : undefined}
      </FeedbackSheet>
    </div>
  );
}

function ConsentCard({ onChoose }: { onChoose: (v: 'allowed' | 'declined') => void | Promise<void> }) {
  return (
    <div className="chunky rounded-[2rem] bg-paper p-5 sm:p-6">
      <h3 className="mb-2 flex items-center gap-2 text-xl font-black"><ShieldCheck className="text-accent-deep" /> For a grown-up</h3>
      <p className="mb-2 font-semibold leading-snug">
        Ollie can listen to your child and check their words. This uses the browser’s speech recognition:
        in Chrome and Edge the audio is sent to Google or Microsoft to turn it into text (Safari may use Apple;
        in the Android app, the phone’s own speech service is used).
        WonderKids does not record or keep any audio.
      </p>
      <p className="mb-4 font-semibold leading-snug text-ink-soft">Your browser or phone will also ask for microphone permission. You can change this choice any time.</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="good" className="flex-1" onClick={() => onChoose('allowed')}><Mic className="mr-2 inline" size={20} />Allow listening</Button>
        <Button variant="paper" className="flex-1" onClick={() => onChoose('declined')}><MicOff className="mr-2 inline" size={20} />I’ll check by ear</Button>
      </div>
    </div>
  );
}

function GrownUpCheck({ problem, disabled, onMark, onRetryMic, onEnableMic, onOpenSettings }: {
  problem: keyof typeof MIC_PROBLEMS | null; disabled: boolean; onMark: (ok: boolean) => void;
  onRetryMic?: () => void; onEnableMic?: () => void; onOpenSettings?: () => void;
}) {
  return (
    <div className="chunky rounded-[2rem] bg-paper p-5 text-center">
      {problem && <p className="mb-3 font-semibold text-ink-soft">{MIC_PROBLEMS[problem]}</p>}
      <p className="mb-3 text-lg font-black">Grown-up: say it together, then mark it.</p>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="good" disabled={disabled} onClick={() => onMark(true)}><Check className="mr-1 inline" size={20} />Said it right</Button>
        <Button variant="paper" disabled={disabled} onClick={() => onMark(false)}><RotateCcw className="mr-1 inline" size={20} />Try again</Button>
      </div>
      {onOpenSettings && (
        <button type="button" onClick={onOpenSettings} className="mt-3 mr-4 text-sm font-bold text-accent-deep underline">
          <Settings className="mr-1 inline" size={14} />Open phone settings
        </button>
      )}
      {(onRetryMic || onEnableMic) && (
        <button type="button" onClick={onRetryMic ?? onEnableMic} className="mt-3 text-sm font-bold text-accent-deep underline">
          <Mic className="mr-1 inline" size={14} />{onRetryMic ? 'Try the microphone again' : 'Let Ollie listen instead'}
        </button>
      )}
    </div>
  );
}
