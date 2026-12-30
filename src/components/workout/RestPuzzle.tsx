/**
 * RestPuzzle — "Ruta", rompecabezas de camino para jugar durante el descanso.
 *
 * Las reglas viven en `src/lib/pathPuzzle.ts`; aquí solo hay presentación. La
 * partida no suma puntos ni toca el entrenamiento. Sin animaciones propias.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
  type HostInstance,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';

import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { WorkoutMetric } from '@/components/workout/WorkoutMetric';
import { formatRest, restClock } from '@/lib/restTimer';
import { runHapticSafely } from '@/lib/haptics';
import {
  PUZZLE_TIME_LIMIT_MS,
  generatePuzzle,
  isComplete,
  stepPath,
  type PathPuzzle,
} from '@/lib/pathPuzzle';
import { loadPathPuzzleStats, savePathPuzzleTime } from '@/lib/pathPuzzleStats';
import { colors, radius, spacing } from '@/theme/tokens';

const MAX_BOARD = 360;
/** Margen de cada casilla que el arrastre ignora, para no rozar esquinas. */
const DRAG_DEAD_ZONE = 0.08;

/** Lo que se ve la ruta completa antes de pasar al siguiente nivel. */
const NEXT_LEVEL_MS = 1500;
/** Desde este nivel el tablero crece a 6×6. */
const BIG_BOARD_LEVEL = 4;

// Se conserva entre descansos mientras la app siga abierta.
let currentLevel = 1;

interface Game {
  level: number;
  puzzle: PathPuzzle;
  path: number[];
  startedAt: number;
  result: null | { kind: 'won'; ms: number } | { kind: 'timeout' };
}

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Segundos de descanso del mismo reloj que muestra la pantalla. */
  restElapsed: number;
  /** Tiempo elegido, si hay cuenta atrás. */
  restCountdown?: number;
  returnFocusTarget?: HostInstance | number | null;
}

function formatResult(ms: number) {
  return formatRest(Math.max(1, Math.floor(ms / 1000)));
}

