import { CHARACTER_PRESETS, SPECIAL_CREATION_BUDGET, type CharacterPreset } from '../characterPresets.ts';
import type { InventoryItem, SPECIAL } from '../types';

export const STATS = Object.keys(CHARACTER_PRESETS[0].special) as Array<keyof SPECIAL>;

export function pointsLeft(special: SPECIAL) {
  return SPECIAL_CREATION_BUDGET - STATS.reduce((sum, key) => sum + special[key], 0);
}

// Keep edits as close as possible to the selected build. Fill deficits evenly,
// or trim the highest values first when switching back from unlimited mode.
export function rebalance(special: SPECIAL): SPECIAL {
  const result = { ...special };
  let remaining = pointsLeft(result);
  while (remaining !== 0) {
    const direction = Math.sign(remaining);
    const key = STATS.reduce((a, b) => direction * (result[a] - result[b]) <= 0 ? a : b);
    result[key] += direction;
    remaining -= direction;
  }
  return result;
}

export function newDraft(preset: CharacterPreset) {
  return {
    name: preset.defaultName,
    background: preset.background,
    special: preset.special,
    inventory: preset.inventory,
    limitPoints: true,
    source: preset.id === 'custom' ? 'custom' as const : 'catalog' as const,
    gearName: '',
    itemName: '',
    itemDescription: '',
  };
}

export type Draft = ReturnType<typeof newDraft>;
export interface Editor {
  selected: string;
  drafts: Record<string, Draft>;
}

// Session-only: no new save slot, no network, no drafts left on a shared device
// after closing the tab. Ignore damaged/obsolete entries independently.
const KEY = 'est2-character-drafts-v1';

function isDraft(d: Draft): boolean {
  const short = (s: unknown, n: number) => typeof s === 'string' && s.length <= n;
  return !!d && short(d.name, 40) && short(d.background, 600) &&
    typeof d.limitPoints === 'boolean' && (d.source === 'catalog' || d.source === 'custom') &&
    short(d.gearName, 80) && short(d.itemName, 80) && short(d.itemDescription, 300) &&
    STATS.every(key => Number.isInteger(d.special?.[key]) && d.special[key] >= 1 && d.special[key] <= 10) &&
    Array.isArray(d.inventory) && d.inventory.every((item: InventoryItem) =>
      item && short(item.name, 80) && short(item.description, 300));
}

export function loadEditor(): Editor {
  const editor: Editor = { selected: CHARACTER_PRESETS[0].id, drafts: {} };
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    if (saved) {
      for (const { id } of CHARACTER_PRESETS) {
        if (saved.selected === id) editor.selected = id;
        const draft = saved.drafts?.[id];
        if (isDraft(draft)) editor.drafts[id] = draft;
      }
    }
  } catch { /* Editing still works without browser storage. */ }
  return editor;
}

export function saveEditor(editor: Editor | null) {
  try {
    if (editor) sessionStorage.setItem(KEY, JSON.stringify(editor));
    else sessionStorage.removeItem(KEY);
  } catch { /* Quota or private browsing. */ }
}
