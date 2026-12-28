import type { ReactNode } from 'react';
import { yardItems } from '../config/backyard';
import art from '../config/backyardArt.json';
import { type Body, bodyOf, hasUnlock, lookOf } from '../logic/backyard';
import { levelFor } from '../logic/game';
import type { Look, Profile } from '../logic/types';
import type { Log } from './useLog';

const { scene, character } = art;
/** Where the character stands, in pixels of the picture. */
const SPOT = { x: 71, y: 80 };
const picture = (name: string) => `${import.meta.env.BASE_URL}art/${name}.png`;
const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;
const place = ({ x, y, width }: { x: number; y: number; width: number }) => ({
  left: percent(x, scene.width),
  top: percent(y, scene.height),
  width: percent(width, scene.width),
});

interface Props {
  log: Log;
  profile: Profile;
  today: string;
}

export function Backyard({ log, profile, today }: Props) {
  const { level } = levelFor(log.xp);
  const owned = yardItems.filter(({ needs }) => hasUnlock(needs, level, log.unlocks));
  const things = owned.map(({ name }) => name.toLowerCase());
  const show = (front: boolean): ReactNode =>
    owned
      .filter((item) => Boolean(item.front) === front)
      .map(({ id }) => <img key={id} src={picture(`item-${id}`)} alt="" style={place(art.items[id])} />);
  return (
    <div
      className="backyard"
      role="img"
      aria-label={things.length > 0 ? `You in your backyard, with ${things.join(', ')}.` : 'You in your backyard.'}
      style={{ aspectRatio: `${scene.width} / ${scene.height}` }}
    >
      <img src={picture('backyard')} alt="" style={place({ x: 0, y: 0, width: scene.width })} />
      {show(false)}
      <div className="standing" style={place({ ...SPOT, width: character.width })}>
        <Character look={lookOf(profile, level)} body={bodyOf(profile, log.workouts, today)} />
      </div>
      {show(true)}
    </div>
  );
}

function Character({ look, body }: { look: Look; body: Body }) {
  // One picture holds every body: muscle runs across, build runs down.
  const sheet = {
    width: '500%',
    left: `${-100 * body.muscle}%`,
    top: `${-100 * body.build}%`,
  };
  return (
    <div className="character" style={{ aspectRatio: `${character.width} / ${character.height}` }}>
      <img src={picture(`skin-${look.skin}`)} alt="" style={sheet} />
      <img src={picture(`outfit-${look.outfit}`)} alt="" style={sheet} />
      <img src={picture(`hair-${look.hair}-${look.long ? 'long' : 'short'}`)} alt="" style={{ width: '100%', left: 0, top: 0 }} />
    </div>
  );
}
