import * as Notifications from 'expo-notifications';

import { cancelRestEnd, scheduleRestEnd } from '@/lib/restNotification';
import { adjustRest, formatRest, restClock, resolveRest, spokenRest, validRestTimer } from '@/lib/restTimer';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  scheduleNotificationAsync: jest.fn(async () => 'rest-end'),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  dismissNotificationAsync: jest.fn(async () => undefined),
  SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval' },
  AndroidImportance: { HIGH: 6 },
}));

const mocked = jest.mocked(Notifications);

describe('descanso por ejercicio', () => {
  it('solo acepta tiempos con sentido; lo demás es sin tiempo', () => {
    expect([90, 5, 3600, 0].map(validRestTimer)).toEqual([90, 5, 3600, 0]);
    expect([-1, 4, 3601, 90.5, '90', null, undefined].map(validRestTimer)).toEqual(
      Array(7).fill(undefined),
    );
  });

  it('sin tiempo propio usa el estándar, y 0 lo apaga', () => {
    expect(resolveRest(undefined, 90)).toBe(90);
    expect(resolveRest(120, 90)).toBe(120);
    expect(resolveRest(0, 90)).toBeUndefined();
    expect(resolveRest(undefined, 0)).toBeUndefined();
    expect(resolveRest(60, 0)).toBe(60);
  });

  it('se lee y se dice bien', () => {
    expect([30, 60, 90, 605].map(formatRest)).toEqual(['0:30', '1:00', '1:30', '10:05']);
    expect([30, 60, 150].map(spokenRest)).toEqual([
      '30 segundos', '1 minuto', '2 minutos y 30 segundos',
    ]);
  });

  it('el reloj baja, avisa al llegar a cero y sin tiempo elegido sube', () => {
    expect(restClock(4, 90)).toEqual({ label: 'Descanso', value: '1:26' });
    expect(restClock(90, 90)).toEqual({ label: 'Descanso listo', value: '+0:00' });
    expect(restClock(65)).toEqual({ label: 'Descanso', value: '1:05' });
  });

  it('con el descanso terminado, sumar da tiempo desde ahora y restar no hace nada', () => {
    expect(adjustRest(90, 15, 200)).toBe(215);
    expect(adjustRest(90, 15, 90)).toBe(105);
    expect(adjustRest(90, -15, 200)).toBe(90);
  });

  it('restar tiempo no baja de lo ya descansado', () => {
    expect(adjustRest(90, 15, 10)).toBe(105);
    expect(adjustRest(90, -15, 10)).toBe(75);
    expect(adjustRest(90, -15, 80)).toBe(80);
  });
});

describe('aviso de fin del descanso', () => {
  beforeEach(() => jest.clearAllMocks());

  it('programa el aviso para cuando termina', async () => {
    await scheduleRestEnd(Date.now() + 90_000, 'Sentadilla, serie 2 de 4');
    expect(mocked.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: 'rest-end',
        trigger: expect.objectContaining({ seconds: 90 }),
      }),
    );
  });

  it('empezar la serie antes de responder al permiso no deja un aviso suelto', async () => {
    let answer!: (value: { granted: boolean }) => void;
    mocked.getPermissionsAsync.mockResolvedValueOnce({ granted: false, canAskAgain: true } as never);
    mocked.requestPermissionsAsync.mockReturnValueOnce(
      new Promise((resolve) => { answer = resolve; }) as never,
    );
    const scheduled = scheduleRestEnd(Date.now() + 90_000, 'x');
    await new Promise(process.nextTick);
    const cancelled = cancelRestEnd();
    answer({ granted: true });
    await Promise.all([scheduled, cancelled]);
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('sin permiso no insiste ni falla', async () => {
    mocked.getPermissionsAsync.mockResolvedValueOnce({ granted: false, canAskAgain: false } as never);
    await scheduleRestEnd(Date.now() + 90_000, 'x');
    expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});
