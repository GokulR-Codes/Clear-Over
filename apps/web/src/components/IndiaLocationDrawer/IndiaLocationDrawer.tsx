import { useEffect, useMemo, useRef, useState } from 'react';
import {
  INDIA_CITIES,
  INDIA_STATES,
  INDIA_UNION_TERRITORIES,
  type IndiaCity,
  type RegionKind,
} from '@cleanair/contracts/india';
import './IndiaLocationDrawer.css';

interface IndiaLocationDrawerProps {
  open: boolean;
  selectedCityId: string;
  onSelect: (city: IndiaCity) => void;
  onClose: () => void;
}

export function IndiaLocationDrawer({
  open,
  selectedCityId,
  onSelect,
  onClose,
}: IndiaLocationDrawerProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | RegionKind>('all');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const focusTimer = window.setTimeout(() => searchRef.current?.focus({ preventScroll: true }), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, { kind: RegionKind; cities: IndiaCity[] }>();
    for (const city of INDIA_CITIES) {
      if (filter !== 'all' && city.regionKind !== filter) continue;
      if (
        q &&
        !city.name.toLowerCase().includes(q) &&
        !city.region.toLowerCase().includes(q) &&
        !city.venues.some((v) => v.name.toLowerCase().includes(q))
      ) {
        continue;
      }
      const existing = map.get(city.region);
      if (existing) existing.cities.push(city);
      else map.set(city.region, { kind: city.regionKind, cities: [city] });
    }
    for (const entry of map.values()) {
      entry.cities.sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [query, filter]);

  const matchCount = useMemo(
    () => grouped.reduce((sum, [, entry]) => sum + entry.cities.length, 0),
    [grouped],
  );

  if (!open) return null;

  return (
    <div
      className="ind-drawer-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        className="ind-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Choose city or union territory in India"
        data-slot="india-location-drawer"
      >
        <div className="ind-drawer-head">
          <div>
            <span className="co-eyebrow">Pan-India selector</span>
            <h2>Pick your city or UT</h2>
          </div>
          <button
            type="button"
            className="ind-drawer-close"
            aria-label="Close location drawer"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="ind-drawer-controls">
          <label className="co-sr-only" htmlFor="ind-city-search">
            Search Indian city, state, union territory, or ground
          </label>
          <input
            id="ind-city-search"
            ref={searchRef}
            type="search"
            className="ind-drawer-search"
            placeholder="Search city, state, UT, or stadium…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="ind-drawer-tabs" role="tablist" aria-label="Filter region type">
            {(
              [
                ['all', `All (${INDIA_CITIES.length})`],
                ['state', `States (${INDIA_STATES.length})`],
                ['ut', `UTs (${INDIA_UNION_TERRITORIES.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                className={filter === key ? 'is-active' : ''}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="ind-drawer-meta">
            {matchCount} {matchCount === 1 ? 'hub' : 'hubs'} across {grouped.length}{' '}
            {grouped.length === 1 ? 'state/UT' : 'states & UTs'}
          </p>
        </div>

        <div className="ind-drawer-list">
          {grouped.length === 0 ? (
            <p className="ind-drawer-empty">No matching Indian city or UT found. Try &ldquo;Delhi&rdquo;, &ldquo;Ladakh&rdquo;, or &ldquo;Mumbai&rdquo;.</p>
          ) : (
            grouped.map(([region, entry]) => (
              <div className="ind-region-group" key={region}>
                <div className="ind-region-title">
                  <span>{region}</span>
                  <small>{entry.kind === 'ut' ? 'Union Territory' : 'State'}</small>
                </div>
                <div className="ind-city-grid">
                  {entry.cities.map((city) => {
                    const active = city.id === selectedCityId;
                    return (
                      <button
                        key={city.id}
                        type="button"
                        className={`ind-city-card${active ? ' is-selected' : ''}`}
                        aria-pressed={active}
                        onClick={() => {
                          onSelect(city);
                          onClose();
                        }}
                      >
                        <div className="ind-city-top">
                          <strong>{city.name}</strong>
                        </div>
                        <small>
                          {city.venues.length} grounds · {city.venues[0]?.name}
                        </small>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
