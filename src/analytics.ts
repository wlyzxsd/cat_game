type AnalyticsParams = Record<
  string,
  string | number | boolean
>;

type MetrikaFunction = (
  counterId: number,
  method: 'reachGoal',
  goal: string,
  params: AnalyticsParams
) => void;

declare global {
  interface Window {
    ym?: MetrikaFunction;
  }
}

const COUNTER_ID = 115054084;
const GAME_VERSION = '1.0.0';

export function track(
  event: string,
  params: AnalyticsParams = {}
): void {
  const data = {
    ...params,
    game_version: GAME_VERSION,
  };

  if (import.meta.env.DEV) {
    console.log('[analytics]', event, data);
  }

  const ym = window.ym;

  if (typeof ym === 'function') {
    try {
      ym(COUNTER_ID, 'reachGoal', event, data);
    } catch (error) {
      console.warn('[analytics] Ошибка отправки события:', error);
    }
  }
}
