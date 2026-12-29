import type { Tier } from '../config/trophies';
import { picture } from './picture';

interface Props {
  tier: Tier;
  /** Not won yet: a dark shape of the cup. */
  locked?: boolean;
  /** Doesn't even give away which cup it is. */
  secret?: boolean;
  size?: 1 | 2;
}

export const Cup = ({ tier, locked, secret, size = 1 }: Props) => (
  <img
    src={picture(`trophy-${secret ? 'hidden' : locked ? `${tier}-locked` : tier}`)}
    alt=""
    width={40 * size}
    height={40 * size}
    className="cup"
  />
);
