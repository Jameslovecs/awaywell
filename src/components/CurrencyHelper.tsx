import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { money } from '../lib/dates';
import { External } from './UI';
export function CurrencyHelper({
  to,
  defaultFrom = 'EUR',
  onUse,
}: {
  to: string;
  defaultFrom?: string;
  onUse?: (amount: number, note: string) => void;
}) {
  const [from, setFrom] = useState(defaultFrom);
  const [amount, setAmount] = useState(100);
  const [rate, setRate] = useState<{ rate: number; date: string; from: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function convert() {
    setBusy(true);
    setError('');
    try {
      if (from === to) {
        setRate({ rate: 1, date: new Date().toISOString().slice(0, 10), from });
        return;
      }
      const key = `awaywell-rate-${from}-${to}`;
      let data;
      try {
        data = JSON.parse(sessionStorage.getItem(key) || 'null');
      } catch {
        /* optional cache */
      }
      if (!data || Date.now() - data.at > 3600000) {
        const res = await fetch(`https://api.frankfurter.dev/v2/rates?base=${from}&quotes=${to}`, {
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) throw new Error();
        const json = await res.json();
        if (!Array.isArray(json) || !json[0] || !Number.isFinite(json[0].rate)) throw new Error();
        data = { rate: json[0].rate, date: json[0].date, at: Date.now() };
        try {
          sessionStorage.setItem(key, JSON.stringify(data));
        } catch {
          /* optional cache */
        }
      }
      setRate({ rate: data.rate, date: data.date, from });
    } catch {
      setError(
        'Reference rates are unavailable. Use the provider’s price in your planning currency instead.',
      );
    } finally {
      setBusy(false);
    }
  }
  const converted = rate ? Math.round(amount * rate.rate * 100) / 100 : 0;
  return (
    <details className="currency-helper">
      <summary>Quote in another currency?</summary>
      <p className="fineprint">
        Get a reference conversion. Card fees and the provider’s exchange rate may differ.
      </p>
      <div className="currency-inputs">
        <label className="field">
          <span>Original amount</span>
          <input
            type="number"
            min="0"
            max="100000000"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
          />
        </label>
        <label className="field">
          <span>From</span>
          <select
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setRate(null);
            }}
          >
            {[
              'USD',
              'EUR',
              'GBP',
              'CAD',
              'AUD',
              'JPY',
              'MXN',
              'CHF',
              'CNY',
              'NZD',
              'SEK',
              'SGD',
              'THB',
              'KRW',
            ].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <button className="button secondary" type="button" disabled={busy} onClick={convert}>
          <RefreshCw size={15} className={busy ? 'spin' : ''} />
          {busy ? 'Loading…' : `To ${to}`}
        </button>
      </div>
      {rate && (
        <div className="currency-result">
          <div>
            <strong>{money(converted, to)}</strong>
            <span>
              {money(amount, from)} · reference rate on {rate.date}
            </span>
          </div>
          {onUse && (
            <button
              className="button secondary small"
              type="button"
              onClick={() =>
                onUse(
                  converted,
                  `Converted ${money(amount, from)} at reference rate ${rate.rate} on ${rate.date}. Recheck final provider total.`,
                )
              }
            >
              Use as base price
            </button>
          )}
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="fineprint">
        Rates:{' '}
        <External href="https://frankfurter.dev/">Frankfurter / central bank sources</External>.
        Only the currency pair is sent; your amount stays in this browser.
      </p>
    </details>
  );
}
