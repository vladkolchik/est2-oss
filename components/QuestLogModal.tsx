import React, { useState } from 'react';
import type { Quest } from '../types';
import { FieldDialog, Panorama, Search } from './FieldGuide';
import { Icon } from './MenuIcon';

interface QuestLogModalProps {
  quests: Quest[];
  tracked?: string;
  onTrack: (name: string) => void;
  onClose: () => void;
}

const tabs = ['active', 'completed', 'failed', 'all'] as const;

export default function QuestLogModal({ quests, tracked, onTrack, onClose }: QuestLogModalProps) {
  const [tab, setTab] = useState<typeof tabs[number]>('active');
  const [filter, setFilter] = useState('');
  const visible = quests.filter(q => (tab === 'all' || q.status === tab) &&
    [q.name, q.description, ...q.objectives.map(o => o.description)].join(' ').toLowerCase().includes(filter.trim().toLowerCase()));

  return (
    <FieldDialog title="Quest log" onClose={onClose}>
      <div className="journal-cover"><Panorama band="kit" /></div>
      <div className="field-inner">
        <Search label="Filter quests" value={filter} onChange={setFilter} />
        <div className="filters">
          {tabs.map(name => <button key={name} onClick={() => setTab(name)} aria-pressed={tab === name}>
            {name} <span>{name === 'all' ? quests.length : quests.filter(q => q.status === name).length}</span>
          </button>)}
        </div>
        {visible.map(q => (
          <article className="quest" key={q.name}>
            <div className="eyebrow">{q.status} · {q.objectives.filter(o => o.isCompleted).length} / {q.objectives.length} objectives</div>
            <h3>{q.name}</h3>
            <p>{q.description}</p>
            <ul>{q.objectives.map((obj, index) => (
              <li key={index}>{obj.isCompleted ? <><Icon name="check" /><s>{obj.description}</s></> :
                <><span aria-hidden="true">◇</span>{obj.description}</>}</li>
            ))}</ul>
            {q.status === 'active' && <button className="tool" aria-pressed={tracked === q.name}
              disabled={tracked === q.name} onClick={() => onTrack(q.name)}>
              <Icon name="flag" />{tracked === q.name ? 'Tracked' : 'Track quest'}
            </button>}
          </article>
        ))}
        {!visible.length && <p>{quests.length ? 'No matching quests. Try another filter.' : 'No quests recorded yet.'}</p>}
      </div>
    </FieldDialog>
  );
}
