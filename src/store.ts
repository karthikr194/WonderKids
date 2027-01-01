import { useCallback, useEffect, useState } from 'react';
import { SECTION_IDS, type Level, type ModeDef, type Profile, type SectionDef, type SectionId, type SectionStats } from './types';
import { DEFAULT_PHASES } from './lib/phases';

const KEY = 'wonderkids:v2';
const ARCHIVE_KEY = 'wonderkids:players:v1';

export const STICKERS = [
  '🦖', '🦄', '🚀', '🌟', '🍭', '🍕', '🎮', '🌈', '🎸', '⚽', '🦋', '🍦',
  '🍩', '🏀', '🚗', '🎈', '🐙', '🦊', '🐼', '🎨', '🛸', '🧸', '🍓', '👑',
  '🐬', '🦕', '🚂', '🌻', '🍉', '🎁', '🐝', '🦁', '🚁', '🏰', '🍪', '🐢',
  '🦜', '⛵', '🎡', '🌵', '🍒', '🐳', '🦒', '🚜', '🎺', '🌙', '🧁', '🏆',
];
export const XP_PER_STICKER = 10;
export const XP_PER_LEVEL = 25;
export const DAILY_GOAL = 10;

const todayKey = () => new Date().toISOString().slice(0, 10);
export const starsToday = (p: Profile) => (p.today?.date === todayKey() ? p.today.stars : 0);

const emptyStats = (): SectionStats => ({ xp: 0, streak: 0, correct: 0, attempts: 0 });

export const newProfile = (name: string, age: number, avatar: string): Profile => upgradeProfile({
  id: globalThis.crypto?.randomUUID?.() ?? String(Date.now()),
  name, age, avatar, stickers: [],
  stats: Object.fromEntries(SECTION_IDS.map(id => [id, emptyStats()])) as Profile['stats'],
});

/** Fill in anything a profile saved by an older version is missing. */
export function upgradeProfile(p: Profile): Profile {
  const next: Profile = { ...p, id: p.id ?? 'original', stats: { ...p.stats } };
  // Progress from before phases existed: keep the difficulty the child had reached.
  const start = { ...p.startPhase };
  for (const id of SECTION_IDS) {
    next.stats[id] ??= emptyStats();
    start[id] ??= [1, 6, 11][levelFor(next, id) - 1];
  }
  next.startPhase = start;
  return next;
}

function load(): Profile | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Profile;
    if (!p?.name || !p.stats) return null;
    return upgradeProfile(p);
  } catch {
    return null;
  }
}

function save(p: Profile | null) {
  try {
    if (p) localStorage.setItem(KEY, JSON.stringify(p));
    else localStorage.removeItem(KEY);
  } catch { /* private mode etc. – progress just won't persist */ }
}

export const totalXp = (p: Profile) => SECTION_IDS.reduce((n, id) => n + p.stats[id].xp, 0);

/** Difficulty reached by stars alone. Sets where phases start and the level of free-play activities. */
export function levelFor(p: Profile, id: SectionId): Level {
  const base = p.age >= 9 ? 3 : p.age >= 6 ? 2 : 1;
  const grown = Math.floor(p.stats[id].xp / XP_PER_LEVEL);
  return Math.min(3, base + grown) as Level;
}

// ---------- phases ----------

export const phaseCount = (mode: Pick<ModeDef, 'phases'>) => mode.phases ?? DEFAULT_PHASES;
export const phaseStars = (p: Profile, section: SectionId, mode: string): number[] => p.phases?.[`${section}/${mode}`] ?? [];

/** Highest phase the child may open: one past the last finished one. */
export function unlockedPhase(p: Profile, section: SectionId, mode: Pick<ModeDef, 'id' | 'phases' | 'openPhases'>): number {
  const total = phaseCount(mode);
  if (mode.openPhases) return total;
  const start = p.startPhase?.[section] ?? 1;
  // Start phases are written for 15-phase activities; scale them to this one.
  const scaled = Math.floor(((start - 1) / DEFAULT_PHASES) * total) + 1;
  return Math.min(total, Math.max(scaled, phaseStars(p, section, mode.id).length + 1));
}

/** Pure reducer: keep the best stars for a finished phase. */
export function applyPhase(p: Profile, section: SectionId, mode: string, phase: number, stars: number): Profile {
  const old = phaseStars(p, section, mode);
  if ((old[phase - 1] ?? 0) >= stars) return p;
  const next = Array.from({ length: Math.max(old.length, phase) }, (_, i) => old[i] ?? 0);
  next[phase - 1] = Math.min(3, stars);
  return { ...p, phases: { ...p.phases, [`${section}/${mode}`]: next } };
}

/** Finished phases and all phases of an activity list. */
export function phaseTotals(p: Profile, section: Pick<SectionDef, 'id' | 'modes'>) {
  let done = 0, total = 0;
  for (const m of section.modes) {
    total += phaseCount(m);
    done += phaseStars(p, section.id, m.id).filter(Boolean).length;
  }
  return { done, total };
}

/** Pure reducer: record one answer. Awards a sticker every XP_PER_STICKER stars. */
export function applyResult(p: Profile, id: SectionId, correct: boolean): Profile {
  const s = p.stats[id];
  const next: SectionStats = {
    xp: s.xp + (correct ? 1 : 0),
    streak: correct ? s.streak + 1 : 0,
    correct: s.correct + (correct ? 1 : 0),
    attempts: s.attempts + 1,
  };
  const stickers = [...p.stickers];
  const before = totalXp(p);
  if (correct && Math.floor((before + 1) / XP_PER_STICKER) > Math.floor(before / XP_PER_STICKER)) {
    const fresh = STICKERS.find(st => !stickers.includes(st));
    if (fresh) stickers.push(fresh);
  }
  const today = { date: todayKey(), stars: starsToday(p) + (correct ? 1 : 0) };
  return { ...p, stickers, today, stats: { ...p.stats, [id]: next } };
}

function savedPlayers(): Profile[] {
  try {
    const value = JSON.parse(localStorage.getItem(ARCHIVE_KEY) ?? '[]');
    return Array.isArray(value) ? value.map(upgradeProfile) : [];
  } catch { return []; }
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(load);
  const [players, setPlayers] = useState(savedPlayers);
  useEffect(() => save(profile), [profile]);

  const record = useCallback(
    (id: SectionId, correct: boolean) => setProfile(p => (p ? applyResult(p, id, correct) : p)),
    [],
  );
  const finishPhase = useCallback(
    (id: SectionId, mode: string, phase: number, stars: number) => setProfile(p => (p ? applyPhase(p, id, mode, phase, stars) : p)),
    [],
  );
  const signOut = useCallback(() => {
    if (!profile?.id) return;
    const next = [...players.filter(player => player.id !== profile.id), profile];
    try { localStorage.setItem(ARCHIVE_KEY, JSON.stringify(next)); } catch {
      // Keep the active profile if archiving it would lose the saved copy.
      return;
    }
    setPlayers(next);
    setProfile(null);
  }, [profile, players]);
  const setAge = useCallback((age: number) => setProfile(p => (p ? { ...p, age } : p)), []);
  return { profile, setProfile, record, finishPhase, signOut, players, setAge };
}
