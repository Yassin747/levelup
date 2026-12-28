import { useEffect, useRef } from 'react';

interface Props {
  title: string;
  onBack: () => void;
}

/** The top of a screen that opens over the tabs. */
export function ScreenHeader({ title, onBack }: Props) {
  const header = useRef<HTMLElement>(null);
  // Going from a long list to the next step should start at its top.
  useEffect(() => {
    const screen = header.current?.closest('.screen');
    if (screen) screen.scrollTop = 0;
  }, [title]);
  return (
    <header ref={header} className="screen-header">
      <button type="button" className="back" onClick={onBack}>
        <span aria-hidden="true">‹</span> Back
      </button>
      <h1>{title}</h1>
    </header>
  );
}
