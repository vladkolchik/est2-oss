import React, { useState } from 'react';
import type { StoryEntry } from '../types';
import { FieldDialog, Search } from './FieldGuide';
import { Icon } from './MenuIcon';

const Entry: React.FC<{ entry: StoryEntry }> = ({ entry }) => {
  if (entry.type === 'action') return <p className="player-line"><Icon name="arrow" />{entry.text}</p>;
  if (entry.type === 'error') return <p className="warning">{entry.text}</p>;
  if (entry.type === 'dialogue') return (
    <blockquote><strong>{entry.speaker}</strong>“{entry.text}”</blockquote>
  );
  return <p>{entry.text}</p>;
};

export default function StoryDisplay({ storyHistory, error }: { storyHistory: StoryEntry[]; error: string | null }) {
  const [archive, setArchive] = useState(false);
  const [query, setQuery] = useState('');
  let start = storyHistory.length - 1;
  while (start > 0 && storyHistory[start].type !== 'action') start--;
  const latest = storyHistory.slice(Math.max(start, 0)).filter(e => e.type !== 'error');
  const log = archive ? storyHistory.filter(entry => {
    const text = entry.type === 'dialogue' ? entry.speaker + ' ' + entry.text : entry.text;
    return text.toLowerCase().includes(query.trim().toLowerCase());
  }) : [];

  return (
    <article className="prose">
      <div className="story-bar">
        <h3 className="eyebrow">Current scene</h3>
        <button onClick={() => setArchive(true)}><Icon name="book" />Story history</button>
      </div>
      <div aria-live="polite">
        {latest.map((entry, i) => <Entry key={start + i} entry={entry} />)}
        {!latest.length && !error && <p>Choose your next move or describe it in your own words.</p>}
      </div>
      {archive && <FieldDialog title="Story history" onClose={() => { setArchive(false); setQuery(''); }}>
        <div className="field-inner">
          <Search label="Search dialogue, names and actions" value={query} onChange={setQuery} />
          <div className="prose history">
            {log.map((entry, i) => <Entry key={i} entry={entry} />)}
            {!log.length && <p>No matching entries.</p>}
          </div>
        </div>
      </FieldDialog>}
    </article>
  );
}
