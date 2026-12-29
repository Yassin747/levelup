import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { type YardItem, yardItems } from '../config/backyard';
import art from '../config/backyardArt.json';
import { bodyOf, hasUnlock, lookOf } from '../logic/backyard';
import { levelFor } from '../logic/game';
import type { Profile } from '../logic/types';
import { Confetti } from './Confetti';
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
  /** How many pictures stand side by side in the file, each a step of a movement. */
  frames?: number;
}

/** The numbers that the .placed rule in scene.css turns into a place on screen. */
const place = ({ x, y, width, height }: Box) => ({ '--x': x, '--y': y, '--w': width, '--h': height }) as CSSProperties;

const Layer = ({ name, box }: { name: string; box: Box }) => (
  <img src={picture(name)} alt="" className="placed" style={place(box)} />
);

/** A thing that moves. How it goes through its pictures is in scene.css, under its name. */
const Moving = ({ id, box, frames }: { id: string; box: Box; frames: number }) => (
  <div className="placed moving" style={place(box)}>
    <img src={picture(`item-${id}`)} alt="" className={`moving-${id}`} style={{ '--frames': frames } as CSSProperties} />
  </div>
);

interface Props {
  log: Log;
  profile: Profile;
  today: string;
  /** Makes the character a link to the screen where it can be changed. */
  linked?: boolean;
  /** Jumps for joy, once. */
  cheering?: boolean;
  onCheered?: () => void;
}

/** Fills the box around it, whatever its shape. What doesn't fit falls off the top and the sides. */
export function Backyard({ log, profile, today, linked, cheering, onCheered }: Props) {
  const { level } = levelFor(log.xp);
  const owned = yardItems.filter(({ needs }) => hasUnlock(needs, level, log.unlocks));
  const has = (id: YardItem['id']) => owned.some((item) => item.id === id);
  const things = owned.map(({ name }) => name.toLowerCase());
  const show = (front: boolean) =>
    owned
      .filter((item) => Boolean(item.front) === front)
      .map(({ id }) => {
        const box: Box = items[id];
        if (box.frames) return <Moving key={id} id={id} box={box} frames={box.frames} />;
        // The fire lights up the chair next to it.
        return <Layer key={id} name={`item-${id}${id === 'deck-chair' && has('fire-pit') ? '-lit' : ''}`} box={box} />;
      });
  const look = lookOf(profile, level);
  const sheet = { width: `${character.bodies * 100}%`, left: `${-100 * (profile.testBody ?? bodyOf(profile, log.workouts, today))}%` };
  const layers = (
    <>
      <img src={picture(`skin-${look.skin}`)} alt="" style={sheet} />
      <img src={picture(`outfit-${look.outfit}`)} alt="" style={sheet} />
    </>
  );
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
        <div
          className={cheering ? 'placed character cheering' : 'placed character'}
          style={place(character)}
          onAnimationEnd={({ animationName }) => animationName === 'jump' && onCheered?.()}
        >
          {/* The same pictures twice: from the waist down they stand still, from the waist up they breathe. */}
          <div className="character-part legs">{layers}</div>
          <div className="character-part breathing">
            {layers}
            <div className="placed blink" style={place(character.blink)}>
              <img src={picture(`blink-${look.skin}`)} alt="" />
            </div>
            <img src={picture(`hair-${look.style}-${look.hair}`)} alt="" />
          </div>
        </div>
        {cheering && (
          <div className="placed" style={place(character)}>
            <Confetti />
          </div>
        )}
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
