import React from 'react';

interface ActionButtonsProps {
  actions: string[];
  onAction: (action: string) => void;
  disabled: boolean;
}

export default function ActionButtons({ actions, onAction, disabled }: ActionButtonsProps) {
  if (!actions.length) return null;
  return (
    <div className="choices" aria-label="Suggested actions" role="group">
      {actions.map((action, index) => (
        <button key={index} onClick={() => onAction(action)} disabled={disabled}>
          <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{action}
        </button>
      ))}
    </div>
  );
}
