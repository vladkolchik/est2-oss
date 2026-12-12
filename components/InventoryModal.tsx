import React, { useEffect, useRef, useState } from 'react';
import type { InventoryItem } from '../types';
import { soundService } from '../services/soundService';
import { FieldDialog, Panorama, Search } from './FieldGuide';

interface InventoryModalProps {
  inventory: InventoryItem[];
  onClose: () => void;
  onAction: (action: string) => void;
  actionsDisabled: boolean;
  initialItemName?: string | null;
}

export default function InventoryModal({ inventory, onClose, onAction, actionsDisabled, initialItemName }: InventoryModalProps) {
  const [filter, setFilter] = useState('');
  const [selectedName, setSelectedName] = useState(initialItemName);
  const [dropping, setDropping] = useState<string | null>(null);
  const current = useRef<HTMLButtonElement>(null);
  const items = inventory.filter(item => (item.name + ' ' + item.description).toLowerCase().includes(filter.trim().toLowerCase()));
  const selected = items.find(item => item.name === selectedName) ?? items[0];

  useEffect(() => {
    current.current?.scrollIntoView({ block: 'nearest' });
    setDropping(null);
  }, [selected?.name]);

  const perform = (verb: string) => {
    if (!selected || actionsDisabled) return;
    soundService.playUi('ui_menu_ok');
    onAction(verb + ' ' + selected.name);
    onClose();
  };

  return (
    <FieldDialog title="Inventory" onClose={onClose} className="wide-dialog">
      <div className="field-inner inventory-browser" onKeyDown={e => {
        if (!items.length || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        setSelectedName(items[(items.indexOf(selected) + step + items.length) % items.length].name);
      }}>
        <Search label="Filter items" value={filter} onChange={setFilter} />
        {selected ? (
          <div className="split-browser">
            <div className="chooser">
              {items.map(item => (
                <button key={item.name} ref={selected === item ? current : undefined} aria-pressed={item === selected}
                  onClick={() => setSelectedName(item.name)}>{item.name}</button>
              ))}
            </div>
            <section className="item-sheet" aria-live="polite">
              <div className="journal-cover"><Panorama band="kit" align="xMinYMid" /></div>
              <h3>{selected.name}</h3>
              <p>{selected.description || 'No description.'}</p>
              {dropping === selected.name ? (
                <div className="field-buttons">
                  <button className="tool danger" disabled={actionsDisabled} onClick={() => perform('Drop')}>Confirm drop</button>
                  <button className="tool" onClick={() => setDropping(null)}>Cancel</button>
                </div>
              ) : (
                <div className="field-buttons">
                  <button className="tool primary" disabled={actionsDisabled} onClick={() => perform('Use')}>Use</button>
                  <button className="tool" disabled={actionsDisabled} onClick={() => perform('Examine')}>Examine</button>
                  <button className="tool danger" disabled={actionsDisabled} onClick={() => setDropping(selected.name)}>Drop</button>
                </div>
              )}
              {actionsDisabled && <p role="status">Waiting for the current turn…</p>}
            </section>
          </div>
        ) : <p>{inventory.length ? 'No matching items.' : 'Your pockets are empty.'}</p>}
      </div>
    </FieldDialog>
  );
}
