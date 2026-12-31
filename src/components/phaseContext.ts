import { createContext, useContext, useEffect, useRef } from 'react';

export interface PhaseRun {
  phase: number;
  total: number;
  /** Save the stars for this phase and unlock the next one. */
  finish: (stars: number) => void;
  /** Go straight to the next phase; missing on the last one. */
  next?: () => void;
}

export const PhaseContext = createContext<PhaseRun | null>(null);
export const usePhase = () => useContext(PhaseContext);

/** Report this phase as finished as soon as `stars` becomes a number above zero. */
export function useFinishPhase(stars: number | null) {
  const run = usePhase();
  const latest = useRef(run);
  useEffect(() => { latest.current = run; });
  useEffect(() => { if (stars) latest.current?.finish(stars); }, [stars]);
  return run;
}
