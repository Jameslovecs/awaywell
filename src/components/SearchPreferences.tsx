import type { SearchPreferences as Preferences } from '../lib/search-model';
import { Field } from './UI';

export function SearchPreferences({
  value,
  onChange,
  mode = 'both',
}: {
  value: Preferences;
  onChange: (p: Preferences) => void;
  mode?: 'both' | 'flights' | 'hotels';
}) {
  const change = <K extends keyof Preferences>(key: K, next: Preferences[K]) =>
    onChange({ ...value, [key]: next });
  return (
    <div className="search-preferences">
      {mode !== 'hotels' && (
        <fieldset>
          <legend>Flights</legend>
          <div className="preference-grid">
            <Field label="Outbound: depart after">
              <input
                type="time"
                value={value.departAfter}
                onChange={(e) => change('departAfter', e.target.value)}
              />
            </Field>
            <Field label="Outbound: arrive by">
              <input
                type="time"
                value={value.arriveBefore}
                onChange={(e) => change('arriveBefore', e.target.value)}
              />
            </Field>
            <Field label="Return: depart after">
              <input
                type="time"
                value={value.returnDepartAfter}
                onChange={(e) => change('returnDepartAfter', e.target.value)}
              />
            </Field>
            <Field label="Return: arrive by">
              <input
                type="time"
                value={value.returnArriveBefore}
                onChange={(e) => change('returnArriveBefore', e.target.value)}
              />
            </Field>
            <Field label="Stops">
              <select
                value={value.maxStops}
                onChange={(e) => change('maxStops', e.target.value as Preferences['maxStops'])}
              >
                <option value="any">Any</option>
                <option value="0">Nonstop only</option>
                <option value="1">Up to 1 stop</option>
              </select>
            </Field>
            <Field label="Cabin">
              <select
                value={value.cabin}
                onChange={(e) => change('cabin', e.target.value as Preferences['cabin'])}
              >
                <option value="economy">Economy</option>
                <option value="premium">Premium economy</option>
                <option value="business">Business</option>
                <option value="first">First</option>
              </select>
            </Field>
            <Field label="Flight priority">
              <select
                value={value.flightPriority}
                onChange={(e) =>
                  change('flightPriority', e.target.value as Preferences['flightPriority'])
                }
              >
                <option value="balanced">Price and convenience</option>
                <option value="price">Lowest price</option>
                <option value="duration">Shortest journey</option>
              </select>
            </Field>
            <Field label="Preferred airlines" hint="Optional; separate names with commas">
              <input
                maxLength={180}
                placeholder="e.g. United, ANA"
                value={value.preferredAirlines}
                onChange={(e) => change('preferredAirlines', e.target.value)}
              />
            </Field>
          </div>
          <p className="small muted">
            Times are local to each airport, on the flight’s arrival or departure date. An arrival
            before 9 PM can still be the following day.
          </p>
        </fieldset>
      )}
      {mode !== 'flights' && (
        <fieldset>
          <legend>Hotels</legend>
          <div className="preference-grid">
            <Field label="Maximum per night / room" hint="In your selected currency">
              <input
                type="number"
                min="0"
                max="100000"
                placeholder="No limit"
                value={value.hotelNightlyMax || ''}
                onChange={(e) => change('hotelNightlyMax', Number(e.target.value))}
              />
            </Field>
            <Field label="Hotel class">
              <select
                value={value.hotelMinStars}
                onChange={(e) => change('hotelMinStars', Number(e.target.value))}
              >
                <option value="0">Any class</option>
                <option value="3">3 stars and above</option>
                <option value="4">4 stars and above</option>
                <option value="5">5 stars</option>
              </select>
            </Field>
            <Field label="Guest rating">
              <select
                value={value.hotelMinRating}
                onChange={(e) =>
                  change('hotelMinRating', e.target.value as Preferences['hotelMinRating'])
                }
              >
                <option value="any">Any rating</option>
                <option value="4">4.0 / 5 and above</option>
                <option value="4.5">4.5 / 5 and above</option>
              </select>
            </Field>
            <Field label="Hotel priority">
              <select
                value={value.hotelPriority}
                onChange={(e) =>
                  change('hotelPriority', e.target.value as Preferences['hotelPriority'])
                }
              >
                <option value="balanced">Price and guest rating</option>
                <option value="price">Lowest price</option>
                <option value="rating">Highest guest rating</option>
              </select>
            </Field>
            <Field label="Preferred hotel or brand">
              <input
                maxLength={180}
                placeholder="e.g. Hyatt"
                value={value.preferredHotel}
                onChange={(e) => change('preferredHotel', e.target.value)}
              />
            </Field>
          </div>
          <div className="amenity-options">
            {(['wifi', 'breakfast', 'pool', 'gym', 'parking'] as const).map((a) => (
              <label key={a}>
                <input
                  type="checkbox"
                  checked={value.hotelAmenities.includes(a)}
                  onChange={(e) =>
                    change(
                      'hotelAmenities',
                      e.target.checked
                        ? [...value.hotelAmenities, a]
                        : value.hotelAmenities.filter((x) => x !== a),
                    )
                  }
                />
                {
                  {
                    wifi: 'Wi-Fi',
                    breakfast: 'Breakfast included',
                    pool: 'Pool',
                    gym: 'Gym',
                    parking: 'Parking',
                  }[a]
                }
              </label>
            ))}
            <label>
              <input
                type="checkbox"
                checked={value.freeCancellation}
                onChange={(e) => change('freeCancellation', e.target.checked)}
              />
              Free cancellation
            </label>
          </div>
        </fieldset>
      )}
    </div>
  );
}
