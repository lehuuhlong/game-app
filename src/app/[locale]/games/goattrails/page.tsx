import { GameGoatTrails } from '@/games/goattrails';
import { gameMetadata } from '@/i18n/metadata';

export const generateMetadata = gameMetadata('goattrails');

export default function GoatTrailsPage() {
  return <GameGoatTrails />;
}
