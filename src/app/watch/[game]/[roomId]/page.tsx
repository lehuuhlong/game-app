import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpectateView } from "@/components/spectate/SpectateView";
import { isSpectateGame } from "@/config/spectate";
import { getGameDisplayTitle } from "@/config/games";

type Params = Promise<{ game: string; roomId: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { game } = await params;
  return {
    title: `Watching ${isSpectateGame(game) ? getGameDisplayTitle(game) : "a match"} — Game Portal`,
    robots: { index: false },
  };
}

export default async function WatchMatchPage({ params }: { params: Params }) {
  const { game, roomId } = await params;
  const room = decodeURIComponent(roomId);
  if (!isSpectateGame(game) || !/^[A-Za-z0-9_-]{1,64}$/.test(room)) notFound();
  return <SpectateView game={game} roomId={room} />;
}
