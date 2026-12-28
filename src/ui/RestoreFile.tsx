import { useId, useState } from 'react';
import { type Backup, readBackup } from '../logic/backup';
import { formatDayInText } from './labels';
import { SaveError } from './SaveError';
import { useSave } from './useSave';

interface Props {
  today: string;
  /** Whether there is anything on this phone to lose. */
  replaces: boolean;
  onRestore: (backup: Backup) => Promise<void>;
}

export function RestoreFile({ today, replaces, onRestore }: Props) {
  const id = useId();
  const [backup, setBackup] = useState<Backup | null>(null);
  const [wrongFile, setWrongFile] = useState(false);
  const { save, failed } = useSave();

  async function read(file: File | undefined) {
    if (!file) return;
    const next = await file.text().then(readBackup, () => null);
    setBackup(next);
    setWrongFile(next === null);
  }

  if (backup) {
    return (
      <section className="panel goal" aria-label="Restore">
        <p>
          This copy was saved {formatDayInText(backup.savedOn, today)}.
          {replaces && ' Restoring it replaces everything now on this phone.'}
        </p>
        {failed && <SaveError />}
        <button type="button" className="button" onClick={() => void save(() => onRestore(backup))}>
          {replaces ? 'Replace and restore' : 'Restore'}
        </button>
        <button type="button" className="button quiet cancel" onClick={() => setBackup(null)}>
          Cancel
        </button>
      </section>
    );
  }
  return (
    <div className="restore">
      <label htmlFor={id} className="button quiet">
        Restore from a file
      </label>
      <input
        id={id}
        type="file"
        accept=".json,application/json"
        onChange={(event) => {
          void read(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      {wrongFile && (
        <p className="error" role="alert">
          That isn’t a LevelUp copy, or it is damaged. Nothing was changed.
        </p>
      )}
    </div>
  );
}
