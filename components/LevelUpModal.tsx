import React, { useState } from 'react';
import type { Player, SPECIAL } from '../types';
import { FieldDialog, Panorama } from './FieldGuide';
import { STATS } from '../services/characterDraft';
import { Icon } from './MenuIcon';

interface LevelUpModalProps {
  player: Player;
  onConfirm: (newSpecial: SPECIAL, remaining: number) => void;
}

export default function LevelUpModal({ player, onConfirm }: LevelUpModalProps) {
  const [values, setValues] = useState(player.special);
  const remaining = player.specialPoints - STATS.reduce((n, k) => n + values[k] - player.special[k], 0);
  const atCap = STATS.every(key => values[key] >= 10);
  return (
    <FieldDialog title="Level up" className="level-up">
      <div className="journal-cover"><Panorama band="road" /></div>
      <div className="field-inner stats">
        <div className="section-title">
          <h3>Level {player.level}</h3>
          <strong aria-live="polite">{remaining} points left</strong>
        </div>
        <ul>{STATS.map(key => (
          <li key={key}>
            <div>
              <span>{key}</span>
              <div className="stat-meter" aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) =>
                  <i key={i} className={i < player.special[key] ? 'filled' : i < values[key] ? 'earned' : ''} />)}
              </div>
            </div>
            <button disabled={values[key] <= player.special[key]} aria-label={'Decrease ' + key}
              onClick={() => setValues({ ...values, [key]: values[key] - 1 })}><Icon name="minus" /></button>
            <strong>{values[key]}</strong>
            <button disabled={remaining <= 0 || values[key] >= 10} aria-label={'Increase ' + key}
              onClick={() => setValues({ ...values, [key]: values[key] + 1 })}><Icon name="plus" /></button>
          </li>
        ))}</ul>
        {atCap && remaining > 0 && <p>All attributes are at 10. Unspent points will be kept.</p>}
        <button className="tool primary" disabled={remaining > 0 && !atCap}
          onClick={() => onConfirm(values, remaining)}>{remaining > 0 && !atCap ? 'Assign all points' : 'Confirm'}</button>
      </div>
    </FieldDialog>
  );
}
