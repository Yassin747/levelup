interface Props {
  title: string;
  onBack: () => void;
}

/** The top of a screen that opens over the tabs. */
export function ScreenHeader({ title, onBack }: Props) {
  return (
    <header className="screen-header">
      <button type="button" className="back" onClick={onBack}>
        <span aria-hidden="true">‹</span> Back
      </button>
      <h1>{title}</h1>
    </header>
  );
}
