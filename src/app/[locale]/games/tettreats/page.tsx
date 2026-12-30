import { GameTetTreats } from '@/games/tettreats';
import { gameMetadata } from '@/i18n/metadata';

export const generateMetadata = gameMetadata('tettreats');

export default function TetTreatsPage() {
  return <GameTetTreats />;
}
