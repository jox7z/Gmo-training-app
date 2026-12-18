/**
 * Generado por `scripts/generate-exercise-art.mjs`. No editar a mano.
 *
 * Mapa estático de ilustraciones offline: Metro solo resuelve `require()` con
 * rutas literales. Las claves son Exercise.id; los ejercicios sin dibujo fiel
 * no aparecen y la interfaz muestra el icono de mancuerna.
 *
 * Arte CC BY-SA 4.0 de Workout Guide y Everkinetic: assets/exercises/SOURCES.md.
 */
interface ExerciseArt {
  thumb: number;
  /** Posición inicial y final; una sola en ejercicios isométricos. */
  frames: readonly number[];
}

const EXERCISE_ART: Record<string, ExerciseArt> = {
  'bench-press': {
    thumb: require('../../assets/exercises/bench-press.webp'),
    frames: [require('../../assets/exercises/bench-press-1.webp'), require('../../assets/exercises/bench-press-2.webp')],
  },
  'incline-bench-press': {
    thumb: require('../../assets/exercises/incline-bench-press.webp'),
    frames: [require('../../assets/exercises/incline-bench-press-1.webp'), require('../../assets/exercises/incline-bench-press-2.webp')],
  },
  'decline-bench-press': {
    thumb: require('../../assets/exercises/decline-bench-press.webp'),
    frames: [require('../../assets/exercises/decline-bench-press-1.webp'), require('../../assets/exercises/decline-bench-press-2.webp')],
  },
  'incline-db-press': {
    thumb: require('../../assets/exercises/incline-db-press.webp'),
    frames: [require('../../assets/exercises/incline-db-press-1.webp'), require('../../assets/exercises/incline-db-press-2.webp')],
  },
  'flat-db-press': {
    thumb: require('../../assets/exercises/flat-db-press.webp'),
    frames: [require('../../assets/exercises/flat-db-press-1.webp'), require('../../assets/exercises/flat-db-press-2.webp')],
  },
  'decline-db-press': {
    thumb: require('../../assets/exercises/decline-db-press.webp'),
    frames: [require('../../assets/exercises/decline-db-press-1.webp'), require('../../assets/exercises/decline-db-press-2.webp')],
  },
  'smith-bench-press': {
    thumb: require('../../assets/exercises/smith-bench-press.webp'),
    frames: [require('../../assets/exercises/smith-bench-press-1.webp'), require('../../assets/exercises/smith-bench-press-2.webp')],
  },
  'chest-press-machine': {
    thumb: require('../../assets/exercises/chest-press-machine.webp'),
    frames: [require('../../assets/exercises/chest-press-machine-1.webp'), require('../../assets/exercises/chest-press-machine-2.webp')],
  },
  'db-fly': {
    thumb: require('../../assets/exercises/db-fly.webp'),
    frames: [require('../../assets/exercises/db-fly-1.webp'), require('../../assets/exercises/db-fly-2.webp')],
  },
  'incline-db-fly': {
    thumb: require('../../assets/exercises/incline-db-fly.webp'),
    frames: [require('../../assets/exercises/incline-db-fly-1.webp'), require('../../assets/exercises/incline-db-fly-2.webp')],
  },
  'cable-fly': {
    thumb: require('../../assets/exercises/cable-fly.webp'),
    frames: [require('../../assets/exercises/cable-fly-1.webp'), require('../../assets/exercises/cable-fly-2.webp')],
  },
  'cable-crossover': {
    thumb: require('../../assets/exercises/cable-crossover.webp'),
    frames: [require('../../assets/exercises/cable-crossover-1.webp'), require('../../assets/exercises/cable-crossover-2.webp')],
  },
  'pec-deck': {
    thumb: require('../../assets/exercises/pec-deck.webp'),
    frames: [require('../../assets/exercises/pec-deck-1.webp'), require('../../assets/exercises/pec-deck-2.webp')],
  },
  'push-up': {
    thumb: require('../../assets/exercises/push-up.webp'),
    frames: [require('../../assets/exercises/push-up-1.webp'), require('../../assets/exercises/push-up-2.webp')],
  },
  'chest-dips': {
    thumb: require('../../assets/exercises/chest-dips.webp'),
    frames: [require('../../assets/exercises/chest-dips-1.webp'), require('../../assets/exercises/chest-dips-2.webp')],
  },
  'smith-incline-press': {
    thumb: require('../../assets/exercises/smith-incline-press.webp'),
    frames: [require('../../assets/exercises/smith-incline-press-1.webp'), require('../../assets/exercises/smith-incline-press-2.webp')],
  },
  'decline-chest-press-machine': {
    thumb: require('../../assets/exercises/decline-chest-press-machine.webp'),
    frames: [require('../../assets/exercises/decline-chest-press-machine-1.webp'), require('../../assets/exercises/decline-chest-press-machine-2.webp')],
  },
  'incline-cable-fly': {
    thumb: require('../../assets/exercises/incline-cable-fly.webp'),
    frames: [require('../../assets/exercises/incline-cable-fly-1.webp'), require('../../assets/exercises/incline-cable-fly-2.webp')],
  },
  'wide-grip-bench-press': {
    thumb: require('../../assets/exercises/wide-grip-bench-press.webp'),
    frames: [require('../../assets/exercises/wide-grip-bench-press-1.webp'), require('../../assets/exercises/wide-grip-bench-press-2.webp')],
  },
  'one-arm-db-press': {
    thumb: require('../../assets/exercises/one-arm-db-press.webp'),
    frames: [require('../../assets/exercises/one-arm-db-press-1.webp'), require('../../assets/exercises/one-arm-db-press-2.webp')],
  },
  'incline-push-up': {
    thumb: require('../../assets/exercises/incline-push-up.webp'),
    frames: [require('../../assets/exercises/incline-push-up-1.webp'), require('../../assets/exercises/incline-push-up-2.webp')],
  },
  'decline-push-up': {
    thumb: require('../../assets/exercises/decline-push-up.webp'),
    frames: [require('../../assets/exercises/decline-push-up-1.webp'), require('../../assets/exercises/decline-push-up-2.webp')],
  },
  'wide-push-up': {
    thumb: require('../../assets/exercises/wide-push-up.webp'),
    frames: [require('../../assets/exercises/wide-push-up-1.webp'), require('../../assets/exercises/wide-push-up-2.webp')],
  },
  'pull-up': {
    thumb: require('../../assets/exercises/pull-up.webp'),
    frames: [require('../../assets/exercises/pull-up-1.webp'), require('../../assets/exercises/pull-up-2.webp')],
  },
  'chin-up': {
    thumb: require('../../assets/exercises/chin-up.webp'),
    frames: [require('../../assets/exercises/chin-up-1.webp'), require('../../assets/exercises/chin-up-2.webp')],
  },
  'assisted-pull-up': {
    thumb: require('../../assets/exercises/assisted-pull-up.webp'),
    frames: [require('../../assets/exercises/assisted-pull-up-1.webp'), require('../../assets/exercises/assisted-pull-up-2.webp')],
  },
  'weighted-pull-up': {
    thumb: require('../../assets/exercises/weighted-pull-up.webp'),
    frames: [require('../../assets/exercises/weighted-pull-up-1.webp'), require('../../assets/exercises/weighted-pull-up-2.webp')],
  },
  'inverted-row': {
    thumb: require('../../assets/exercises/inverted-row.webp'),
    frames: [require('../../assets/exercises/inverted-row-1.webp'), require('../../assets/exercises/inverted-row-2.webp')],
  },
  'barbell-row': {
    thumb: require('../../assets/exercises/barbell-row.webp'),
    frames: [require('../../assets/exercises/barbell-row-1.webp'), require('../../assets/exercises/barbell-row-2.webp')],
  },
  'pendlay-row': {
    thumb: require('../../assets/exercises/pendlay-row.webp'),
    frames: [require('../../assets/exercises/pendlay-row-1.webp'), require('../../assets/exercises/pendlay-row-2.webp')],
  },
  't-bar-row': {
    thumb: require('../../assets/exercises/t-bar-row.webp'),
    frames: [require('../../assets/exercises/t-bar-row-1.webp'), require('../../assets/exercises/t-bar-row-2.webp')],
  },
  'single-arm-db-row': {
    thumb: require('../../assets/exercises/single-arm-db-row.webp'),
    frames: [require('../../assets/exercises/single-arm-db-row-1.webp'), require('../../assets/exercises/single-arm-db-row-2.webp')],
  },
  'two-arm-db-row': {
    thumb: require('../../assets/exercises/two-arm-db-row.webp'),
    frames: [require('../../assets/exercises/two-arm-db-row-1.webp'), require('../../assets/exercises/two-arm-db-row-2.webp')],
  },
  'chest-supported-row': {
    thumb: require('../../assets/exercises/chest-supported-row.webp'),
    frames: [require('../../assets/exercises/chest-supported-row-1.webp'), require('../../assets/exercises/chest-supported-row-2.webp')],
  },
  'seated-cable-row': {
    thumb: require('../../assets/exercises/seated-cable-row.webp'),
    frames: [require('../../assets/exercises/seated-cable-row-1.webp'), require('../../assets/exercises/seated-cable-row-2.webp')],
  },
  'seated-one-arm-cable-row': {
    thumb: require('../../assets/exercises/seated-one-arm-cable-row.webp'),
    frames: [require('../../assets/exercises/seated-one-arm-cable-row-1.webp'), require('../../assets/exercises/seated-one-arm-cable-row-2.webp')],
  },
  'machine-row': {
    thumb: require('../../assets/exercises/machine-row.webp'),
    frames: [require('../../assets/exercises/machine-row-1.webp'), require('../../assets/exercises/machine-row-2.webp')],
  },
  'reverse-grip-row': {
    thumb: require('../../assets/exercises/reverse-grip-row.webp'),
    frames: [require('../../assets/exercises/reverse-grip-row-1.webp'), require('../../assets/exercises/reverse-grip-row-2.webp')],
  },
  'lat-pulldown': {
    thumb: require('../../assets/exercises/lat-pulldown.webp'),
    frames: [require('../../assets/exercises/lat-pulldown-1.webp'), require('../../assets/exercises/lat-pulldown-2.webp')],
  },
  'close-grip-lat-pulldown': {
    thumb: require('../../assets/exercises/close-grip-lat-pulldown.webp'),
    frames: [require('../../assets/exercises/close-grip-lat-pulldown-1.webp'), require('../../assets/exercises/close-grip-lat-pulldown-2.webp')],
  },
  'wide-grip-lat-pulldown': {
    thumb: require('../../assets/exercises/wide-grip-lat-pulldown.webp'),
    frames: [require('../../assets/exercises/wide-grip-lat-pulldown-1.webp'), require('../../assets/exercises/wide-grip-lat-pulldown-2.webp')],
  },
  'underhand-pulldown': {
    thumb: require('../../assets/exercises/underhand-pulldown.webp'),
    frames: [require('../../assets/exercises/underhand-pulldown-1.webp'), require('../../assets/exercises/underhand-pulldown-2.webp')],
  },
  'v-bar-pulldown': {
    thumb: require('../../assets/exercises/v-bar-pulldown.webp'),
    frames: [require('../../assets/exercises/v-bar-pulldown-1.webp'), require('../../assets/exercises/v-bar-pulldown-2.webp')],
  },
  'straight-arm-pulldown': {
    thumb: require('../../assets/exercises/straight-arm-pulldown.webp'),
    frames: [require('../../assets/exercises/straight-arm-pulldown-1.webp'), require('../../assets/exercises/straight-arm-pulldown-2.webp')],
  },
  'db-pullover': {
    thumb: require('../../assets/exercises/db-pullover.webp'),
    frames: [require('../../assets/exercises/db-pullover-1.webp'), require('../../assets/exercises/db-pullover-2.webp')],
  },
  'barbell-pullover': {
    thumb: require('../../assets/exercises/barbell-pullover.webp'),
    frames: [require('../../assets/exercises/barbell-pullover-1.webp'), require('../../assets/exercises/barbell-pullover-2.webp')],
  },
  'face-pull': {
    thumb: require('../../assets/exercises/face-pull.webp'),
    frames: [require('../../assets/exercises/face-pull-1.webp'), require('../../assets/exercises/face-pull-2.webp')],
  },
  'back-extension': {
    thumb: require('../../assets/exercises/back-extension.webp'),
    frames: [require('../../assets/exercises/back-extension-1.webp'), require('../../assets/exercises/back-extension-2.webp')],
  },
  'rack-pull': {
    thumb: require('../../assets/exercises/rack-pull.webp'),
    frames: [require('../../assets/exercises/rack-pull-1.webp'), require('../../assets/exercises/rack-pull-2.webp')],
  },
  'barbell-shrug': {
    thumb: require('../../assets/exercises/barbell-shrug.webp'),
    frames: [require('../../assets/exercises/barbell-shrug-1.webp'), require('../../assets/exercises/barbell-shrug-2.webp')],
  },
  'db-shrug': {
    thumb: require('../../assets/exercises/db-shrug.webp'),
    frames: [require('../../assets/exercises/db-shrug-1.webp'), require('../../assets/exercises/db-shrug-2.webp')],
  },
  'cable-shrug': {
    thumb: require('../../assets/exercises/cable-shrug.webp'),
    frames: [require('../../assets/exercises/cable-shrug-1.webp'), require('../../assets/exercises/cable-shrug-2.webp')],
  },
  'overhead-press': {
    thumb: require('../../assets/exercises/overhead-press.webp'),
    frames: [require('../../assets/exercises/overhead-press-1.webp'), require('../../assets/exercises/overhead-press-2.webp')],
  },
  'seated-db-shoulder-press': {
    thumb: require('../../assets/exercises/seated-db-shoulder-press.webp'),
    frames: [require('../../assets/exercises/seated-db-shoulder-press-1.webp'), require('../../assets/exercises/seated-db-shoulder-press-2.webp')],
  },
  'seated-barbell-press': {
    thumb: require('../../assets/exercises/seated-barbell-press.webp'),
    frames: [require('../../assets/exercises/seated-barbell-press-1.webp'), require('../../assets/exercises/seated-barbell-press-2.webp')],
  },
  'single-arm-db-shoulder-press': {
    thumb: require('../../assets/exercises/single-arm-db-shoulder-press.webp'),
    frames: [require('../../assets/exercises/single-arm-db-shoulder-press-1.webp'), require('../../assets/exercises/single-arm-db-shoulder-press-2.webp')],
  },
  'arnold-press': {
    thumb: require('../../assets/exercises/arnold-press.webp'),
    frames: [require('../../assets/exercises/arnold-press-1.webp'), require('../../assets/exercises/arnold-press-2.webp')],
  },
  'machine-shoulder-press': {
    thumb: require('../../assets/exercises/machine-shoulder-press.webp'),
    frames: [require('../../assets/exercises/machine-shoulder-press-1.webp'), require('../../assets/exercises/machine-shoulder-press-2.webp')],
  },
  'push-press': {
    thumb: require('../../assets/exercises/push-press.webp'),
    frames: [require('../../assets/exercises/push-press-1.webp'), require('../../assets/exercises/push-press-2.webp')],
  },
  'landmine-press': {
    thumb: require('../../assets/exercises/landmine-press.webp'),
    frames: [require('../../assets/exercises/landmine-press-1.webp'), require('../../assets/exercises/landmine-press-2.webp')],
  },
  'front-raise': {
    thumb: require('../../assets/exercises/front-raise.webp'),
    frames: [require('../../assets/exercises/front-raise-1.webp'), require('../../assets/exercises/front-raise-2.webp')],
  },
  'cable-front-raise': {
    thumb: require('../../assets/exercises/cable-front-raise.webp'),
    frames: [require('../../assets/exercises/cable-front-raise-1.webp'), require('../../assets/exercises/cable-front-raise-2.webp')],
  },
  'lateral-raise': {
    thumb: require('../../assets/exercises/lateral-raise.webp'),
    frames: [require('../../assets/exercises/lateral-raise-1.webp'), require('../../assets/exercises/lateral-raise-2.webp')],
  },
  'cable-lateral-raise': {
    thumb: require('../../assets/exercises/cable-lateral-raise.webp'),
    frames: [require('../../assets/exercises/cable-lateral-raise-1.webp'), require('../../assets/exercises/cable-lateral-raise-2.webp')],
  },
  'machine-lateral-raise': {
    thumb: require('../../assets/exercises/machine-lateral-raise.webp'),
    frames: [require('../../assets/exercises/machine-lateral-raise-1.webp'), require('../../assets/exercises/machine-lateral-raise-2.webp')],
  },
  'upright-row': {
    thumb: require('../../assets/exercises/upright-row.webp'),
    frames: [require('../../assets/exercises/upright-row-1.webp'), require('../../assets/exercises/upright-row-2.webp')],
  },
  'cable-upright-row': {
    thumb: require('../../assets/exercises/cable-upright-row.webp'),
    frames: [require('../../assets/exercises/cable-upright-row-1.webp'), require('../../assets/exercises/cable-upright-row-2.webp')],
  },
  'db-upright-row': {
    thumb: require('../../assets/exercises/db-upright-row.webp'),
    frames: [require('../../assets/exercises/db-upright-row-1.webp'), require('../../assets/exercises/db-upright-row-2.webp')],
  },
  'rear-delt-fly': {
    thumb: require('../../assets/exercises/rear-delt-fly.webp'),
    frames: [require('../../assets/exercises/rear-delt-fly-1.webp'), require('../../assets/exercises/rear-delt-fly-2.webp')],
  },
  'lying-rear-delt-raise': {
    thumb: require('../../assets/exercises/lying-rear-delt-raise.webp'),
    frames: [require('../../assets/exercises/lying-rear-delt-raise-1.webp'), require('../../assets/exercises/lying-rear-delt-raise-2.webp')],
  },
  'reverse-pec-deck': {
    thumb: require('../../assets/exercises/reverse-pec-deck.webp'),
    frames: [require('../../assets/exercises/reverse-pec-deck-1.webp'), require('../../assets/exercises/reverse-pec-deck-2.webp')],
  },
  'cable-rear-delt-fly': {
    thumb: require('../../assets/exercises/cable-rear-delt-fly.webp'),
    frames: [require('../../assets/exercises/cable-rear-delt-fly-1.webp'), require('../../assets/exercises/cable-rear-delt-fly-2.webp')],
  },
  'biceps-curl': {
    thumb: require('../../assets/exercises/biceps-curl.webp'),
    frames: [require('../../assets/exercises/biceps-curl-1.webp'), require('../../assets/exercises/biceps-curl-2.webp')],
  },
  'barbell-curl': {
    thumb: require('../../assets/exercises/barbell-curl.webp'),
    frames: [require('../../assets/exercises/barbell-curl-1.webp'), require('../../assets/exercises/barbell-curl-2.webp')],
  },
  'wide-grip-barbell-curl': {
    thumb: require('../../assets/exercises/wide-grip-barbell-curl.webp'),
    frames: [require('../../assets/exercises/wide-grip-barbell-curl-1.webp'), require('../../assets/exercises/wide-grip-barbell-curl-2.webp')],
  },
  'ez-bar-curl': {
    thumb: require('../../assets/exercises/ez-bar-curl.webp'),
    frames: [require('../../assets/exercises/ez-bar-curl-1.webp'), require('../../assets/exercises/ez-bar-curl-2.webp')],
  },
  'hammer-curl': {
    thumb: require('../../assets/exercises/hammer-curl.webp'),
    frames: [require('../../assets/exercises/hammer-curl-1.webp'), require('../../assets/exercises/hammer-curl-2.webp')],
  },
  'cable-hammer-curl': {
    thumb: require('../../assets/exercises/cable-hammer-curl.webp'),
    frames: [require('../../assets/exercises/cable-hammer-curl-1.webp'), require('../../assets/exercises/cable-hammer-curl-2.webp')],
  },
  'cross-body-hammer-curl': {
    thumb: require('../../assets/exercises/cross-body-hammer-curl.webp'),
    frames: [require('../../assets/exercises/cross-body-hammer-curl-1.webp'), require('../../assets/exercises/cross-body-hammer-curl-2.webp')],
  },
  'incline-db-curl': {
    thumb: require('../../assets/exercises/incline-db-curl.webp'),
    frames: [require('../../assets/exercises/incline-db-curl-1.webp'), require('../../assets/exercises/incline-db-curl-2.webp')],
  },
  'seated-db-curl': {
    thumb: require('../../assets/exercises/seated-db-curl.webp'),
    frames: [require('../../assets/exercises/seated-db-curl-1.webp'), require('../../assets/exercises/seated-db-curl-2.webp')],
  },
  'alternating-db-curl': {
    thumb: require('../../assets/exercises/alternating-db-curl.webp'),
    frames: [require('../../assets/exercises/alternating-db-curl-1.webp'), require('../../assets/exercises/alternating-db-curl-2.webp')],
  },
  'zottman-curl': {
    thumb: require('../../assets/exercises/zottman-curl.webp'),
    frames: [require('../../assets/exercises/zottman-curl-1.webp'), require('../../assets/exercises/zottman-curl-2.webp')],
  },
  'drag-curl': {
    thumb: require('../../assets/exercises/drag-curl.webp'),
    frames: [require('../../assets/exercises/drag-curl-1.webp'), require('../../assets/exercises/drag-curl-2.webp')],
  },
  'preacher-curl': {
    thumb: require('../../assets/exercises/preacher-curl.webp'),
    frames: [require('../../assets/exercises/preacher-curl-1.webp'), require('../../assets/exercises/preacher-curl-2.webp')],
  },
  'cable-preacher-curl': {
    thumb: require('../../assets/exercises/cable-preacher-curl.webp'),
    frames: [require('../../assets/exercises/cable-preacher-curl-1.webp'), require('../../assets/exercises/cable-preacher-curl-2.webp')],
  },
  'machine-preacher-curl': {
    thumb: require('../../assets/exercises/machine-preacher-curl.webp'),
    frames: [require('../../assets/exercises/machine-preacher-curl-1.webp'), require('../../assets/exercises/machine-preacher-curl-2.webp')],
  },
  'concentration-curl': {
    thumb: require('../../assets/exercises/concentration-curl.webp'),
    frames: [require('../../assets/exercises/concentration-curl-1.webp'), require('../../assets/exercises/concentration-curl-2.webp')],
  },
  'cable-curl': {
    thumb: require('../../assets/exercises/cable-curl.webp'),
    frames: [require('../../assets/exercises/cable-curl-1.webp'), require('../../assets/exercises/cable-curl-2.webp')],
  },
  'machine-biceps-curl': {
    thumb: require('../../assets/exercises/machine-biceps-curl.webp'),
    frames: [require('../../assets/exercises/machine-biceps-curl-1.webp'), require('../../assets/exercises/machine-biceps-curl-2.webp')],
  },
  'spider-curl': {
    thumb: require('../../assets/exercises/spider-curl.webp'),
    frames: [require('../../assets/exercises/spider-curl-1.webp'), require('../../assets/exercises/spider-curl-2.webp')],
  },
  'reverse-curl': {
    thumb: require('../../assets/exercises/reverse-curl.webp'),
    frames: [require('../../assets/exercises/reverse-curl-1.webp'), require('../../assets/exercises/reverse-curl-2.webp')],
  },
  'triceps-pushdown': {
    thumb: require('../../assets/exercises/triceps-pushdown.webp'),
    frames: [require('../../assets/exercises/triceps-pushdown-1.webp'), require('../../assets/exercises/triceps-pushdown-2.webp')],
  },
  'rope-pushdown': {
    thumb: require('../../assets/exercises/rope-pushdown.webp'),
    frames: [require('../../assets/exercises/rope-pushdown-1.webp'), require('../../assets/exercises/rope-pushdown-2.webp')],
  },
  'v-bar-pushdown': {
    thumb: require('../../assets/exercises/v-bar-pushdown.webp'),
    frames: [require('../../assets/exercises/v-bar-pushdown-1.webp'), require('../../assets/exercises/v-bar-pushdown-2.webp')],
  },
  'reverse-grip-pushdown': {
    thumb: require('../../assets/exercises/reverse-grip-pushdown.webp'),
    frames: [require('../../assets/exercises/reverse-grip-pushdown-1.webp'), require('../../assets/exercises/reverse-grip-pushdown-2.webp')],
  },
  'single-arm-pushdown': {
    thumb: require('../../assets/exercises/single-arm-pushdown.webp'),
    frames: [require('../../assets/exercises/single-arm-pushdown-1.webp'), require('../../assets/exercises/single-arm-pushdown-2.webp')],
  },
  'skull-crusher': {
    thumb: require('../../assets/exercises/skull-crusher.webp'),
    frames: [require('../../assets/exercises/skull-crusher-1.webp'), require('../../assets/exercises/skull-crusher-2.webp')],
  },
  'ez-skull-crusher': {
    thumb: require('../../assets/exercises/ez-skull-crusher.webp'),
    frames: [require('../../assets/exercises/ez-skull-crusher-1.webp'), require('../../assets/exercises/ez-skull-crusher-2.webp')],
  },
  'db-skull-crusher': {
    thumb: require('../../assets/exercises/db-skull-crusher.webp'),
    frames: [require('../../assets/exercises/db-skull-crusher-1.webp'), require('../../assets/exercises/db-skull-crusher-2.webp')],
  },
  'close-grip-bench-press': {
    thumb: require('../../assets/exercises/close-grip-bench-press.webp'),
    frames: [require('../../assets/exercises/close-grip-bench-press-1.webp'), require('../../assets/exercises/close-grip-bench-press-2.webp')],
  },
  'smith-close-grip-press': {
    thumb: require('../../assets/exercises/smith-close-grip-press.webp'),
    frames: [require('../../assets/exercises/smith-close-grip-press-1.webp'), require('../../assets/exercises/smith-close-grip-press-2.webp')],
  },
  'overhead-cable-extension': {
    thumb: require('../../assets/exercises/overhead-cable-extension.webp'),
    frames: [require('../../assets/exercises/overhead-cable-extension-1.webp'), require('../../assets/exercises/overhead-cable-extension-2.webp')],
  },
  'overhead-db-extension': {
    thumb: require('../../assets/exercises/overhead-db-extension.webp'),
    frames: [require('../../assets/exercises/overhead-db-extension-1.webp'), require('../../assets/exercises/overhead-db-extension-2.webp')],
  },
  'seated-db-triceps-press': {
    thumb: require('../../assets/exercises/seated-db-triceps-press.webp'),
    frames: [require('../../assets/exercises/seated-db-triceps-press-1.webp'), require('../../assets/exercises/seated-db-triceps-press-2.webp')],
  },
  'standing-overhead-barbell-extension': {
    thumb: require('../../assets/exercises/standing-overhead-barbell-extension.webp'),
    frames: [require('../../assets/exercises/standing-overhead-barbell-extension-1.webp'), require('../../assets/exercises/standing-overhead-barbell-extension-2.webp')],
  },
  'triceps-kickback': {
    thumb: require('../../assets/exercises/triceps-kickback.webp'),
    frames: [require('../../assets/exercises/triceps-kickback-1.webp'), require('../../assets/exercises/triceps-kickback-2.webp')],
  },
  'machine-triceps-extension': {
    thumb: require('../../assets/exercises/machine-triceps-extension.webp'),
    frames: [require('../../assets/exercises/machine-triceps-extension-1.webp'), require('../../assets/exercises/machine-triceps-extension-2.webp')],
  },
  'bench-dips': {
    thumb: require('../../assets/exercises/bench-dips.webp'),
    frames: [require('../../assets/exercises/bench-dips-1.webp'), require('../../assets/exercises/bench-dips-2.webp')],
  },
  'dip-machine': {
    thumb: require('../../assets/exercises/dip-machine.webp'),
    frames: [require('../../assets/exercises/dip-machine-1.webp'), require('../../assets/exercises/dip-machine-2.webp')],
  },
  'parallel-bar-dip': {
    thumb: require('../../assets/exercises/parallel-bar-dip.webp'),
    frames: [require('../../assets/exercises/parallel-bar-dip-1.webp'), require('../../assets/exercises/parallel-bar-dip-2.webp')],
  },
  'diamond-push-up': {
    thumb: require('../../assets/exercises/diamond-push-up.webp'),
    frames: [require('../../assets/exercises/diamond-push-up-1.webp'), require('../../assets/exercises/diamond-push-up-2.webp')],
  },
  'squat': {
    thumb: require('../../assets/exercises/squat.webp'),
    frames: [require('../../assets/exercises/squat-1.webp'), require('../../assets/exercises/squat-2.webp')],
  },
  'front-squat': {
    thumb: require('../../assets/exercises/front-squat.webp'),
    frames: [require('../../assets/exercises/front-squat-1.webp'), require('../../assets/exercises/front-squat-2.webp')],
  },
  'smith-squat': {
    thumb: require('../../assets/exercises/smith-squat.webp'),
    frames: [require('../../assets/exercises/smith-squat-1.webp'), require('../../assets/exercises/smith-squat-2.webp')],
  },
  'hack-squat': {
    thumb: require('../../assets/exercises/hack-squat.webp'),
    frames: [require('../../assets/exercises/hack-squat-1.webp'), require('../../assets/exercises/hack-squat-2.webp')],
  },
  'goblet-squat': {
    thumb: require('../../assets/exercises/goblet-squat.webp'),
    frames: [require('../../assets/exercises/goblet-squat-1.webp'), require('../../assets/exercises/goblet-squat-2.webp')],
  },
  'box-squat': {
    thumb: require('../../assets/exercises/box-squat.webp'),
    frames: [require('../../assets/exercises/box-squat-1.webp'), require('../../assets/exercises/box-squat-2.webp')],
  },
  'dumbbell-squat': {
    thumb: require('../../assets/exercises/dumbbell-squat.webp'),
    frames: [require('../../assets/exercises/dumbbell-squat-1.webp'), require('../../assets/exercises/dumbbell-squat-2.webp')],
  },
  'plie-squat': {
    thumb: require('../../assets/exercises/plie-squat.webp'),
    frames: [require('../../assets/exercises/plie-squat-1.webp'), require('../../assets/exercises/plie-squat-2.webp')],
  },
  'sissy-squat': {
    thumb: require('../../assets/exercises/sissy-squat.webp'),
    frames: [require('../../assets/exercises/sissy-squat-1.webp'), require('../../assets/exercises/sissy-squat-2.webp')],
  },
  'leg-press': {
    thumb: require('../../assets/exercises/leg-press.webp'),
    frames: [require('../../assets/exercises/leg-press-1.webp'), require('../../assets/exercises/leg-press-2.webp')],
  },
  'narrow-stance-leg-press': {
    thumb: require('../../assets/exercises/narrow-stance-leg-press.webp'),
    frames: [require('../../assets/exercises/narrow-stance-leg-press-1.webp'), require('../../assets/exercises/narrow-stance-leg-press-2.webp')],
  },
  'leg-extension': {
    thumb: require('../../assets/exercises/leg-extension.webp'),
    frames: [require('../../assets/exercises/leg-extension-1.webp'), require('../../assets/exercises/leg-extension-2.webp')],
  },
  'lunges': {
    thumb: require('../../assets/exercises/lunges.webp'),
    frames: [require('../../assets/exercises/lunges-1.webp'), require('../../assets/exercises/lunges-2.webp')],
  },
  'walking-lunges': {
    thumb: require('../../assets/exercises/walking-lunges.webp'),
    frames: [require('../../assets/exercises/walking-lunges-1.webp'), require('../../assets/exercises/walking-lunges-2.webp')],
  },
  'reverse-lunge': {
    thumb: require('../../assets/exercises/reverse-lunge.webp'),
    frames: [require('../../assets/exercises/reverse-lunge-1.webp'), require('../../assets/exercises/reverse-lunge-2.webp')],
  },
  'barbell-lunge': {
    thumb: require('../../assets/exercises/barbell-lunge.webp'),
    frames: [require('../../assets/exercises/barbell-lunge-1.webp'), require('../../assets/exercises/barbell-lunge-2.webp')],
  },
  'bulgarian-split-squat': {
    thumb: require('../../assets/exercises/bulgarian-split-squat.webp'),
    frames: [require('../../assets/exercises/bulgarian-split-squat-1.webp'), require('../../assets/exercises/bulgarian-split-squat-2.webp')],
  },
  'step-up': {
    thumb: require('../../assets/exercises/step-up.webp'),
    frames: [require('../../assets/exercises/step-up-1.webp'), require('../../assets/exercises/step-up-2.webp')],
  },
  'barbell-step-up': {
    thumb: require('../../assets/exercises/barbell-step-up.webp'),
    frames: [require('../../assets/exercises/barbell-step-up-1.webp'), require('../../assets/exercises/barbell-step-up-2.webp')],
  },
  'romanian-deadlift': {
    thumb: require('../../assets/exercises/romanian-deadlift.webp'),
    frames: [require('../../assets/exercises/romanian-deadlift-1.webp'), require('../../assets/exercises/romanian-deadlift-2.webp')],
  },
  'db-romanian-deadlift': {
    thumb: require('../../assets/exercises/db-romanian-deadlift.webp'),
    frames: [require('../../assets/exercises/db-romanian-deadlift-1.webp'), require('../../assets/exercises/db-romanian-deadlift-2.webp')],
  },
  'stiff-leg-deadlift': {
    thumb: require('../../assets/exercises/stiff-leg-deadlift.webp'),
    frames: [require('../../assets/exercises/stiff-leg-deadlift-1.webp'), require('../../assets/exercises/stiff-leg-deadlift-2.webp')],
  },
  'smith-stiff-leg-deadlift': {
    thumb: require('../../assets/exercises/smith-stiff-leg-deadlift.webp'),
    frames: [require('../../assets/exercises/smith-stiff-leg-deadlift-1.webp'), require('../../assets/exercises/smith-stiff-leg-deadlift-2.webp')],
  },
  'single-leg-rdl': {
    thumb: require('../../assets/exercises/single-leg-rdl.webp'),
    frames: [require('../../assets/exercises/single-leg-rdl-1.webp'), require('../../assets/exercises/single-leg-rdl-2.webp')],
  },
  'leg-curl': {
    thumb: require('../../assets/exercises/leg-curl.webp'),
    frames: [require('../../assets/exercises/leg-curl-1.webp'), require('../../assets/exercises/leg-curl-2.webp')],
  },
  'seated-leg-curl': {
    thumb: require('../../assets/exercises/seated-leg-curl.webp'),
    frames: [require('../../assets/exercises/seated-leg-curl-1.webp'), require('../../assets/exercises/seated-leg-curl-2.webp')],
  },
  'standing-leg-curl': {
    thumb: require('../../assets/exercises/standing-leg-curl.webp'),
    frames: [require('../../assets/exercises/standing-leg-curl-1.webp'), require('../../assets/exercises/standing-leg-curl-2.webp')],
  },
  'good-morning': {
    thumb: require('../../assets/exercises/good-morning.webp'),
    frames: [require('../../assets/exercises/good-morning-1.webp'), require('../../assets/exercises/good-morning-2.webp')],
  },
  'nordic-curl': {
    thumb: require('../../assets/exercises/nordic-curl.webp'),
    frames: [require('../../assets/exercises/nordic-curl-1.webp'), require('../../assets/exercises/nordic-curl-2.webp')],
  },
  'hip-thrust': {
    thumb: require('../../assets/exercises/hip-thrust.webp'),
    frames: [require('../../assets/exercises/hip-thrust-1.webp'), require('../../assets/exercises/hip-thrust-2.webp')],
  },
  'glute-bridge': {
    thumb: require('../../assets/exercises/glute-bridge.webp'),
    frames: [require('../../assets/exercises/glute-bridge-1.webp'), require('../../assets/exercises/glute-bridge-2.webp')],
  },
  'barbell-glute-bridge': {
    thumb: require('../../assets/exercises/barbell-glute-bridge.webp'),
    frames: [require('../../assets/exercises/barbell-glute-bridge-1.webp'), require('../../assets/exercises/barbell-glute-bridge-2.webp')],
  },
  'single-leg-glute-bridge': {
    thumb: require('../../assets/exercises/single-leg-glute-bridge.webp'),
    frames: [require('../../assets/exercises/single-leg-glute-bridge-1.webp'), require('../../assets/exercises/single-leg-glute-bridge-2.webp')],
  },
  'reverse-hyperextension': {
    thumb: require('../../assets/exercises/reverse-hyperextension.webp'),
    frames: [require('../../assets/exercises/reverse-hyperextension-1.webp'), require('../../assets/exercises/reverse-hyperextension-2.webp')],
  },
  'sumo-deadlift': {
    thumb: require('../../assets/exercises/sumo-deadlift.webp'),
    frames: [require('../../assets/exercises/sumo-deadlift-1.webp'), require('../../assets/exercises/sumo-deadlift-2.webp')],
  },
  'cable-kickback': {
    thumb: require('../../assets/exercises/cable-kickback.webp'),
    frames: [require('../../assets/exercises/cable-kickback-1.webp'), require('../../assets/exercises/cable-kickback-2.webp')],
  },
  'glute-kickback': {
    thumb: require('../../assets/exercises/glute-kickback.webp'),
    frames: [require('../../assets/exercises/glute-kickback-1.webp'), require('../../assets/exercises/glute-kickback-2.webp')],
  },
  'cable-pull-through': {
    thumb: require('../../assets/exercises/cable-pull-through.webp'),
    frames: [require('../../assets/exercises/cable-pull-through-1.webp'), require('../../assets/exercises/cable-pull-through-2.webp')],
  },
  'hip-abduction-machine': {
    thumb: require('../../assets/exercises/hip-abduction-machine.webp'),
    frames: [require('../../assets/exercises/hip-abduction-machine-1.webp'), require('../../assets/exercises/hip-abduction-machine-2.webp')],
  },
  'standing-calf': {
    thumb: require('../../assets/exercises/standing-calf.webp'),
    frames: [require('../../assets/exercises/standing-calf-1.webp'), require('../../assets/exercises/standing-calf-2.webp')],
  },
  'seated-calf-raise': {
    thumb: require('../../assets/exercises/seated-calf-raise.webp'),
    frames: [require('../../assets/exercises/seated-calf-raise-1.webp'), require('../../assets/exercises/seated-calf-raise-2.webp')],
  },
  'calf-press': {
    thumb: require('../../assets/exercises/calf-press.webp'),
    frames: [require('../../assets/exercises/calf-press-1.webp'), require('../../assets/exercises/calf-press-2.webp')],
  },
  'single-leg-calf-raise': {
    thumb: require('../../assets/exercises/single-leg-calf-raise.webp'),
    frames: [require('../../assets/exercises/single-leg-calf-raise-1.webp'), require('../../assets/exercises/single-leg-calf-raise-2.webp')],
  },
  'donkey-calf-raise': {
    thumb: require('../../assets/exercises/donkey-calf-raise.webp'),
    frames: [require('../../assets/exercises/donkey-calf-raise-1.webp'), require('../../assets/exercises/donkey-calf-raise-2.webp')],
  },
  'plank': {
    thumb: require('../../assets/exercises/plank.webp'),
    frames: [require('../../assets/exercises/plank-1.webp')],
  },
  'side-plank': {
    thumb: require('../../assets/exercises/side-plank.webp'),
    frames: [require('../../assets/exercises/side-plank-1.webp')],
  },
  'hanging-leg-raise': {
    thumb: require('../../assets/exercises/hanging-leg-raise.webp'),
    frames: [require('../../assets/exercises/hanging-leg-raise-1.webp'), require('../../assets/exercises/hanging-leg-raise-2.webp')],
  },
  'captains-chair-leg-raise': {
    thumb: require('../../assets/exercises/captains-chair-leg-raise.webp'),
    frames: [require('../../assets/exercises/captains-chair-leg-raise-1.webp'), require('../../assets/exercises/captains-chair-leg-raise-2.webp')],
  },
  'lying-leg-raise': {
    thumb: require('../../assets/exercises/lying-leg-raise.webp'),
    frames: [require('../../assets/exercises/lying-leg-raise-1.webp'), require('../../assets/exercises/lying-leg-raise-2.webp')],
  },
  'crunch': {
    thumb: require('../../assets/exercises/crunch.webp'),
    frames: [require('../../assets/exercises/crunch-1.webp'), require('../../assets/exercises/crunch-2.webp')],
  },
  'bicycle-crunch': {
    thumb: require('../../assets/exercises/bicycle-crunch.webp'),
    frames: [require('../../assets/exercises/bicycle-crunch-1.webp'), require('../../assets/exercises/bicycle-crunch-2.webp')],
  },
  'reverse-crunch': {
    thumb: require('../../assets/exercises/reverse-crunch.webp'),
    frames: [require('../../assets/exercises/reverse-crunch-1.webp'), require('../../assets/exercises/reverse-crunch-2.webp')],
  },
  'oblique-crunch': {
    thumb: require('../../assets/exercises/oblique-crunch.webp'),
    frames: [require('../../assets/exercises/oblique-crunch-1.webp'), require('../../assets/exercises/oblique-crunch-2.webp')],
  },
  'decline-sit-up': {
    thumb: require('../../assets/exercises/decline-sit-up.webp'),
    frames: [require('../../assets/exercises/decline-sit-up-1.webp'), require('../../assets/exercises/decline-sit-up-2.webp')],
  },
  'cable-crunch': {
    thumb: require('../../assets/exercises/cable-crunch.webp'),
    frames: [require('../../assets/exercises/cable-crunch-1.webp'), require('../../assets/exercises/cable-crunch-2.webp')],
  },
  'russian-twist': {
    thumb: require('../../assets/exercises/russian-twist.webp'),
    frames: [require('../../assets/exercises/russian-twist-1.webp'), require('../../assets/exercises/russian-twist-2.webp')],
  },
  'mountain-climbers': {
    thumb: require('../../assets/exercises/mountain-climbers.webp'),
    frames: [require('../../assets/exercises/mountain-climbers-1.webp'), require('../../assets/exercises/mountain-climbers-2.webp')],
  },
  'dead-bug': {
    thumb: require('../../assets/exercises/dead-bug.webp'),
    frames: [require('../../assets/exercises/dead-bug-1.webp'), require('../../assets/exercises/dead-bug-2.webp')],
  },
  'ab-wheel': {
    thumb: require('../../assets/exercises/ab-wheel.webp'),
    frames: [require('../../assets/exercises/ab-wheel-1.webp'), require('../../assets/exercises/ab-wheel-2.webp')],
  },
  'pallof-press': {
    thumb: require('../../assets/exercises/pallof-press.webp'),
    frames: [require('../../assets/exercises/pallof-press-1.webp'), require('../../assets/exercises/pallof-press-2.webp')],
  },
  'cable-woodchopper': {
    thumb: require('../../assets/exercises/cable-woodchopper.webp'),
    frames: [require('../../assets/exercises/cable-woodchopper-1.webp'), require('../../assets/exercises/cable-woodchopper-2.webp')],
  },
  'weighted-side-bend': {
    thumb: require('../../assets/exercises/weighted-side-bend.webp'),
    frames: [require('../../assets/exercises/weighted-side-bend-1.webp'), require('../../assets/exercises/weighted-side-bend-2.webp')],
  },
  'v-up': {
    thumb: require('../../assets/exercises/v-up.webp'),
    frames: [require('../../assets/exercises/v-up-1.webp'), require('../../assets/exercises/v-up-2.webp')],
  },
  'deadlift': {
    thumb: require('../../assets/exercises/deadlift.webp'),
    frames: [require('../../assets/exercises/deadlift-1.webp'), require('../../assets/exercises/deadlift-2.webp')],
  },
  'trap-bar-deadlift': {
    thumb: require('../../assets/exercises/trap-bar-deadlift.webp'),
    frames: [require('../../assets/exercises/trap-bar-deadlift-1.webp'), require('../../assets/exercises/trap-bar-deadlift-2.webp')],
  },
  'kettlebell-swing': {
    thumb: require('../../assets/exercises/kettlebell-swing.webp'),
    frames: [require('../../assets/exercises/kettlebell-swing-1.webp'), require('../../assets/exercises/kettlebell-swing-2.webp')],
  },
  'farmers-walk': {
    thumb: require('../../assets/exercises/farmers-walk.webp'),
    frames: [require('../../assets/exercises/farmers-walk-1.webp'), require('../../assets/exercises/farmers-walk-2.webp')],
  },
  'burpee': {
    thumb: require('../../assets/exercises/burpee.webp'),
    frames: [require('../../assets/exercises/burpee-1.webp'), require('../../assets/exercises/burpee-2.webp')],
  },
};

/** Miniatura del ejercicio, o `undefined` si no hay dibujo. */
export function exerciseImage(id: string): number | undefined {
  return EXERCISE_ART[id]?.thumb;
}

/** Posiciones que explican el movimiento, o `undefined` si no hay dibujo. */
export function exerciseFrames(id: string): readonly number[] | undefined {
  return EXERCISE_ART[id]?.frames;
}
