import React from 'react';
import { CHARACTER_PRESETS } from '../characterPresets';
import { Portrait } from './CharacterCreation';
import type { Player } from '../types';

export default function StatusBar({ player }: { player: Player }) {
  const [hp, max] = player.hp.split('/').map(Number);
  const preset = CHARACTER_PRESETS.find(p => p.background && p.background === player.background);
  return (
    <section className="traveler">
      <div className="player-card">
        <Portrait id={preset?.id || 'custom'} />
        <div>
          <div className="eyebrow">Level {player.level}</div>
          <h2>{player.name || 'Unnamed drifter'}</h2>
        </div>
      </div>
      <div className="readings">
        <label>HP <b>{player.hp}</b></label>
        <progress aria-label="Health" value={hp || 0} max={max || 1} />
        <label>XP <b>{player.xp} / {player.xpToNextLevel}</b></label>
        <progress aria-label="Experience" value={player.xp} max={player.xpToNextLevel || 1} />
      </div>
      <dl className="attributes">
        {Object.entries(player.special).map(([key, n]) => (
          <div key={key} title={key}><dt aria-label={key}>{key[0]}</dt><dd>{n}</dd></div>
        ))}
      </dl>
      <p className="condition">Condition: {player.statusEffects.join(' · ') || 'Normal'}</p>
    </section>
  );
}
