import React from 'react';
import { Icon } from './MenuIcon';
import type { InventoryItem } from '../types';

interface InventoryProps {
  inventory: InventoryItem[];
  onOpenModal: (itemName?: string) => void;
}

export default function Inventory({ inventory, onOpenModal }: InventoryProps) {
  return (
    <section className="pockets">
      <button className="rail-link" onClick={() => onOpenModal()} aria-label="Open inventory">
        <Icon name="bag" />Inventory <span>{inventory.length}</span><Icon name="arrow" />
      </button>
      {inventory.length ? inventory.slice(0, 3).map(item => (
        <button key={item.name} title={item.description} onClick={() => onOpenModal(item.name)}>{item.name}</button>
      )) : <p>Your pockets are empty.</p>}
    </section>
  );
}
