import type { Destination } from './model';
import { addDays, today } from './dates';
export interface Weather {
  days: { date: string; high: number; low: number; rain: number; code: number }[];
  fetchedAt: string;
}
export async function fetchWeather(d: Destination, start: string, end: string): Promise<Weather> {
  if (start > addDays(today(), 15) || end < today())
    throw new Error('Forecasts become available within 16 days of departure.');
  const key = `awaywell-weather-${d.lat}-${d.lon}-${start}-${end}`;
  try {
    const c = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (c && Date.now() - Date.parse(c.fetchedAt) < 1800000) return c;
  } catch {
    /* optional cache */
  }
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: String(d.lat),
    longitude: String(d.lon),
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code',
    timezone: 'auto',
    forecast_days: '16',
  }).toString();
  const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error('Weather is temporarily unavailable. Try again later.');
  const data = await r.json();
  if (!data.daily?.time) throw new Error('Weather data could not be read.');
  const w: Weather = {
    days: data.daily.time
      .map((date: string, i: number) => ({
        date,
        high: data.daily.temperature_2m_max[i],
        low: data.daily.temperature_2m_min[i],
        rain: data.daily.precipitation_probability_max[i] ?? 0,
        code: data.daily.weather_code[i],
      }))
      .filter(
        (day: Weather['days'][number]) =>
          day.date >= start &&
          day.date <= end &&
          Number.isFinite(day.high) &&
          Number.isFinite(day.low),
      ),
    fetchedAt: new Date().toISOString(),
  };
  try {
    sessionStorage.setItem(key, JSON.stringify(w));
  } catch {
    /* cache is optional */
  }
  return w;
}
export const weatherLabel = (code: number) =>
  code === 0
    ? 'Clear'
    : code <= 3
      ? 'Cloudy'
      : code <= 48
        ? 'Fog'
        : code <= 67
          ? 'Rain'
          : code <= 77
            ? 'Snow'
            : code <= 82
              ? 'Showers'
              : code <= 86
                ? 'Snow showers'
                : 'Thunderstorms';
