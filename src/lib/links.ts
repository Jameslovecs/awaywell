import type { Trip } from './model';
export const mapsLink = (q: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
export const searchLink = (q: string) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;
export function flightLinks(t: Trip, start = t.start, end = t.end) {
  const query = `Flights from ${t.origin} to ${t.destination.name} ${t.destination.airport} departing ${start} returning ${end} ${t.travelers} adults`;
  const valid = /^[A-Z]{3}$/.test(t.origin) && /^[A-Z]{3}$/.test(t.destination.airport);
  return [
    {
      name: 'Google Flights',
      url: `https://www.google.com/travel/flights?q=${encodeURIComponent(query)}`,
      detail: 'Explore routes & flexible dates',
    },
    {
      name: 'KAYAK',
      url: valid
        ? `https://www.kayak.com/flights/${t.origin}-${t.destination.airport}/${start}/${end}/${t.travelers}adults?sort=bestflight_a`
        : searchLink(query + ' KAYAK'),
      detail: 'Compare booking providers',
    },
    {
      name: 'Skyscanner',
      url:
        'https://www.skyscanner.com/transport/flights/' +
        (valid
          ? `${t.origin.toLowerCase()}/${t.destination.airport.toLowerCase()}/${start.slice(2).replaceAll('-', '')}/${end.slice(2).replaceAll('-', '')}/?adults=${t.travelers}&adultsv2=${t.travelers}&cabinclass=economy&rtn=1`
          : ''),
      detail: 'Check another comparison',
    },
  ];
}
export function stayLinks(t: Trip, area = '') {
  const destination = [area, t.destination.name, t.destination.country].filter(Boolean).join(', ');
  const params = new URLSearchParams({
    ss: destination,
    checkin: t.start,
    checkout: t.end,
    group_adults: String(t.travelers),
    no_rooms: String(t.rooms),
    group_children: '0',
  });
  return [
    {
      name: 'Booking.com',
      url: `https://www.booking.com/searchresults.html?${params}`,
      detail: 'Search your dates & room count',
    },
    {
      name: 'Google Hotels',
      url: `https://www.google.com/travel/hotels?q=${encodeURIComponent(`Hotels in ${destination} ${t.start} to ${t.end} ${t.travelers} adults ${t.rooms} rooms`)}`,
      detail: 'Compare rates across providers',
    },
    {
      name: 'Search direct',
      url: searchLink(`${destination} hotels official website ${t.start}`),
      detail: 'Check member rates & terms',
    },
  ];
}
