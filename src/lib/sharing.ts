import LZString from 'lz-string';
import { tripSchema, uid, storeSchema } from './model';
import type { Trip } from './model';
export function publicSnapshot(t: Trip): Trip {
  return {
    ...t,
    id: uid(),
    notes: '',
    offers: [],
    expenses: [],
    packing: [],
    tasks: [],
    budget: 0,
    demo: false,
    airport: '',
    terminal: '',
    departureTime: '',
    search: undefined,
    activities: t.activities.map((a) => ({ ...a, notes: '', done: false })),
  };
}
export function encodeTrip(t: Trip) {
  const encoded = LZString.compressToEncodedURIComponent(JSON.stringify(publicSnapshot(t)));
  if (encoded.length > 20000)
    throw new Error('This trip is too large for a link. Export a backup instead.');
  return `${location.origin}${location.pathname}#share=${encoded}`;
}
export function decodeTrip(raw: string): Trip {
  if (raw.length > 20000) throw new Error('This shared link is too large.');
  const decompressed = LZString.decompressFromEncodedURIComponent(raw);
  if (!decompressed || decompressed.length > 500000)
    throw new Error('This shared trip could not be read.');
  const result = tripSchema.safeParse(JSON.parse(decompressed));
  if (!result.success)
    throw new Error('This shared trip is invalid or uses an unsupported format.');
  return result.data;
}
export function parseBackup(raw: string) {
  if (raw.length > 10000000) throw new Error('Backup is too large (10 MB maximum).');
  const result = storeSchema.safeParse(JSON.parse(raw));
  if (!result.success)
    throw new Error('This is not a valid Awaywell backup. Your existing trips are unchanged.');
  return result.data;
}
export function downloadFile(name: string, content: string, type = 'application/json') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
