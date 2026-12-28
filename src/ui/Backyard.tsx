import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router';
import { type YardItem, yardItems } from '../config/backyard';
import art from '../config/backyardArt.json';
import { type Body, bodyOf, hasUnlock, lookOf } from '../logic/backyard';
import { levelFor } from '../logic/game';
import type { Look, Profile } from '../logic/types';
import type { Log } from './useLog';

const { scene, character } = art;
/** Where the character stands, in pixels of the picture. */
const SPOT = { x: 71, y: 80, ...character };
/** From this line down things stand on the open lawn, and spread out when the scene is taller. */
const LAWN_FROM = 100;

const picture = (name: string) => `${import.meta.env.BASE_URL}art/${name}.png`;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The numbers that the .scene rules in app.css turn into a place on screen. */
function place({ x, y, width, height }: Box): CSSProperties {
  const depth = Math.min(1, Math.max(0, (y + height - LAWN_FROM) / (scene.height - LAWN_FROM)));
  return { '--x': x, '--y': y, '--w': width, '--h': height, '--depth': depth } as CSSProperties;
}

interface Props {
  log: Log;
  profile: Profile;
  today: string;
  /** Makes the character a link to the screen where it can be changed. */
  linked?: boolean;
}

/** Fills the box around it. A box taller than the picture gets more sky and more lawn. */
export function Backyard({ log, profile, today, linked }: Props) {
  const { level } = levelFor(log.xp);
  const owned = yardItems.filter(({ needs }) => hasUnlock(needs, level, log.unlocks));
  const things = owned.map(({ name }) => name.toLowerCase());
  const show = (front: boolean): ReactNode =>
    owned
      .filter((item) => Boolean(item.front) === front)
      .map(({ id }) => <img key={id} src={picture(`item-${id}`)} alt="" className="placed" style={place(art.items[id])} />);
  return (
    <div className="scene">
      <div
        className="scene-inside"
        role="img"
        aria-label={things.length > 0 ? `You in your backyard, with ${things.join(', ')}.` : 'You in your backyard.'}
      >
        <div className="sky" style={{ backgroundImage: `url(${picture('sky')})` }} />
        <div className="lawn" style={{ backgroundImage: `url(${picture('lawn')})` }} />
        <img src={picture('backyard')} alt="" className="placed" style={place({ x: 0, y: 0, width: scene.width, height: 0 })} />
        {show(false)}
        <div className="placed standing" style={place(SPOT)}>
          <Character look={lookOf(profile, level)} body={bodyOf(profile, log.workouts, today)} />
        </div>
        {show(true)}
      </div>
      {linked && (
        <div className="scene-inside links">
          <Link to="/yard" className="placed" style={place(SPOT)} aria-label="Look and unlocks" />
        </div>
      )}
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

export const ItemPicture = ({ id }: { id: YardItem['id'] }) => (
  <img src={picture(id === 'flowers' ? 'icon-flowers' : `item-${id}`)} alt="" className="item-picture" />
);

/** The clothes alone, cut from the sheet of all bodies. */
export const OutfitPicture = ({ outfit }: { outfit: number }) => (
  <span className="item-picture outfit" style={{ backgroundImage: `url(${picture(`outfit-${outfit}`)})` }} />
);
