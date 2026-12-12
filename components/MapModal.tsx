import React, { useState } from 'react';
import { FieldDialog, Panorama } from './FieldGuide';
import { Icon } from './MenuIcon';
import type { Location, PointOfInterest } from '../types';

interface MapModalProps {
  playerLocation: Location;
  discoveredLocations: PointOfInterest[];
  onClose: () => void;
}

export default function MapModal({ playerLocation, discoveredLocations, onClose }: MapModalProps) {
  const [index, setIndex] = useState(0);
  const places = [playerLocation, ...(discoveredLocations ?? []).filter(location =>
    location.name !== playerLocation.name ||
    location.coordinates.x !== playerLocation.coordinates.x || location.coordinates.y !== playerLocation.coordinates.y)];
  const current = places[index] || places[0];
  const xs = places.map(p => p.coordinates.x);
  const ys = places.map(p => p.coordinates.y);
  const left = Math.min(...xs), right = Math.max(...xs);
  const top = Math.max(...ys), bottom = Math.min(...ys);
  // Bounded chart, not a huge DOM grid. A second selector covers overlapping pins.
  const percent = (n: number, min: number, max: number) => min === max ? '50%' : (10 + 80 * (n - min) / (max - min)) + '%';

  return (
    <FieldDialog title="World map" className="wide-dialog" onClose={onClose}>
      <div className="field-inner atlas-browser">
        <div className="chart">
          <Panorama band="terrain" />
          <div className="north" aria-hidden="true">↑ N</div>
          {places.map((place, i) => (
            <button key={i} style={{ left: percent(place.coordinates.x, left, right), top: percent(-place.coordinates.y, -top, -bottom) }}
              className={i === 0 ? 'here' : ''} aria-label={'Locate ' + place.name}
              aria-pressed={place === current} onClick={() => setIndex(i)}>
              {i === 0 ? <Icon name="pin" /> : i}
            </button>
          ))}
        </div>
        <div className="chart-info" aria-live="polite">
          <div className="eyebrow">{current === playerLocation ? 'You are here' : 'Discovered'} · {current.coordinates.x}, {current.coordinates.y}</div>
          <h3>{current.name}</h3>
          {current === playerLocation && <p>{playerLocation.description}</p>}
        </div>
        <div className="chooser">
          {places.map((place, i) => (
            <button key={i} aria-pressed={place === current} onClick={() => setIndex(i)}>
              <b>{i || <Icon name="pin" />}</b>{place.name}
              <small>{place.coordinates.x}, {place.coordinates.y}</small>
            </button>
          ))}
        </div>
      </div>
    </FieldDialog>
  );
}
