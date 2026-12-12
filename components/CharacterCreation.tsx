import React, { useEffect, useRef } from 'react';
import { CHARACTER_PRESETS, SPECIAL_CREATION_BUDGET, type CharacterProfile } from '../characterPresets';
import { STATS, newDraft, pointsLeft, rebalance, type Draft, type Editor } from '../services/characterDraft';
import { soundService } from '../services/soundService';
import type { SPECIAL } from '../types';
import StartingGear, { pendingItem } from './StartingGear';
import { Icon } from './MenuIcon';

interface CharacterCreationProps {
  editor: Editor;
  onChange: (editor: Editor) => void;
  onConfirm: (profile: CharacterProfile) => void;
  onCancel: () => void;
  disabled: boolean;
  error: string | null;
}

// Order of the original 4 × 3 contact sheet, independent of preset ordering.
const FACES = [
  'classic-wanderer', 'mojave-courier', 'vault-researcher', 'ncr-deserter',
  'wasteland-medic', 'caravan-trader', 'tribal-hunter', 'raider-turncoat',
  'bounty-hunter', 'private-detective', 'ghoul-drifter', 'lucky-gambler',
];
export function Portrait({ id }: { id: string }) {
  const pos = FACES.indexOf(id);
  if (pos < 0) return <span aria-hidden="true" className="portrait custom-face" />;
  return <span aria-hidden="true" className="portrait" style={{
    backgroundPosition: `${(pos % 4) * 100 / 3}% ${Math.floor(pos / 4) * 50}%`,
  }} />;
}

