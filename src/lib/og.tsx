/**
 * Open Graph images (link previews in chats and social posts), drawn with next/og at build
 * time: one for the site (src/app/opengraph-image.tsx) and one per game
 * (src/app/games/<id>/opengraph-image.tsx → `gameOgImage('<id>')`).
 *
 * Restrained Dark Sanctuary: Abyssal Navy ground, a slate panel, one blue accent, no
 * gradients. The game's own icon from GameIcons.tsx is drawn large; no image files.
 */

import { ImageResponse } from 'next/og';
import { GAMES, getGameById, MULTIPLAYER_GAMES } from '@/config/games';

/** Games with an online mode: the room games plus solo games with a 1v1 duel (Keystroke Comet). */
const hasOnline = (g: { id: string; maxPlayers: number }) => MULTIPLAYER_GAMES.includes(g.id) || g.maxPlayers > 1;
import { getGameSvgIcon } from '@/components/landing/GameIcons';

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = 'image/png';

const GROUND = '#050a18';
const PANEL = '#111827';
const LINE = '#1e293b';
const INK = '#f1f5f9';
const INK_2 = '#94a3b8';
const ACCENT = '#60a5fa';

function Brand() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth="1.5">
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="20" cy="7" r="1.6" fill={ACCENT} stroke="none" />
      </svg>
      <div style={{ display: 'flex', fontSize: 28, letterSpacing: 8, color: INK }}>GAME PORTAL</div>
    </div>
  );
}

function Chip({ children }: { children: string }) {
  return (
    <div
      style={{
        display: 'flex',
        padding: '8px 18px',
        borderRadius: 999,
        border: `2px solid ${LINE}`,
        color: INK_2,
        fontSize: 24,
      }}
    >
      {children}
    </div>
  );
}

function clip(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

export function gameOgImage(id: string): ImageResponse {
  const game = getGameById(id);
  const title = game?.title ?? 'Game Portal';
  const description = clip(game?.description ?? '', 150);
  const solo = (game?.minPlayers ?? 1) === 1;
  const online = game ? hasOnline(game) : false;
  const mode = online && solo ? 'Solo + online duels' : online ? 'Online duels' : 'Single player';
  const chips = [mode, ...(game?.tags ?? []).filter((t) => !/player|multiplayer/i.test(t)).slice(0, 2)];

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: GROUND, padding: 64 }}>
        <Brand />
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', gap: 56 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 280,
              height: 280,
              borderRadius: 48,
              background: PANEL,
              border: `2px solid ${LINE}`,
              color: ACCENT,
              flexShrink: 0,
            }}
          >
            {getGameSvgIcon(id, '', 168)}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, flex: 1 }}>
            <div style={{ display: 'flex', fontSize: 76, fontWeight: 700, color: INK, lineHeight: 1.05 }}>{title}</div>
            <div style={{ display: 'flex', fontSize: 30, color: INK_2, lineHeight: 1.4 }}>{description}</div>
            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              {chips.map((c) => (
                <Chip key={c}>{c}</Chip>
              ))}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 26, color: ACCENT }}>Play free in the browser, no download</div>
      </div>
    ),
    OG_SIZE
  );
}

export function siteOgImage(): ImageResponse {
  const showcase = ['2048', 'chess', 'minesweeper', 'typecomet', 'billiards', 'sudoku'];
  const online = GAMES.filter(hasOnline).length;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: GROUND, padding: 64 }}>
        <Brand />
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', gap: 24 }}>
          <div style={{ display: 'flex', fontSize: 84, fontWeight: 700, color: INK, lineHeight: 1.05 }}>
            {`${GAMES.length} browser games`}
          </div>
          <div style={{ display: 'flex', fontSize: 34, color: INK_2 }}>
            {`Puzzles, arcade and ${online} with real-time online duels. No download needed.`}
          </div>
          <div style={{ display: 'flex', gap: 20, marginTop: 16 }}>
            {showcase.map((id) => (
              <div
                key={id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 112,
                  height: 112,
                  borderRadius: 24,
                  background: PANEL,
                  border: `2px solid ${LINE}`,
                  color: ACCENT,
                }}
              >
                {getGameSvgIcon(id, '', 64)}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    OG_SIZE
  );
}
