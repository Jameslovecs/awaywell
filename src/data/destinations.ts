import type { Activity, Destination } from '../lib/model';
export interface Guide {
  neighborhoods: { name: string; bestFor: string; caveat: string }[];
  activities: { title: string; area: string; category: Activity['category'] }[];
  transport: string;
  sources: string[];
}
export const destinations: Destination[] = [
  {
    id: 'lisbon',
    name: 'Lisbon',
    country: 'Portugal',
    airport: 'LIS',
    lat: 38.7223,
    lon: -9.1393,
    timezone: 'Europe/Lisbon',
    currency: 'EUR',
    image: 'lisbon',
    tagline: 'Slow mornings. Golden evenings.',
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    country: 'Japan',
    airport: 'HND',
    lat: 35.6762,
    lon: 139.6503,
    timezone: 'Asia/Tokyo',
    currency: 'JPY',
    image: 'tokyo',
    tagline: 'A different discovery on every street.',
  },
  {
    id: 'paris',
    name: 'Paris',
    country: 'France',
    airport: 'CDG',
    lat: 48.8566,
    lon: 2.3522,
    timezone: 'Europe/Paris',
    currency: 'EUR',
    image: 'paris',
    tagline: 'Leave a little room for wandering.',
  },
  {
    id: 'mexico-city',
    name: 'Mexico City',
    country: 'Mexico',
    airport: 'MEX',
    lat: 19.4326,
    lon: -99.1332,
    timezone: 'America/Mexico_City',
    currency: 'MXN',
    image: 'mexico',
    tagline: 'Art, flavor, and neighborhood days.',
  },
  {
    id: 'barcelona',
    name: 'Barcelona',
    country: 'Spain',
    airport: 'BCN',
    lat: 41.3874,
    lon: 2.1686,
    timezone: 'Europe/Madrid',
    currency: 'EUR',
    image: 'barcelona',
    tagline: 'City energy. A sea breeze.',
  },
  {
    id: 'new-york',
    name: 'New York',
    country: 'United States',
    airport: 'JFK',
    lat: 40.7128,
    lon: -74.006,
    timezone: 'America/New_York',
    currency: 'USD',
    image: 'newyork',
    tagline: 'Find your own New York.',
  },
  {
    id: 'vancouver',
    name: 'Vancouver',
    country: 'Canada',
    airport: 'YVR',
    lat: 49.2827,
    lon: -123.1207,
    timezone: 'America/Vancouver',
    currency: 'CAD',
    image: 'vancouver',
    tagline: 'Room to breathe, close to everything.',
  },
  {
    id: 'london',
    name: 'London',
    country: 'United Kingdom',
    airport: 'LHR',
    lat: 51.5074,
    lon: -0.1278,
    timezone: 'Europe/London',
    currency: 'GBP',
    image: 'london',
    tagline: 'A collection of little worlds.',
  },
];
const neighborhood = (name: string, bestFor: string, caveat: string) => ({ name, bestFor, caveat });
const activity = (title: string, area: string, category: Activity['category']) => ({
  title,
  area,
  category,
});
export const guides: Record<string, Guide> = {
  lisbon: {
    neighborhoods: [
      neighborhood(
        'Baixa',
        'A central first visit and riverside walks',
        'Check the exact street and room noise.',
      ),
      neighborhood(
        'Chiado',
        'Bookshops, cafés and an easy city base',
        'Routes to neighboring districts can involve hills.',
      ),
      neighborhood(
        'Alfama',
        'Historic lanes and an evening of fado',
        'Steep streets and steps can complicate luggage access.',
      ),
    ],
    activities: [
      activity('Explore Alfama and its viewpoints', 'Alfama', 'culture'),
      activity('Try a pastel de nata', 'Belém', 'food'),
      activity('Walk the Tagus waterfront', 'Belém', 'outdoors'),
      activity('Find a Portuguese cooking workshop', 'Central Lisbon', 'learning'),
      activity('Join a small-group neighborhood walk', 'Baixa', 'social'),
      activity('Browse the bookshops of Chiado', 'Chiado', 'culture'),
    ],
    transport:
      'Start with walking and public transport for a city stay. Compare a car for excursions; check hills and luggage access when choosing accommodation.',
    sources: [
      'https://www.visitlisboa.com/en/p/historic-neighbourhoods',
      'https://www.visitlisboa.com/en/regions/belem',
    ],
  },
  tokyo: {
    neighborhoods: [
      neighborhood(
        'Shinjuku',
        'Rail connections, restaurants and evenings out',
        'Choose the station exit carefully; the station area is extensive.',
      ),
      neighborhood(
        'Asakusa',
        'Temple streets and traditional atmosphere',
        "Allow travel time to the city's west side.",
      ),
      neighborhood(
        'Ginza',
        'Shopping, galleries and a central base',
        'Check walking distance to the rail line you need.',
      ),
    ],
    activities: [
      activity('Explore Senso-ji and its surrounding streets', 'Asakusa', 'culture'),
      activity('Try a neighborhood noodle lunch', 'Shinjuku', 'food'),
      activity('Stroll beside the Sumida River', 'Asakusa', 'outdoors'),
      activity('Find a Japanese cooking class', 'Central Tokyo', 'learning'),
      activity('Join a hosted neighborhood food walk', 'Shinjuku', 'social'),
    ],
    transport:
      'Build each day around nearby neighborhoods and use rail between them. For an urban itinerary, compare transit before considering a rental car.',
    sources: [
      'https://www.gotokyo.org/en/destinations/eastern-tokyo/asakusa/index.html',
      'https://www.gotokyo.org/en/destinations/western-tokyo/index.html',
    ],
  },
  paris: {
    neighborhoods: [
      neighborhood(
        'Le Marais',
        'Historic streets, galleries and independent shops',
        'Ask about stairs and lifts in older properties.',
      ),
      neighborhood(
        'Saint-Germain-des-Prés',
        'Cafés and exploring the Left Bank',
        'Compare room size as well as nightly price.',
      ),
      neighborhood(
        'Montmartre',
        'Hilltop walks and neighborhood character',
        'Check the uphill route from your station.',
      ),
    ],
    activities: [
      activity('Explore the Marais and Place des Vosges', 'Le Marais', 'culture'),
      activity('Make time for a bakery breakfast', 'Saint-Germain-des-Prés', 'food'),
      activity('Walk along the Seine', 'Central Paris', 'outdoors'),
      activity('Find a French pastry workshop', 'Central Paris', 'learning'),
      activity('Join a small-group architecture walk', 'Le Marais', 'social'),
    ],
    transport:
      'Group sights by neighborhood and combine walking with public transport. Check accessibility for the stations on your route.',
    sources: [
      'https://parisjetaime.com/eng/article/exploring-the-marais-a1070',
      'https://parisjetaime.com/eng/article/where-to-stay-in-paris-guide-and-directory-of-accommodation-by-neighbourhood-and-arrondissement-a1964',
    ],
  },
  'mexico-city': {
    neighborhoods: [
      neighborhood(
        'Roma',
        'Cafés, galleries and food-focused days',
        'Check street noise and travel time to sights further away.',
      ),
      neighborhood(
        'Condesa',
        'Parks, relaxed walks and a neighborhood base',
        'Distant attractions will still need transport.',
      ),
      neighborhood(
        'Polanco',
        'Dining and a base near Chapultepec',
        'Compare accommodation cost and transit connections.',
      ),
    ],
    activities: [
      activity("Explore Chapultepec's cultural sights", 'Chapultepec', 'culture'),
      activity('Browse Mercado Medellín', 'Roma Sur', 'food'),
      activity('Walk around Parque México', 'Condesa', 'outdoors'),
      activity('Find a Mexican cooking class', 'Roma', 'learning'),
      activity('Join a hosted neighborhood food walk', 'Roma', 'social'),
    ],
    transport:
      "Keep each day's stops close together. Compare public transport and booked rides before renting a car; leave generous time for cross-city journeys.",
    sources: [
      'https://mexicocity.cdmx.gob.mx/category/barrios-imperdibles/',
      'https://mexicocity.cdmx.gob.mx/map/?lang=en',
    ],
  },
  barcelona: {
    neighborhoods: [
      neighborhood(
        'Eixample',
        'Architecture and a practical city base',
        'The district is large; pick a specific station and street.',
      ),
      neighborhood(
        'El Born',
        'Old-town wandering and cultural stops',
        'Check access and evening noise on narrow streets.',
      ),
      neighborhood(
        'Gràcia',
        'Squares, cafés and a neighborhood atmosphere',
        'Allow transit time for waterfront plans.',
      ),
    ],
    activities: [
      activity('Explore modernist architecture', 'Eixample', 'culture'),
      activity('Plan a neighborhood tapas stop', 'Gràcia', 'food'),
      activity('Walk the waterfront', 'Barceloneta', 'outdoors'),
      activity('Find a Catalan cooking workshop', 'Central Barcelona', 'learning'),
      activity('Join a small-group old-town walk', 'El Born', 'social'),
    ],
    transport:
      'Walk within districts and use public transport between them. Check accommodation location before deciding that a car would be useful.',
    sources: [
      'https://www.barcelonaturisme.cat/wv3/en/page/19/eixample.html',
      'https://www.meet.barcelona/en/points-interest-city/leixample',
    ],
  },
  'new-york': {
    neighborhoods: [
      neighborhood(
        'Chelsea',
        "Galleries and Manhattan's west side",
        'Check the actual walk to a subway station.',
      ),
      neighborhood(
        'Upper West Side',
        'Parks and a more residential base',
        'Allow time for downtown and Brooklyn plans.',
      ),
      neighborhood(
        'Williamsburg',
        'Brooklyn cafés, shops and evenings out',
        'Check your route into Manhattan and late-night service.',
      ),
    ],
    activities: [
      activity("Explore Chelsea's galleries", 'Chelsea', 'culture'),
      activity('Plan a neighborhood food crawl', 'Williamsburg', 'food'),
      activity('Walk in Central Park', 'Upper West Side', 'outdoors'),
      activity('Find a street-photography workshop', 'Manhattan', 'learning'),
      activity('Join a neighborhood walking tour', 'Brooklyn', 'social'),
    ],
    transport:
      'Compare subway and walking routes first. Add parking, tolls and pickup logistics before choosing a rental car for a city stay.',
    sources: [
      'https://www.nyctourism.com/new-york/',
      'https://www.nyctourism.com/new-york/brooklyn/williamsburg/',
    ],
  },
  vancouver: {
    neighborhoods: [
      neighborhood(
        'Downtown',
        'A central base with many onward connections',
        'Check street noise and parking charges.',
      ),
      neighborhood(
        'West End',
        'English Bay and access toward Stanley Park',
        'Check walking distance to transit.',
      ),
      neighborhood(
        'Kitsilano',
        'Beach walks and a relaxed neighborhood stay',
        'Include travel time across False Creek.',
      ),
    ],
    activities: [
      activity('Explore Granville Island', 'False Creek', 'culture'),
      activity('Browse the public market', 'Granville Island', 'food'),
      activity('Walk part of the Stanley Park seawall', 'Stanley Park', 'outdoors'),
      activity('Find a beginner paddling lesson', 'False Creek', 'learning'),
      activity('Join a small-group city walking tour', 'Downtown', 'social'),
    ],
    transport:
      'Compare walking, transit and local ferries for city days. Consider a car separately for excursions, after checking road and seasonal conditions.',
    sources: [
      'https://www.destinationvancouver.com/neighbourhoods',
      'https://www.destinationvancouver.com/neighbourhoods/kitsilano',
    ],
  },
  london: {
    neighborhoods: [
      neighborhood(
        'South Bank',
        'Riverside walks and cultural venues',
        'Check your nearest station.',
      ),
      neighborhood(
        'Covent Garden',
        'Theatre, restaurants and central sightseeing',
        'Check room noise near busy evening streets.',
      ),
      neighborhood(
        'South Kensington',
        'Museum-focused and family trips',
        'Allow travel time for east London.',
      ),
    ],
    activities: [
      activity('Choose a museum in South Kensington', 'South Kensington', 'culture'),
      activity('Plan a market lunch', 'Central London', 'food'),
      activity('Walk the South Bank', 'South Bank', 'outdoors'),
      activity('Find a drawing or photography workshop', 'Central London', 'learning'),
      activity('Join a neighborhood history walk', 'Covent Garden', 'social'),
    ],
    transport:
      'Use walking and public transport as the starting point for a city itinerary. Check step-free routes if needed and assess a car separately for excursions.',
    sources: [
      'https://www.visitlondon.com/things-to-do/london-areas',
      'https://www.visitlondon.com/things-to-do/london-areas/south-bank',
    ],
  },
};
export const imagePath = (d: Destination) =>
  `${import.meta.env.BASE_URL}images/${['lisbon', 'tokyo', 'paris', 'mexico', 'barcelona', 'newyork', 'vancouver', 'london'].includes(d.image) ? d.image + '.jpg' : 'anywhere.svg'}`;
export const interests = [
  'Culture',
  'Food',
  'Outdoors',
  'Learning',
  'Social',
  'Beach',
  'Hiking',
  'Business',
  'Family',
];
export const networks = [
  {
    id: 'priority-pass',
    name: 'Priority Pass',
    url: 'https://www.prioritypass.com/',
    note: 'Check your membership, participating location, guest terms and entry credential.',
  },
  {
    id: 'amex',
    name: 'Amex Centurion',
    url: 'https://www.americanexpress.com/en-us/travel/lounges/centurion-network/',
    note: 'Verify your exact card, boarding pass, access window and guest rules.',
  },
  {
    id: 'capital-one',
    name: 'Capital One',
    url: 'https://www.capitalone.com/travel/airport-lounges/',
    note: 'Check cardholder role, enrollment, guest charges and departing flight requirements.',
  },
  {
    id: 'chase',
    name: 'Chase Sapphire',
    url: 'https://www.chase.com/sapphire-cards/lounges',
    note: 'Check the exact card and cardholder role, boarding pass and current guest terms.',
  },
];
