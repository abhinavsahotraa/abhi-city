import { useEffect, useRef, useState } from 'react';
import { Socket } from 'socket.io-client';
import { ActiveGameState, CardEvent, MapConfig } from '../types/game';
import { DiceAnimPhase } from '../components/board/DiceRollAnimation';
import { PurchaseBannerData } from '../components/board/PropertyPurchaseAnimation';
import { audioEngine } from '../services/audio';

export interface RentPopupEvent {
  id: number;
  fromKey: string;
  toKey: string | null;
  amount: number;
  tileId?: string;
}

export function useBoardChoreography(
  socket: Socket | null,
  gameState: ActiveGameState | null,
  map: MapConfig | undefined,
  reducedMotion: boolean
) {
  const [visualPositions, setVisualPositions] = useState<Record<string, number>>({});
  const [activeHopTile, setActiveHopTile] = useState<number | null>(null);
  const [dicePhase, setDicePhase] = useState<DiceAnimPhase>('idle');
  const [displayedDice, setDisplayedDice] = useState<[number, number] | null>(null);
  const [rollerName, setRollerName] = useState<string | undefined>(undefined);
  const [purchaseBanner, setPurchaseBanner] = useState<PurchaseBannerData | null>(null);
  const [rentHighlightTileId, setRentHighlightTileId] = useState<string | null>(null);
  const [cashDeltas, setCashDeltas] = useState<Record<string, { id: number; delta: number }>>({});
  const [startCelebration, setStartCelebration] = useState<{ id: number; playerName: string; amount: number } | null>(
    null
  );
  const [jailNotice, setJailNotice] = useState<{ id: number; playerName: string } | null>(null);
  const [cardPopup, setCardPopup] = useState<CardEvent | null>(null);

  const gameRef = useRef(gameState);
  gameRef.current = gameState;
  const mapRef = useRef(map);
  mapRef.current = map;

  const prevGameIdRef = useRef<string | null>(null);
  const prevCashRef = useRef<Record<string, number>>({});
  const animBusyPlayersRef = useRef<Set<string>>(new Set());
  const timersRef = useRef<number[]>([]);
  const lastCardKeyRef = useRef<string | null>(null);

  const scheduleTimer = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  // Sync visualPositions & detect cash deltas from authoritative gameState
  useEffect(() => {
    if (!gameState) return;
    if (prevGameIdRef.current !== gameState.gameId) {
      prevGameIdRef.current = gameState.gameId;
      const initPos: Record<string, number> = {};
      const initCash: Record<string, number> = {};
      for (const p of gameState.players) {
        initPos[p.playerKey] = p.position;
        initCash[p.playerKey] = p.cash;
      }
      setVisualPositions(initPos);
      prevCashRef.current = initCash;
      setDisplayedDice(gameState.lastDice);
      setDicePhase('idle');
      setPurchaseBanner(null);
      setCardPopup(null);
      return;
    }

    // Update non-animating players' positions directly (e.g. reconnects)
    setVisualPositions((prev) => {
      const next = { ...prev };
      for (const p of gameState.players) {
        if (!animBusyPlayersRef.current.has(p.playerKey)) {
          next[p.playerKey] = p.position;
        }
      }
      return next;
    });

    // Track cash deltas for MoneyChangeAnimation
    const nextDeltas: Record<string, { id: number; delta: number }> = {};
    const now = Date.now();
    for (const p of gameState.players) {
      const prevCash = prevCashRef.current[p.playerKey];
      if (typeof prevCash === 'number' && prevCash !== p.cash) {
        nextDeltas[p.playerKey] = { id: now + Math.random(), delta: p.cash - prevCash };
      }
      prevCashRef.current[p.playerKey] = p.cash;
    }
    if (Object.keys(nextDeltas).length > 0) {
      setCashDeltas((prev) => ({ ...prev, ...nextDeltas }));
      scheduleTimer(() => {
        setCashDeltas({});
      }, 1200);
    }

    // Card popup detection
    if (gameState.lastCard) {
      const latestCardLog = [...gameState.logs].reverse().find((l) => l.type === 'card');
      const cardSig = latestCardLog?.id || `${gameState.turnNumber}-${gameState.lastCard.title}`;
      if (lastCardKeyRef.current !== cardSig) {
        lastCardKeyRef.current = cardSig;
        setCardPopup(gameState.lastCard);
        scheduleTimer(() => setCardPopup(null), 4200);
      }
    }
  }, [gameState]);

  // Listen to real-time Socket.IO events to drive choreography
  useEffect(() => {
    if (!socket) return;

    let pendingDiceDelayMs = 0;

    const onDiceResult = (payload: { playerKey: string; dice: [number, number]; sum: number; isDoubles: boolean }) => {
      const gs = gameRef.current;
      const roller = gs?.players.find((p) => p.playerKey === payload.playerKey);
      setRollerName(roller?.displayName);
      setDisplayedDice(payload.dice);

      if (reducedMotion) {
        setDicePhase('settled');
        pendingDiceDelayMs = 0;
        return;
      }

      // 180ms initial + 950ms spin + 300ms settle = ~1430ms
      pendingDiceDelayMs = 1150;
      setDicePhase('initial');
      scheduleTimer(() => setDicePhase('spinning'), 180);
      scheduleTimer(() => setDicePhase('settling'), 1130);
      scheduleTimer(() => {
        setDicePhase('settled');
        pendingDiceDelayMs = 0;
      }, 1430);
    };

    const onPlayerMoved = (payload: { playerKey: string; from: number; to: number; passedStart?: boolean }) => {
      const m = mapRef.current;
      const gs = gameRef.current;
      if (!m || !gs) return;
      const totalTiles = m.tiles.length;
      const mover = gs.players.find((p) => p.playerKey === payload.playerKey);

      if (reducedMotion) {
        setVisualPositions((prev) => ({ ...prev, [payload.playerKey]: payload.to }));
        if (payload.passedStart && mover) {
          setStartCelebration({ id: Date.now(), playerName: mover.displayName, amount: gs.rules.startSalary });
          scheduleTimer(() => setStartCelebration(null), 2000);
        }
        return;
      }

      const startDelay = Math.max(200, pendingDiceDelayMs);
      animBusyPlayersRef.current.add(payload.playerKey);

      // Compute forward path step-by-step (or direct hop for backwards card detours)
      const steps: number[] = [];
      const forwardDist = (payload.to - payload.from + totalTiles) % totalTiles;
      if (forwardDist > 0 && forwardDist <= 14) {
        for (let s = 1; s <= forwardDist; s++) {
          steps.push((payload.from + s) % totalTiles);
        }
      } else {
        steps.push(payload.to);
      }

      const stepDuration = 125;
      steps.forEach((tileIdx, idx) => {
        scheduleTimer(() => {
          setVisualPositions((prev) => ({ ...prev, [payload.playerKey]: tileIdx }));
          setActiveHopTile(tileIdx);
          audioEngine.playSfx('moveStep');

          if (tileIdx === 0 && payload.passedStart && mover) {
            audioEngine.playSfx('gain');
            setStartCelebration({ id: Date.now(), playerName: mover.displayName, amount: gs.rules.startSalary });
            scheduleTimer(() => setStartCelebration(null), 2200);
          }

          if (idx === steps.length - 1) {
            scheduleTimer(() => {
              setActiveHopTile(null);
              animBusyPlayersRef.current.delete(payload.playerKey);
            }, 180);
          }
        }, startDelay + idx * stepDuration);
      });
    };

    const onPropertyPurchased = (payload: { playerKey: string; tileId: string; price: number }) => {
      const m = mapRef.current;
      const gs = gameRef.current;
      if (!m || !gs) return;
      const tile = m.tiles.find((t) => t.id === payload.tileId);
      const buyer = gs.players.find((p) => p.playerKey === payload.playerKey);
      if (tile && buyer) {
        setPurchaseBanner({ id: Date.now(), tile, buyer, price: payload.price });
        scheduleTimer(() => setPurchaseBanner(null), 2300);
      }
    };

    const onRentPaid = (payload: { fromKey: string; toKey: string | null; amount: number; tileId?: string }) => {
      if (payload.tileId) {
        setRentHighlightTileId(payload.tileId);
        scheduleTimer(() => setRentHighlightTileId(null), 1600);
      }
    };

    const onSentToPrison = (payload: { playerKey: string; position: number }) => {
      const gs = gameRef.current;
      const p = gs?.players.find((pl) => pl.playerKey === payload.playerKey);
      if (p) {
        setJailNotice({ id: Date.now(), playerName: p.displayName });
        scheduleTimer(() => setJailNotice(null), 2400);
      }
      setVisualPositions((prev) => ({ ...prev, [payload.playerKey]: payload.position }));
    };

    socket.on('dice-result', onDiceResult);
    socket.on('player-moved', onPlayerMoved);
    socket.on('property-purchased', onPropertyPurchased);
    socket.on('rent-paid', onRentPaid);
    socket.on('sent-to-prison', onSentToPrison);

    return () => {
      socket.off('dice-result', onDiceResult);
      socket.off('player-moved', onPlayerMoved);
      socket.off('property-purchased', onPropertyPurchased);
      socket.off('rent-paid', onRentPaid);
      socket.off('sent-to-prison', onSentToPrison);
    };
  }, [socket, reducedMotion]);

  return {
    visualPositions,
    activeHopTile,
    dicePhase,
    displayedDice,
    rollerName,
    purchaseBanner,
    rentHighlightTileId,
    cashDeltas,
    startCelebration,
    jailNotice,
    cardPopup,
    dismissCardPopup: () => setCardPopup(null),
  };
}
