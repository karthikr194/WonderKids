import { useCallback, useState } from 'react';

const SHOW_ALL_KEY = 'wonderkids:show-all';
const read = () => { try { return localStorage.getItem(SHOW_ALL_KEY) === 'on'; } catch { return false; } };

/** Grown-up switch: show every subject and activity, not only those near the child's age. */
export function useShowAll(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(read);
  const set = useCallback((value: boolean) => {
    setOn(value);
    try { localStorage.setItem(SHOW_ALL_KEY, value ? 'on' : 'off'); } catch { /* fine */ }
  }, []);
  return [on, set];
}
