import { gameOgImage, OG_SIZE, OG_CONTENT_TYPE } from '@/lib/og';
import { getGameDisplayTitle } from '@/config/games';

export const alt = `${getGameDisplayTitle('spaceinvaders')} on Game Portal`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return gameOgImage('spaceinvaders');
}
