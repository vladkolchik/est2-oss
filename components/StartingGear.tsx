import React from 'react';
import { CHARACTER_PRESETS } from '../characterPresets';
import { soundService } from '../services/soundService';
import type { Draft } from '../services/characterDraft';
import type { InventoryItem } from '../types';
import { Icon } from './MenuIcon';

const STARTING_GEAR = CHARACTER_PRESETS.flatMap(preset => preset.inventory)
  .sort((a, b) => a.name.localeCompare(b.name));

export function pendingItem(draft: Draft) {
  const custom = !!(draft.itemName.trim() || draft.itemDescription.trim());
  if (draft.source === 'catalog' && draft.gearName) return 'catalog';
  return custom ? 'custom' : draft.gearName ? 'catalog' : null;
}

interface Props {
  draft: Draft;
  update: (patch: Partial<Draft>) => void;
}

export default function StartingGear({ draft, update }: Props) {
  const { inventory, itemName, itemDescription, gearName, source } = draft;
  const names = new Set(inventory.map(item => item.name.toLowerCase()));
  const available = STARTING_GEAR.filter(item => !names.has(item.name.toLowerCase()));
  const duplicate = names.has(itemName.trim().toLowerCase());
  const custom = source === 'custom';
  const selected = custom
    ? { name: itemName.trim(), description: itemDescription.trim() }
    : available.find(item => item.name === gearName);

  const clear = custom ? { itemName: '', itemDescription: '' } : { gearName: '' };
  const addItem = (item: InventoryItem) => {
    soundService.playUi('ui_click');
    update({ inventory: [...inventory, item], ...clear, gearName: item.name.toLowerCase() === gearName.toLowerCase() ? '' : gearName });
  };

  return (
    <section className="gear" aria-labelledby="gear-title">
      <div className="section-title">
        <h2 id="gear-title">Starting gear <span>{inventory.length}</span></h2>
        <span className="note">Optional</span>
      </div>
      {inventory.length > 0 && (
        <ul className="loadout">
          {inventory.map(item => (
            <li key={item.name}>
              {item.description ? (
                <details><summary>{item.name}</summary><p>{item.description}</p></details>
              ) : <span>{item.name}</span>}
              <button type="button" aria-label={'Remove ' + item.name}
                onClick={() => update({ inventory: inventory.filter(i => i.name !== item.name) })}>
                <Icon name="close" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="gear-source">
        <button type="button" aria-pressed={custom} onClick={() => update({ source: 'custom' })}>Custom item</button>
        <button type="button" aria-pressed={!custom} onClick={() => update({ source: 'catalog' })}>From list</button>
      </div>
      <form className={custom ? 'item-form add-custom' : 'item-form catalog'} onSubmit={event => {
        event.preventDefault();
        if (selected?.name && !names.has(selected.name.toLowerCase())) addItem(selected);
      }}>
        {custom ? (
          <>
            <div>
              <label htmlFor="custom-item-name">Item name</label>
              <input id="custom-item-name" value={itemName} maxLength={80}
                placeholder="e.g. Pocket compass"
                onChange={e => update({ itemName: e.target.value })}
                aria-invalid={duplicate} aria-describedby={duplicate ? 'item-error' : undefined} />
              {duplicate && <p id="item-error" role="alert">Already in your gear. Choose another name.</p>}
            </div>
            <div>
              <label htmlFor="custom-item-description">Description <span className="note">Optional</span></label>
              <textarea id="custom-item-description" rows={1} maxLength={300} value={itemDescription}
                placeholder="e.g. Broken needle"
                onChange={e => update({ itemDescription: e.target.value })} />
            </div>
          </>
        ) : (
          <div>
            <label htmlFor="starting-gear">Choose existing gear</label>
            <select id="starting-gear" value={selected?.name ?? ''} onChange={e => update({ gearName: e.target.value })}>
              <option value="">{available.length ? 'Select an item' : 'All items added'}</option>
              {available.map(item => <option key={item.name} value={item.name}>{item.name}</option>)}
            </select>
            {selected && <p>{selected.description}</p>}
          </div>
        )}
        <div className="in-line">
          <button type="submit" className="tool" disabled={!selected?.name || (custom && duplicate)}>
            <Icon name="plus" /> Add item
          </button>
          {pendingItem(draft) === source && <button className="tool" type="button" onClick={() => update(clear)}>Clear</button>}
        </div>
      </form>
    </section>
  );
}
