import { useRef, useState } from 'react';

/** Runs one save at a time, so a double tap can't log a food twice, and remembers a failure. */
export function useSave() {
  const busy = useRef(false);
  const [failed, setFailed] = useState(false);

  async function save(action: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setFailed(false);
    try {
      await action();
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
    }
  }
  return { save, failed };
}
