import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { type YardItem, yardItems } from '../config/backyard';
import art from '../config/backyardArt.json';
import { bodyOf, hasUnlock, lookOf } from '../logic/backyard';
import { levelFor } from '../logic/game';
import type { Profile } from '../logic/types';
import { picture } from './picture';
import './scene.css';
import type { Log } from './useLog';

const { scene, character, items } = art;
const shades: Partial<Record<string, Box>> = art.shades;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The numbers that the .placed rule in scene.css turns into a place on screen. */
const place = ({ x, y, width, height }: Box) => ({ '--x': x, '--y': y, '--w': width, '--h': height }) as CSSProperties;

const Layer = ({ name, box }: { name: string; box: Box }) => (
  <img src={picture(name)} alt="" className="placed" style={place(box)} />
);

interface Props {
  log: Log;
  profile: Profile;
  today: string;
  /** Makes the character a link to the screen where it can be changed. */
  linked?: boolean;
}

/** Fills the box around it, whatever its shape. What doesn't fit falls off the top and the sides. */
export function Backyard({ log, profile, today, linked }: Props) {
  const { level } = levelFor(log.xp);
  const owned = yardItems.filter(({ needs }) => hasUnlock(needs, level, log.unlocks));
  const has = (id: YardItem['id']) => owned.some((item) => item.id === id);
  const things = owned.map(({ name }) => name.toLowerCase());
  const show = (front: boolean) =>
    owned
      .filter((item) => Boolean(item.front) === front)
      .map(({ id }) => (
        // The fire lights up the chair next to it.
        <Layer key={id} name={`item-${id}${id === 'deck-chair' && has('fire-pit') ? '-lit' : ''}`} box={items[id]} />
      ));
  const look = lookOf(profile, level);
  const sheet = { width: `${character.bodies * 100}%`, left: `${-100 * bodyOf(profile, log.workouts, today)}%` };
  return (
    <div className="scene">
      <div
        className="scene-inside"
        role="img"
        aria-label={things.length > 0 ? `You in your backyard, with ${things.join(', ')}.` : 'You in your backyard.'}
      >
        <Layer name="backyard" box={{ x: 0, y: 0, ...scene }} />
        {/* Shadows and firelight lie on the grass, so all of them come before the things standing on it. */}
        {[...owned.map(({ id }) => id), 'character'].map((id) => {
          const box = shades[id];
          return box && <Layer key={id} name={`shade-${id}`} box={box} />;
        })}
        {show(false)}
        <div className="placed character" style={place(character)}>
          <img src={picture(`skin-${look.skin}`)} alt="" style={sheet} />
          <img src={picture(`outfit-${look.outfit}`)} alt="" style={sheet} />
          <img src={picture(`hair-${look.style}-${look.hair}`)} alt="" />
        </div>
        <Layer name="grass" box={items.grass} />
        {show(true)}
      </div>
      {linked && (
        <div className="scene-inside links">
          <Link to="/yard" className="placed" style={place(character)} aria-label="Look and unlocks" />
        </div>
      )}
    </div>
  );
}

/** Small pictures for lists and buttons. They are drawn at half size, so they look right at once or twice that. */
export const ItemPicture = ({ id }: { id: YardItem['id'] }) => (
  <img src={picture(`icon-${id}`)} alt="" className="item-picture" />
);

/** The clothes alone. */
export const OutfitPicture = ({ outfit }: { outfit: number }) => (
  <img src={picture(`icon-outfit-${outfit}`)} alt="" className="item-picture" />
);
