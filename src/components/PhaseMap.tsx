import { Lock, Star } from 'lucide-react';
import { MascotSays } from './ui/Mascot';
import { levelOfPhase } from '../lib/phases';
import { phaseCount, phaseStars, unlockedPhase } from '../store';
import type { ModeDef, Profile, SectionDef } from '../types';

const PARTS = ['🌱 Easy', '🌿 Medium', '🌳 Tricky'];

/** All the phases of one activity: finished ones show their stars, the next one glows. */
export function PhaseMap({ section, mode, profile, onPick }: {
  section: SectionDef; mode: ModeDef; profile: Profile; onPick: (phase: number) => void;
}) {
  const total = phaseCount(mode);
  const stars = phaseStars(profile, section.id, mode.id);
  const unlocked = unlockedPhase(profile, section.id, mode);
  const firstNew = Array.from({ length: total }, (_, i) => i + 1).find(p => p <= unlocked && !stars[p - 1]);
  const all = Array.from({ length: total }, (_, i) => i + 1);

  return (
    <div className="mx-auto w-full max-w-3xl pb-12">
      <div className="mb-6">
        <MascotSays>{mode.openPhases ? 'Pick any one you like!' : 'Pick a phase! Finish it to open the next one.'}</MascotSays>
      </div>
      {PARTS.map((part, i) => {
        const phases = mode.openPhases ? (i === 0 ? all : []) : all.filter(p => levelOfPhase(p, total) === i + 1);
        if (!phases.length) return null;
        return (
          <section key={part} className="mb-7">
            {!mode.openPhases && <h2 className="mb-3 text-xl font-black">{part}</h2>}
            <div className={`grid gap-3 ${mode.phaseLabel ? 'grid-cols-3 sm:grid-cols-5' : 'grid-cols-4 min-[420px]:grid-cols-5'}`}>
              {phases.map(p => {
                const open = p <= unlocked;
                const got = stars[p - 1] ?? 0;
                const label = mode.phaseLabel?.(p);
                return (
                  <button
                    key={p}
                    type="button"
                    data-phase={p}
                    disabled={!open}
                    aria-label={`Phase ${p}${label ? `, ${label}` : ''}${!open ? ', locked' : got ? `, ${got} of 3 stars` : ''}`}
                    onClick={() => onPick(p)}
                    className={`chunky flex min-h-24 flex-col items-center justify-center gap-1 rounded-3xl p-1.5
                      ${!open ? 'bg-ink/5 text-ink-soft' : p === firstNew ? 'bg-accent text-white' : got ? 'bg-accent-soft' : 'bg-paper'}`}
                  >
                    {mode.phaseArt && open
                      ? <span className="block w-14 sm:w-20" aria-hidden>{mode.phaseArt(p)}</span>
                      : <span className="text-3xl font-black leading-none">{p}</span>}
                    {label && <span className="line-clamp-2 text-center text-xs font-bold leading-tight sm:text-sm">{label}</span>}
                    {open ? (
                      <span className="flex" aria-hidden>
                        {[1, 2, 3].map(n => <Star key={n} size={16} strokeWidth={2.5}
                          className={n <= got ? 'fill-sun text-ink' : p === firstNew ? 'text-white/60' : 'text-ink/25'} />)}
                      </span>
                    ) : <Lock size={16} strokeWidth={3} aria-hidden />}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
