
import React, { useState } from 'react';
import type { InventoryItem, SPECIAL } from '../types';
import { CHARACTER_PRESETS, SPECIAL_CREATION_BUDGET, type CharacterPreset, type CharacterProfile } from '../characterPresets';
import { soundService } from '../services/soundService';

interface CharacterCreationProps {
  onConfirm: (profile: CharacterProfile) => void;
  onCancel: () => void;
  disabled: boolean;
}

const STAT_KEYS: Array<keyof SPECIAL> = ['strength', 'perception', 'endurance', 'charisma', 'intelligence', 'agility', 'luck'];
const STARTING_GEAR = CHARACTER_PRESETS.flatMap(preset => preset.inventory)
  .sort((a, b) => a.name.localeCompare(b.name));
const INVENTORY_INPUT_CLASS = 'min-w-0 w-full bg-black border border-[#15ff00]/50 px-2 py-1 focus:border-[#15ff00]';
const INVENTORY_BUTTON_CLASS = 'shrink-0 px-3 py-1 border border-[#15ff00]/50 hover:bg-green-900/50 disabled:opacity-30';

function specialSum(special: SPECIAL): number {
  return STAT_KEYS.reduce((sum, key) => sum + special[key], 0);
}

const CharacterCreation: React.FC<CharacterCreationProps> = ({ onConfirm, onCancel, disabled }) => {
  const [preset, setPreset] = useState(CHARACTER_PRESETS[0]);
  const [name, setName] = useState<string>(CHARACTER_PRESETS[0].defaultName);
  const [special, setSpecial] = useState<SPECIAL>({ ...CHARACTER_PRESETS[0].special });
  const [background, setBackground] = useState<string>(CHARACTER_PRESETS[0].background);
  const [limitPoints, setLimitPoints] = useState(true);
  const [inventory, setInventory] = useState<InventoryItem[]>(CHARACTER_PRESETS[0].inventory);
  const [gearName, setGearName] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemDescription, setItemDescription] = useState('');

  const pointsRemaining = SPECIAL_CREATION_BUDGET - specialSum(special);
  const canConfirm = !disabled && (!limitPoints || pointsRemaining === 0);
  const inventoryNames = new Set(inventory.map(item => item.name.toLowerCase()));
  const availableGear = STARTING_GEAR.filter(item => !inventoryNames.has(item.name.toLowerCase()));
  const selectedGear = availableGear.find(item => item.name === gearName);
  const customItemName = itemName.trim();
  const duplicateItem = inventoryNames.has(customItemName.toLowerCase());

  const applyPreset = (next: CharacterPreset) => {
    if (next.id === preset.id) return;
    soundService.playUi('ui_menu_ok');
    setPreset(next);
    setName(next.defaultName);
    setSpecial({ ...next.special });
    setBackground(next.background);
    setInventory(next.inventory);
    setGearName('');
    setItemName('');
    setItemDescription('');
  };

  const handleIncrement = (stat: keyof SPECIAL) => {
    if ((!limitPoints || pointsRemaining > 0) && special[stat] < 10) {
      soundService.playUi('ui_click');
      setSpecial(prev => ({ ...prev, [stat]: prev[stat] + 1 }));
    }
  };

  const handleDecrement = (stat: keyof SPECIAL) => {
    if (special[stat] > 1) {
      soundService.playUi('ui_click');
      setSpecial(prev => ({ ...prev, [stat]: prev[stat] - 1 }));
    }
  };

  const handleConfirm = () => {
    if (!canConfirm) return;
    soundService.playUi('ui_menu_ok');
    onConfirm({
      name: name.trim(),
      special,
      background: background.trim() || preset.background,
      inventory,
      statusEffects: preset.statusEffects,
      openingHint: preset.openingHint,
    });
  };

  const addItem = (item: InventoryItem) => {
    soundService.playUi('ui_click');
    setInventory(prev => [...prev, item]);
  };

  const addCustomItem = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled || !customItemName || duplicateItem) return;
    addItem({ name: customItemName, description: itemDescription.trim() });
    setItemName('');
    setItemDescription('');
  };

  return (
    <div className="w-full h-screen flex flex-col items-center bg-black p-4 text-[#15ff00] overflow-y-auto">
      <h1 className="text-4xl sm:text-5xl text-glow mt-4 mb-1">VAULT-TEC PERSONNEL RECORD</h1>
      <p className="text-lg opacity-70 mb-6">Register a new wasteland casualty... er, adventurer.</p>

      <div className="w-full max-w-5xl flex flex-col md:flex-row gap-4 mb-6">
        {/* Preset list */}
        <div className="md:w-2/5 self-start w-full border-2 border-[#15ff00]/50 bg-black/50 p-3">
          <h2 className="text-2xl text-glow mb-2">ARCHETYPE</h2>
          <ul className="space-y-1 max-h-[50vh] overflow-y-auto pr-1">
            {CHARACTER_PRESETS.map(p => (
              <li key={p.id}>
                <button
                  onMouseEnter={() => soundService.playUi('ui_menu_focus')}
                  onClick={() => applyPreset(p)}
                  disabled={disabled}
                  aria-pressed={p.id === preset.id}
                  className={`w-full text-left p-2 border transition-colors ${
                    p.id === preset.id
                      ? 'border-[#15ff00] bg-green-900/50 text-glow'
                      : 'border-[#15ff00]/30 hover:bg-[#15ff00]/10'
                  }`}
                >
                  <span className="font-bold">{p.id === preset.id ? '> ' : ''}{p.label}</span>
                  <span className="block text-sm opacity-70">{p.tagline}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Character sheet */}
        <div className="md:w-3/5 border-2 border-[#15ff00]/50 bg-black/50 p-3 flex flex-col gap-4">
          <div>
            <label htmlFor="char-name" className="text-2xl text-glow block mb-1">NAME</label>
            <input
              id="char-name"
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              disabled={disabled}
              maxLength={40}
              placeholder="Leave blank to stay a nameless drifter..."
              className="w-full bg-transparent border-b border-[#15ff00]/50 focus:outline-none focus:border-[#15ff00] text-xl text-[#15ff00] placeholder-[#15ff00]/40 pb-1"
            />
          </div>

          <div>
            <div className="flex flex-wrap justify-between items-baseline gap-x-3 mb-1">
              <h2 className="text-2xl text-glow">S.P.E.C.I.A.L.</h2>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  role="switch"
                  checked={limitPoints}
                  onChange={e => setLimitPoints(e.target.checked)}
                  disabled={disabled}
                  className="h-4 w-4 accent-[#15ff00]"
                />
                Limit SPECIAL points
              </label>
            </div>
            <p className={`mb-2 text-sm ${limitPoints && pointsRemaining !== 0 ? 'text-yellow-400' : 'opacity-70'}`} aria-live="polite">
              {limitPoints
                ? (pointsRemaining < 0 ? `Over budget by ${-pointsRemaining}` : `Points left: ${pointsRemaining}`)
                : 'Unlimited total · 1–10 per attribute'}
            </p>
            <ul className="space-y-1 text-xl">
              {STAT_KEYS.map(stat => (
                <li key={stat} className="flex justify-between items-center bg-black/50 px-2 py-1">
                  <span className="capitalize font-bold">{stat}</span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleDecrement(stat)}
                      disabled={disabled || special[stat] <= 1}
                      className="px-3 text-2xl border border-[#15ff00]/50 disabled:opacity-20 hover:bg-green-900/50"
                      aria-label={`Decrease ${stat}`}
                    >
                      -
                    </button>
                    <span className="w-8 text-center text-2xl">{special[stat]}</span>
                    <button
                      onClick={() => handleIncrement(stat)}
                      disabled={disabled || (limitPoints && pointsRemaining <= 0) || special[stat] >= 10}
                      className="px-3 text-2xl border border-[#15ff00]/50 disabled:opacity-20 hover:bg-green-900/50"
                      aria-label={`Increase ${stat}`}
                    >
                      +
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex-grow flex flex-col">
            <label htmlFor="char-background" className="text-2xl text-glow block mb-1">BACKGROUND</label>
            <textarea
              id="char-background"
              value={background}
              onChange={e => setBackground(e.target.value)}
              disabled={disabled}
              maxLength={600}
              rows={4}
              className="w-full flex-grow bg-black/50 border border-[#15ff00]/50 focus:outline-none focus:border-[#15ff00] text-[#15ff00] p-2 resize-none"
            />
            <p className="text-sm opacity-60 mt-1">The GM will weave this past into your opening scene and starting quest.</p>
          </div>

          <fieldset disabled={disabled} className="min-w-0 space-y-3">
            <legend className="text-2xl text-glow">STARTING INVENTORY</legend>
            {inventory.length > 0 ? (
              <ul className="space-y-2">
                {inventory.map(item => (
                  <li key={item.name} className="flex items-start gap-2 border border-[#15ff00]/30 p-2">
                    <div className="min-w-0 flex-1 break-words">
                      <p className="font-bold">{item.name}</p>
                      {item.description && <p className="text-sm opacity-70">{item.description}</p>}
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      className={INVENTORY_BUTTON_CLASS}
                      onClick={() => {
                        soundService.playUi('ui_click');
                        setInventory(prev => prev.filter(gear => gear.name !== item.name));
                      }}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm opacity-70">Inventory is empty.</p>}

            <div>
              <label htmlFor="starting-gear">Choose existing gear</label>
              <div className="flex gap-2">
                <select
                  id="starting-gear"
                  value={selectedGear?.name ?? ''}
                  onChange={e => setGearName(e.target.value)}
                  className={INVENTORY_INPUT_CLASS}
                >
                  <option value="">Select an item</option>
                  {availableGear.map(item => <option key={item.name} value={item.name}>{item.name}</option>)}
                </select>
                <button
                  type="button"
                  disabled={!selectedGear}
                  className={INVENTORY_BUTTON_CLASS}
                  onClick={() => {
                    if (!selectedGear) return;
                    addItem(selectedGear);
                    setGearName('');
                  }}
                >
                  Add gear
                </button>
              </div>
            </div>

            <form onSubmit={addCustomItem} className="space-y-2 border-t border-[#15ff00]/30 pt-3">
              <div>
                <label htmlFor="custom-item-name">Custom item name</label>
                <input
                  id="custom-item-name"
                  value={itemName}
                  onChange={e => setItemName(e.target.value)}
                  maxLength={80}
                  aria-invalid={duplicateItem}
                  aria-describedby={duplicateItem ? 'duplicate-item-message' : undefined}
                  className={INVENTORY_INPUT_CLASS}
                />
                {duplicateItem && <p id="duplicate-item-message" className="text-sm text-yellow-400">An item with that name is already in your inventory.</p>}
              </div>
              <div>
                <label htmlFor="custom-item-description">Description (optional)</label>
                <textarea
                  id="custom-item-description"
                  value={itemDescription}
                  onChange={e => setItemDescription(e.target.value)}
                  maxLength={300}
                  rows={2}
                  className={INVENTORY_INPUT_CLASS}
                />
              </div>
              <button type="submit" disabled={!customItemName || duplicateItem} className={INVENTORY_BUTTON_CLASS}>
                Add custom item
              </button>
            </form>
          </fieldset>
        </div>
      </div>

      <div className="flex gap-4 mb-8">
        <button
          onClick={() => { soundService.playUi('ui_click'); onCancel(); }}
          disabled={disabled}
          className="px-8 py-3 bg-black/50 border-2 border-[#15ff00]/70 text-xl hover:bg-green-900/50 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          &lt; BACK
        </button>
        <button
          onClick={handleConfirm}
          disabled={!canConfirm}
          className="px-8 py-3 bg-green-900/50 border-2 border-[#15ff00] text-xl hover:bg-green-800/50 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-glow"
        >
          {disabled ? 'ENTERING THE WASTELAND...' : 'ENTER THE WASTELAND'}
        </button>
      </div>
    </div>
  );
};

export default CharacterCreation;
