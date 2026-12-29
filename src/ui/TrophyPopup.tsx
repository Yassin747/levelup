import { useEffect, useRef } from 'react';
import { type Trophy, trophyXp } from '../config/trophies';
import { itemForTrophy } from '../logic/backyard';
import { ItemPicture } from './Backyard';
import { Confetti } from './Confetti';
import { Cup } from './Cup';

interface Props {
  trophies: readonly Trophy[];
  onClose: () => void;
}

export function TrophyPopup({ trophies, onClose }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus(), []);
  const item = trophies.length === 1 ? itemForTrophy(trophies[0]!.id) : undefined;
  const title = trophies.length === 1 ? 'Trophy unlocked!' : `${trophies.length} trophies unlocked!`;
  return (
    <div className="popup-back">
      <div role="dialog" aria-modal="true" aria-label={title} className="panel popup">
        <h2>{title}</h2>
        <ul className="food-list">
          {trophies.map(({ id, tier, name, text }) => (
            <li key={id} className="trophy">
              <Cup tier={tier} size={trophies.length === 1 ? 2 : 1} />
              <div>
                <h3>{name}</h3>
                <p>{text}</p>
                {itemForTrophy(id) && <p>Adds to your backyard: {itemForTrophy(id)!.name}</p>}
                <p className="xp">+{trophyXp[tier]} XP</p>
              </div>
            </li>
          ))}
        </ul>
        {item && (
          <div className="popup-item">
            <ItemPicture id={item.id} />
          </div>
        )}
        <button ref={button} type="button" className="button" onClick={onClose}>
          Nice!
        </button>
      </div>
      <Confetti />
    </div>
  );
}
