import React from 'react';
import { Icon } from './MenuIcon';
import type { Quest } from '../types';

interface QuestLogProps {
  quest?: Quest;
  onOpenModal: () => void;
}

export default function QuestLog({ quest, onOpenModal }: QuestLogProps) {
  const next = quest?.objectives.find(obj => !obj.isCompleted);
  return (
    <section className="tracker">
      <button className="rail-link" onClick={onOpenModal} aria-label="Open quest log">
        <Icon name="flag" />Quest log<Icon name="arrow" />
      </button>
      {quest ? (
        <>
          <strong>{quest.name}</strong>
          <p>{next?.description || quest.description}</p>
        </>
      ) : <p>No active quests.</p>}
    </section>
  );
}
