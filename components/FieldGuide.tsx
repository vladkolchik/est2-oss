import React, { useId, useLayoutEffect, useRef } from 'react';
import { Icon } from './MenuIcon';
import atlas from '../assets/field-guide.webp';

const bands = { road: 0, kit: 350, terrain: 700, dusk: 1050 };

// One illustrated plate, four independent panoramic panels. Keep the seams out
// of view while letting narrow screens crop horizontally, not stretch the art.
export function Panorama({ band, align = 'xMidYMid' }: { band: keyof typeof bands; align?: string }) {
  return (
    <svg aria-hidden="true" className="panorama" viewBox={`0 ${bands[band] + 2} 1122 346`}
      preserveAspectRatio={align + ' slice'}>
      <image href={atlas} width="1122" height="1402" />
    </svg>
  );
}

interface DialogProps {
  title: string;
  onClose?: () => void;
  className?: string;
  children?: React.ReactNode;
}

// Native modal focus trap and Escape handling. An allocation that cannot be
// dismissed (level up) deliberately supplies no onClose.
export function FieldDialog({ title, onClose, className = '', children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <div className="outpost dialog-host">
      <dialog ref={ref} aria-labelledby={titleId} className={'field-dialog ' + className}
        onCancel={e => { e.preventDefault(); onClose?.(); }}
        onClick={e => {
          if (e.target !== e.currentTarget) return;
          const box = e.currentTarget.getBoundingClientRect();
          if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) onClose?.();
        }}>
        <header className="dialog-heading">
          <h2 id={titleId}>{title}</h2>
          {onClose && <button type="button" onClick={onClose} aria-label={'Close ' + title}><Icon name="close" /></button>}
        </header>
        {children}
      </dialog>
    </div>
  );
}

export function Search({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="find-box">
      <Icon name="search" />
      <input type="search" aria-label={label} placeholder={label} value={value}
        autoComplete="off" onChange={event => onChange(event.target.value)} />
    </div>
  );
}
