import { useCallback, useEffect, useRef, useState } from 'react';

/** Asks something online. Only the latest question's answer counts, and none once the screen is left. */
export function useRequest() {
  const latest = useRef(0);
  const [state, setState] = useState<'idle' | 'waiting' | 'failed'>('idle');
  useEffect(
    () => () => {
      latest.current += 1;
    },
    [],
  );

  const run = useCallback(async <T,>(ask: () => Promise<T>, onAnswer: (answer: T) => void) => {
    latest.current += 1;
    const mine = latest.current;
    setState('waiting');
    try {
      const answer = await ask();
      if (mine !== latest.current) return;
      setState('idle');
      onAnswer(answer);
    } catch {
      if (mine === latest.current) setState('failed');
    }
  }, []);
  return { run, state };
}
