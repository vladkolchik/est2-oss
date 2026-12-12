import React from 'react';
import { Panorama } from './FieldGuide';
import { Icon } from './MenuIcon';
import type { GameState } from '../types';

interface GameOverScreenProps {
  state: GameState;
  onRestart: () => void;
  onLoad: () => void;
  saveExists: boolean;
  error: string | null;
}

export default function GameOverScreen({ state, onRestart, onLoad, saveExists, error }: GameOverScreenProps) {
  const { player, location, turnNo } = state;
  return (
    <main className="outpost ending">
      <div className="last-sunset"><Panorama band="dusk" align="xMaxYMid" /></div>
      <section>
        <div className="eyebrow">End of the road</div>
        <h1>Game over</h1>
        <h2>{player.name || 'Unnamed drifter'}</h2>
        <p>Level {player.level}{turnNo != null && ' · Turn ' + turnNo} · {location.name}</p>
        <div className="field-buttons">
          {saveExists && <button className="tool primary" onClick={onLoad}><Icon name="undo" />Load last save</button>}
          <button className={'tool ' + (!saveExists ? 'primary' : '')} onClick={onRestart}>Main menu<Icon name="arrow" /></button>
        </div>
        {error && <p role="alert" className="warning">{error}</p>}
      </section>
    </main>
  );
}