export function RestPuzzle({ visible, onClose, restElapsed, restCountdown, returnFocusTarget }: Props) {
  const { width, height, fontScale } = useWindowDimensions();
  const side = Math.floor(
    Math.min(width - spacing.lg * 2, MAX_BOARD, Math.max(220, height * 0.46)),
  );
  const fitsSix = side / 6 >= 44;

  // La ref evita leer un camino viejo entre dos eventos seguidos del arrastre.
  const gameRef = useRef<Game | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [bestMs, setBestMs] = useState<Record<string, number>>({});

  const commit = useCallback((next: Game) => {
    gameRef.current = next;
    setGame(next);
  }, []);

  const newGame = useCallback(() => {
    const size = fitsSix && currentLevel >= BIG_BOARD_LEVEL ? 6 : 5;
    const startedAt = Date.now();
    setNow(startedAt);
    commit({
      level: currentLevel,
      puzzle: generatePuzzle({ size, seed: startedAt }),
      path: [],
      startedAt,
      result: null,
    });
  }, [commit, fitsSix]);

  const timeOut = useCallback(
    (current: Game) => {
      commit({ ...current, result: { kind: 'timeout' } });
      AccessibilityInfo.announceForAccessibility('Se acabó el tiempo');
    },
    [commit],
  );

  const applyCell = useCallback(
    (cell: number) => {
      const current = gameRef.current;
      if (!current || current.result) return;
      const elapsedMs = Date.now() - current.startedAt;
      if (elapsedMs >= PUZZLE_TIME_LIMIT_MS) {
        timeOut(current);
        return;
      }
      const path = stepPath(current.puzzle, current.path, cell);
      if (!isComplete(current.puzzle, path)) {
        commit({ ...current, path });
        return;
      }
      commit({ ...current, path, result: { kind: 'won', ms: elapsedMs } });
      currentLevel = current.level + 1;
      void runHapticSafely(() =>
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
      );
      AccessibilityInfo.announceForAccessibility(
        `¡Nivel ${current.level} completo en ${formatResult(elapsedMs)}!`,
      );
      void savePathPuzzleTime(current.puzzle.size, elapsedMs).then((stats) =>
        setBestMs(stats.bestMs),
      );
    },
    [commit, timeOut],
  );

  useEffect(() => {
    void loadPathPuzzleStats().then((stats) => setBestMs(stats.bestMs));
  }, []);

  useEffect(() => {
    if (visible && !gameRef.current) newGame();
  }, [newGame, visible]);

  // Nivel completo: se ve un momento y llega el siguiente.
  const won = game?.result?.kind === 'won';
  useEffect(() => {
    if (!visible || !won) return;
    const timer = setTimeout(newGame, NEXT_LEVEL_MS);
    return () => clearTimeout(timer);
  }, [newGame, visible, won]);

  // El límite cuenta desde que se creó la partida: cerrar la hoja no lo pausa.
  const playing = game !== null && game.result === null;
  useEffect(() => {
    if (!visible || !playing) return;
    const tick = () => {
      const current = gameRef.current;
      if (!current || current.result) return;
      const time = Date.now();
      setNow(time);
      if (time - current.startedAt >= PUZZLE_TIME_LIMIT_MS) timeOut(current);
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [playing, timeOut, visible]);

  const undo = () => {
    const current = gameRef.current;
    if (current && !current.result) commit({ ...current, path: current.path.slice(0, -1) });
  };

  // Vacía el trazo, pero el reloj sigue: no sirve para mejorar el récord.
  const restart = () => {
    const current = gameRef.current;
    if (current && !current.result) commit({ ...current, path: [] });
  };

  const remaining = !game
    ? PUZZLE_TIME_LIMIT_MS / 1000
    : game.result?.kind === 'timeout'
      ? 0
      : Math.max(
          0,
          Math.ceil(
            (PUZZLE_TIME_LIMIT_MS -
              (game.result ? game.result.ms : now - game.startedAt)) /
              1000,
          ),
        );
  const best = game ? bestMs[game.puzzle.size] : undefined;
  const canEdit = playing && game.path.length > 0;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={game ? `Ruta · Nivel ${game.level}` : 'Ruta'}
      closeAccessibilityLabel="Cerrar Ruta"
      returnFocusTarget={returnFocusTarget}
      maxHeightRatio={0.95}
      // Con texto grande o pantallas bajas el contenido necesita desplazarse.
      scroll={fontScale > 1.3 || height < 640}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
        <WorkoutMetric {...restClock(restElapsed, restCountdown)} compact />
        <WorkoutMetric label="Quedan" value={formatRest(remaining)} compact align="right" />
      </View>

      {game ? (
        <>
          <Board game={game} side={side} onCell={applyCell} />

          <View style={{ alignItems: 'center', gap: spacing.xs }}>
            <Text
              weight={game.result ? 'bold' : undefined}
              variant={game.result ? 'body' : 'caption'}
              tone={game.result ? 'primary' : 'secondary'}
              style={{ textAlign: 'center' }}
            >
              {game.result?.kind === 'won'
                ? `¡Nivel ${game.level} completo en ${formatResult(game.result.ms)}!`
                : game.result?.kind === 'timeout'
                  ? 'Se acabó el tiempo'
                  : 'Empieza en el 1, pasa los números en orden y llena todas las casillas.'}
            </Text>
            {best !== undefined && (
              <Text variant="caption" tone="muted" numeric>
                Mejor tiempo {game.puzzle.size}×{game.puzzle.size}: {formatResult(best)}
              </Text>
            )}
          </View>

          <ScrollView
            horizontal
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ flexGrow: 1, gap: spacing.sm }}
            showsHorizontalScrollIndicator={false}
          >
            <Button
              title="Deshacer"
              variant="secondary"
              size="sm"
              disabled={!canEdit}
              onPress={undo}
              style={ACTION_STYLE}
            />
            <Button
              title="Reiniciar"
              variant="secondary"
              size="sm"
              disabled={!canEdit}
              onPress={restart}
              style={ACTION_STYLE}
            />
            <Button
              title="Nuevo"
              variant="secondary"
              size="sm"
              onPress={newGame}
              style={ACTION_STYLE}
            />
          </ScrollView>
        </>
      ) : null}
    </Sheet>
  );
}

const ACTION_STYLE = { flexGrow: 1, minHeight: 44, paddingHorizontal: spacing.md };

