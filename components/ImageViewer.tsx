import React, { useState } from 'react';
import { FieldDialog, Panorama } from './FieldGuide';
import { Icon } from './MenuIcon';
import type { Location } from '../types';

interface ImageViewerProps {
  imageUrl: string | null;
  isLoading: boolean;
  isEnabled: boolean;
  error: string | null;
  location: Location;
  turn?: number;
  onMap: () => void;
}

export default function ImageViewer({ imageUrl, isLoading, isEnabled, error, location, turn, onMap }: ImageViewerProps) {
  const [expanded, setExpanded] = useState(false);
  const visible = isEnabled && !isLoading && !error && imageUrl;
  return (
    <>
      <section className={'scene' + (isEnabled ? '' : ' text-only')}>
        {isEnabled && (visible
          ? <img src={imageUrl!} alt="Generated scene from the wasteland" />
          : <Panorama band="road" />)}
        {isEnabled && isLoading && <span className="scene-loading" role="status">Illustrating scene…</span>}
        <div className="location-plate">
          <div className="eyebrow">{turn != null && <>Turn {String(turn).padStart(2, '0')} · </>}Mojave Desert</div>
          <h2>{location.name || 'Wasteland'}</h2>
        </div>
        <div className="photo-actions">
          {visible && <button aria-label="View full scene" onClick={() => setExpanded(true)}><Icon name="expand" /></button>}
          <button onClick={onMap} aria-label="Open world map"><Icon name="route" />Map</button>
        </div>
      </section>
      {isEnabled && error && <p className="warning" role="status">Could not illustrate this scene: {error}</p>}
      {expanded && visible && <FieldDialog title="Scene" className="wide-dialog" onClose={() => setExpanded(false)}>
        <img src={imageUrl!} className="full-scene" alt={location.name} />
      </FieldDialog>}
    </>
  );
}
