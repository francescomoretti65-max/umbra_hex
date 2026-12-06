import { useEffect, useRef, useState } from 'react';
import { HEX_TILES } from '@umbra-hex/engine';
import type { ClientGameState, HexId } from '@umbra-hex/engine';
import { soundEngine } from '../utils/sound';

export interface SpellBeamVfx {
  readonly id: number;
  readonly fromHexId: HexId;
  readonly toHexId: HexId;
  readonly color: string;
}

export interface FloatingPopupVfx {
  readonly id: number;
  readonly hexId: HexId;
  readonly text: string;
  readonly tone: 'damage' | 'heal' | 'shadow' | 'counter';
}

function inferHexFromMessage(msg: string): HexId | null {
  for (const tile of HEX_TILES) {
    if (msg.includes(tile.name)) {
      return tile.id;
    }
  }
  return null;
}

export function useTabletopVfx(state: ClientGameState | null) {
  const lastSeqRef = useRef<number>(0);
  const vfxIdRef = useRef<number>(1);
  const [rollEpoch, setRollEpoch] = useState(1);
  const [boardShake, setBoardShake] = useState(false);
  const [beams, setBeams] = useState<SpellBeamVfx[]>([]);
  const [popups, setPopups] = useState<FloatingPopupVfx[]>([]);

  useEffect(() => {
    if (!state) {
      lastSeqRef.current = 0;
      return;
    }
    const events = state.events;
    if (events.length === 0) return;

    // On initial load / reconnect, snap cursor without replaying historical audio
    if (lastSeqRef.current === 0) {
      lastSeqRef.current = events[events.length - 1]!.seq;
      return;
    }

    const fresh = events.filter((e) => e.seq > lastSeqRef.current);
    if (fresh.length === 0) return;
    lastSeqRef.current = fresh[fresh.length - 1]!.seq;

    const newBeams: SpellBeamVfx[] = [];
    const newPopups: FloatingPopupVfx[] = [];
    let shouldShake = false;

    for (const ev of fresh) {
      const actor = ev.actorId ? state.players.find((p) => p.id === ev.actorId) : undefined;
      const target = ev.targetId ? state.players.find((p) => p.id === ev.targetId) : undefined;

      switch (ev.type) {
        case 'DICE_ROLLED':
        case 'REROLLED':
          setRollEpoch((n) => n + 1);
          soundEngine.playDiceRoll();
          break;

        case 'CARD_COLLECTED':
        case 'COUNTERSPELL_COLLECTED':
        case 'MARKET_REFRESHED':
          soundEngine.playCardSwoosh();
          break;

        case 'ATTACK_DECLARED': {
          const fromHex = actor?.hexId;
          const toHex = target?.hexId ?? inferHexFromMessage(ev.message);
          if (fromHex && toHex) {
            newBeams.push({
              id: vfxIdRef.current++,
              fromHexId: fromHex,
              toHexId: toHex,
              color: '#f43f5e',
            });
          }
          break;
        }

        case 'DAMAGE_DEALT': {
          shouldShake = true;
          soundEngine.playSpellImpact();
          const dmgMatch = ev.message.match(/subisce (\d+) DANNI/);
          const amount = dmgMatch?.[1] ?? '?';
          const hexId = target?.hexId ?? actor?.hexId;
          if (hexId) {
            newPopups.push({
              id: vfxIdRef.current++,
              hexId,
              text: `-${amount} PS`,
              tone: 'damage',
            });
          }
          break;
        }

        case 'HEALED':
        case 'HEX_START_TRIGGER': {
          const healMatch = ev.message.match(/\+(\d+) PS/);
          if (healMatch && actor) {
            soundEngine.playHealChime();
            newPopups.push({
              id: vfxIdRef.current++,
              hexId: actor.hexId,
              text: `+${healMatch[1]} PS`,
              tone: 'heal',
            });
          }
          break;
        }

        case 'SHADOW_ENERGY_GAINED': {
          const gainMatch = ev.message.match(/\+(\d+) Energia Ombra/);
          if (gainMatch && actor) {
            newPopups.push({
              id: vfxIdRef.current++,
              hexId: actor.hexId,
              text: `+${gainMatch[1]} Ombra`,
              tone: 'shadow',
            });
          }
          break;
        }

        case 'COUNTERSPELL_ACTIVATED': {
          soundEngine.playCounterspellReveal();
          if (actor) {
            newPopups.push({
              id: vfxIdRef.current++,
              hexId: actor.hexId,
              text: 'Controincantesimo!',
              tone: 'counter',
            });
          }
          break;
        }

        case 'SHADOW_FORM_TRANSFORMED': {
          soundEngine.playShadowTransform();
          if (actor) {
            newPopups.push({
              id: vfxIdRef.current++,
              hexId: actor.hexId,
              text: 'FORMA OMBRA!',
              tone: 'shadow',
            });
          }
          break;
        }
      }
    }

    if (shouldShake) {
      setBoardShake(true);
      setTimeout(() => setBoardShake(false), 360);
    }

    if (newBeams.length > 0) {
      setBeams((prev) => [...prev, ...newBeams]);
      const ids = new Set(newBeams.map((b) => b.id));
      setTimeout(() => {
        setBeams((prev) => prev.filter((b) => !ids.has(b.id)));
      }, 750);
    }

    if (newPopups.length > 0) {
      setPopups((prev) => [...prev, ...newPopups]);
      const ids = new Set(newPopups.map((p) => p.id));
      setTimeout(() => {
        setPopups((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 1350);
    }
  }, [state]);

  return { rollEpoch, boardShake, beams, popups };
}