/** Traduce el arrastre a casillas; avisa solo cuando cambia la casilla. */
function createDragGesture(size: number, cellSize: number, onCell: (cell: number) => void) {
  let lastX = 0;
  let lastY = 0;
  let lastCell = -1;
  const visit = (x: number, y: number) => {
    const col = Math.floor(x / cellSize);
    const row = Math.floor(y / cellSize);
    if (col < 0 || row < 0 || col >= size || row >= size) return;
    const insideX = x / cellSize - col;
    const insideY = y / cellSize - row;
    if (
      Math.min(insideX, insideY) < DRAG_DEAD_ZONE ||
      Math.max(insideX, insideY) > 1 - DRAG_DEAD_ZONE
    ) {
      return;
    }
    const cell = row * size + col;
    if (cell === lastCell) return;
    lastCell = cell;
    onCell(cell);
  };
  // Recorre el tramo entre dos eventos para no saltar casillas al ir rápido.
  const trace = (x: number, y: number) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(x - lastX, y - lastY) / (cellSize / 4)));
    for (let i = 1; i <= steps; i += 1) {
      visit(lastX + ((x - lastX) * i) / steps, lastY + ((y - lastY) * i) / steps);
    }
    lastX = x;
    lastY = y;
  };
  // Los toques los atienden las casillas; el arrastre empieza al mover 8 px.
  return Gesture.Pan()
    .runOnJS(true)
    .minDistance(8)
    .onStart((e) => {
      lastX = e.x - e.translationX;
      lastY = e.y - e.translationY;
      lastCell = -1;
      visit(lastX, lastY);
      trace(e.x, e.y);
    })
    .onUpdate((e) => trace(e.x, e.y));
}

function Board({
  game,
  side,
  onCell,
}: {
  game: Game;
  side: number;
  onCell: (cell: number) => void;
}) {
  const { puzzle, path, result } = game;
  const { size } = puzzle;
  const cellSize = side / size;
  const thickness = Math.round(cellSize * 0.22);
  const badge = Math.round(cellSize * 0.6);
  const head = path[path.length - 1];

  const gesture = useMemo(
    () => createDragGesture(size, cellSize, onCell),
    [cellSize, onCell, size],
  );

  const center = (cell: number) => ({
    x: (cell % size) * cellSize + cellSize / 2,
    y: Math.floor(cell / size) * cellSize + cellSize / 2,
  });
  const position = (cell: number) => ({
    position: 'absolute' as const,
    left: (cell % size) * cellSize,
    top: Math.floor(cell / size) * cellSize,
    width: cellSize,
    height: cellSize,
  });

  return (
    // La hoja es un Modal: Android necesita su propia raíz de gestos.
    <GestureHandlerRootView style={{ flex: 0, width: side, height: side, alignSelf: 'center' }}>
      <GestureDetector gesture={gesture}>
        <View collapsable={false} style={{ width: side, height: side }}>
          {Array.from({ length: size * size }, (_, cell) => {
            const traced = path.includes(cell);
            const order = puzzle.checkpoints.find((c) => c.cell === cell)?.order;
            const label = [
              `Casilla fila ${Math.floor(cell / size) + 1} columna ${(cell % size) + 1}`,
              order !== undefined ? `número ${order}` : null,
              traced ? 'trazada' : 'libre',
              cell === head ? 'posición actual' : null,
            ]
              .filter(Boolean)
              .join(', ');
            return (
              <Pressable
                key={cell}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ disabled: result !== null, selected: traced }}
                disabled={result !== null}
                onPress={() => onCell(cell)}
                style={[
                  position(cell),
                  {
                    borderWidth: 1,
                    borderColor: colors.borderStrong,
                    borderRadius: radius.sm,
                    backgroundColor: traced ? colors.primary.muted : colors.bg.base,
                  },
                ]}
              />
            );
          })}

          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ position: 'absolute', width: side, height: side }}
          >
            {path.slice(1).map((cell, index) => {
              const a = center(path[index]);
              const b = center(cell);
              return (
                <View
                  key={cell}
                  style={{
                    position: 'absolute',
                    left: Math.min(a.x, b.x) - thickness / 2,
                    top: Math.min(a.y, b.y) - thickness / 2,
                    width: Math.abs(a.x - b.x) + thickness,
                    height: Math.abs(a.y - b.y) + thickness,
                    borderRadius: radius.sm,
                    backgroundColor: colors.primary.DEFAULT,
                  }}
                />
              );
            })}

            {puzzle.checkpoints.map(({ cell, order }) => {
              const traced = path.includes(cell);
              return (
                <View
                  key={cell}
                  style={[position(cell), { alignItems: 'center', justifyContent: 'center' }]}
                >
                  <View
                    style={{
                      width: badge,
                      height: badge,
                      borderRadius: radius.full,
                      borderWidth: 2,
                      borderColor: colors.text.primary,
                      backgroundColor: traced ? colors.text.primary : colors.bg.card,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text
                      weight="bold"
                      numeric
                      maxFontSizeMultiplier={1.2}
                      style={{ color: traced ? colors.bg.base : colors.text.primary }}
                    >
                      {order}
                    </Text>
                  </View>
                </View>
              );
            })}

            {head !== undefined && (
              <View
                style={[
                  position(head),
                  { borderWidth: 3, borderColor: colors.text.primary, borderRadius: radius.sm },
                ]}
              />
            )}
          </View>
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}