export default function CharacterCreation({ editor, onChange, onConfirm, onCancel, disabled, error }: CharacterCreationProps) {
  const preset = CHARACTER_PRESETS.find(p => p.id === editor.selected) ?? CHARACTER_PRESETS[0];
  const draft = editor.drafts[preset.id] ?? newDraft(preset);
  const { name, background, special, inventory, limitPoints } = draft;
  const left = pointsLeft(special);
  const invalidStats = limitPoints && left !== 0;
  const pending = pendingItem(draft);
  const selectedOrigin = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const row = selectedOrigin.current;
    const list = row?.parentElement;
    if (!row || !list) return;
    // Scroll only the roster, never the document or a focused text field.
    list.scrollLeft = row.offsetLeft - (list.clientWidth - row.offsetWidth) / 2;
    list.scrollTop = row.offsetTop - (list.clientHeight - row.offsetHeight) / 2;
  }, [preset.id]);

  const choose = (selected: string) => {
    soundService.playUi('ui_menu_ok');
    onChange({ ...editor, selected });
  };
  const update = (patch: Partial<Draft>) => onChange({
    ...editor, drafts: { ...editor.drafts, [preset.id]: { ...draft, ...patch } },
  });

  const adjust = (key: keyof SPECIAL, amount: 1 | -1) => {
    soundService.playUi('ui_click');
    update({ special: { ...special, [key]: special[key] + amount } });
  };

  const enter = () => {
    if (disabled || pending || invalidStats) return;
    soundService.playUi('ui_menu_ok');
    onConfirm({
      name: name.trim(), special, background: background.trim() || preset.background,
      inventory, statusEffects: preset.statusEffects, openingHint: preset.openingHint,
    });
  };

  const budget = !limitPoints ? 'Unlimited' : left < 0 ? `${-left} over budget` : left ? `${left} left to spend` : 'All points spent';

  return (
    <main className="outpost creator">
      <header className="creator-top">
        <button className="tool back" aria-label="Back to main menu" disabled={disabled}
          onClick={() => { soundService.playUi('ui_click'); onCancel(); }}><Icon name="back" /><span>Menu</span></button>
        <h1>Create character</h1>
        <button className="tool reset" disabled={disabled || !editor.drafts[preset.id]}
          onClick={() => {
            if (!window.confirm('Reset ' + preset.label + '? Edits to other origins will be kept.')) return;
            const drafts = { ...editor.drafts };
            delete drafts[preset.id];
            onChange({ ...editor, drafts });
          }}><Icon name="reset" />Reset</button>
      </header>

      <fieldset disabled={disabled} className="creator-grid">
        <section className="origins" aria-labelledby="origins-title">
          <div className="section-title">
            <h2 id="origins-title">Origin</h2>
            <button type="button" className="random" onClick={() => {
              const others = CHARACTER_PRESETS.filter(p => p.id !== preset.id && p.id !== 'custom');
              choose(others[Math.floor(Math.random() * others.length)].id);
            }}><Icon name="dice" />Random</button>
          </div>
          <div className="roster">
            {CHARACTER_PRESETS.map(p => (
              <button type="button" key={p.id} aria-pressed={preset.id === p.id}
                title={p.tagline} onClick={() => choose(p.id)} ref={preset.id === p.id ? selectedOrigin : undefined}>
                <Portrait id={p.id} />
                <span>{p.label}</span>
                {editor.drafts[p.id] && <Icon name="edit" />}
              </button>
            ))}
          </div>
        </section>

        <div className="dossier">
          <section aria-labelledby="identity-title">
            <div className="identity">
              <Portrait id={preset.id} />
              <div aria-live="polite">
                <h2 id="identity-title">{preset.label}</h2>
                <p>{preset.tagline}</p>
                {preset.statusEffects.length > 0 && <strong>Starts with: {preset.statusEffects.join(', ')}</strong>}
              </div>
            </div>
            <label htmlFor="char-name">Name <span className="note">Optional</span></label>
            <input id="char-name" value={name} onChange={e => update({ name: e.target.value })} maxLength={40}
              placeholder="Leave blank to stay unnamed" autoComplete="off" />
            <label htmlFor="char-background">Background <span className="note">{background.length} / 600 · Optional</span></label>
            <textarea id="char-background" rows={preset.id === 'custom' ? 3 : 4} maxLength={600} value={background}
              onChange={e => update({ background: e.target.value })} aria-describedby="background-help"
              placeholder="Where are you from? What brought you to the Mojave?" />
            <p id="background-help">{preset.background ? 'Leave blank to use the original story.' : 'Your history shapes the opening scene and first quest.'}</p>
          </section>
          <StartingGear draft={draft} update={update} />
        </div>

        <section className="stats" aria-labelledby="stats-title">
          <div className="section-title">
            <h2 id="stats-title">S.P.E.C.I.A.L.</h2>
            <strong>{SPECIAL_CREATION_BUDGET - left}{limitPoints && ' / ' + SPECIAL_CREATION_BUDGET}</strong>
          </div>
          <label className="budget-switch">
            <input type="checkbox" role="switch" checked={limitPoints} onChange={e => update({ limitPoints: e.target.checked })} />
            Limit SPECIAL points
          </label>
          <ul>
            {STATS.map(key => (
              <li key={key}>
                <div>
                  <span>{key}</span>
                  <div className="stat-meter" aria-hidden="true">
                    {Array.from({ length: 10 }, (_, i) => <i key={i} className={i < special[key] ? 'filled' : ''} />)}
                  </div>
                </div>
                <button aria-label={'Decrease ' + key} onClick={() => adjust(key, -1)} disabled={special[key] <= 1}>
                  <Icon name="minus" />
                </button>
                <strong aria-live="polite">{special[key]}</strong>
                <button aria-label={'Increase ' + key} onClick={() => adjust(key, 1)}
                  disabled={special[key] >= 10 || (limitPoints && left <= 0)}><Icon name="plus" /></button>
              </li>
            ))}
          </ul>
          <div className="stat-actions">
            <strong aria-live="polite">{budget}</strong>
            {invalidStats ?
              <button id="balance" className="tool" onClick={() => update({ special: rebalance(special) })}>Auto-balance</button> :
              <button className="tool" onClick={() => update({ special: preset.special })}>Restore stats</button>}
          </div>
          <p>{!limitPoints ? 'Choose any value from 1 to 10 for each attribute.' :
            left < 0 ? 'Lower attributes to fit the budget or let Auto-balance trim the highest values.' :
            left > 0 ? 'Spend your remaining points or let Auto-balance raise the lowest values.' :
            'Lower an attribute to free up points for another.'}</p>
        </section>
      </fieldset>

      <footer className="creator-bottom">
        <div>
          {error && <p className="menu-error" role="alert">{error}</p>}
          {pending ? <button className="issue" onClick={() => {
            if (draft.source !== pending) update({ source: pending });
            requestAnimationFrame(() => {
              const input = document.getElementById(pending === 'custom' ? 'custom-item-name' : 'starting-gear');
              input?.scrollIntoView({ block: 'center' });
              input?.focus({ preventScroll: true });
            });
          }}>Add or clear the item</button> :
            invalidStats ? <button className="issue" onClick={() => document.getElementById('balance')?.focus()}>{budget}</button> :
              <span><Icon name="bag" />{inventory.length} {inventory.length === 1 ? 'item' : 'items'}<span className="origin-summary"> · {name.trim() || 'Unnamed drifter'} · {preset.label}</span></span>}
        </div>
        <button className="primary enter" onClick={enter} disabled={disabled || pending || invalidStats}>
          {disabled ? 'Entering…' : 'Enter the wasteland'}<Icon name="arrow" />
        </button>
      </footer>
    </main>
  );
}
