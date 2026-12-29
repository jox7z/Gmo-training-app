import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const ID = 'rest-end';
const CHANNEL = 'rest';

let version = 0;
let asked = false;
let queue: Promise<void> = Promise.resolve();

// Con la app abierta ya se ve el reloj: suena, pero no tapa la pantalla.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function canNotify(): Promise<boolean> {
  if (Platform.OS === 'android') {
    // Android 13 solo pregunta si ya existe un canal.
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Fin del descanso',
      // El enum existe; el analizador no sigue los `export *` del paquete.
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  // Una sola pregunta por apertura: Android deja insistir tras el primer rechazo.
  if (current.granted || !current.canAskAgain || asked) return current.granted;
  asked = true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

function enqueue(task: () => Promise<void>) {
  queue = queue.then(task).catch((error) => {
    // Sin aviso, el reloj de la pantalla sigue funcionando.
    console.warn('[Descanso] No se pudo programar el aviso.', error);
  });
  return queue;
}

/** Avisa cuando termine el descanso, también con el teléfono bloqueado. Sustituye al anterior. */
export function scheduleRestEnd(endAt: number, body: string): Promise<void> {
  if (Platform.OS === 'web') return Promise.resolve();
  const mine = ++version;
  return enqueue(async () => {
    if (mine !== version || !(await canNotify())) return;
    // Mientras se respondía al permiso pudo acabar el descanso o empezar otra serie.
    const seconds = Math.round((endAt - Date.now()) / 1000);
    if (mine !== version || seconds < 1) return;
    await Notifications.scheduleNotificationAsync({
      identifier: ID,
      content: { title: 'Descanso listo', body, sound: 'default' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        channelId: CHANNEL,
      },
    });
  });
}

export function cancelRestEnd(): Promise<void> {
  if (Platform.OS === 'web') return Promise.resolve();
  version += 1;
  return enqueue(async () => {
    await Notifications.cancelScheduledNotificationAsync(ID);
    await Notifications.dismissNotificationAsync(ID);
  });
}
