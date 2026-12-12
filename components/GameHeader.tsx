
import React, { useState, useEffect } from 'react';
import { FieldDialog } from './FieldGuide';
import { Icon } from './MenuIcon';
import NarratorControls from './NarratorControls';
import RadioControls from './RadioControls';
import { ttsService } from '../services/ttsService';
import { soundService } from '../services/soundService';
import type { RadioFeed } from '../services/radioNews';

interface GameHeaderProps {
  title: string;
  onReturn: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onSaveGame: () => void;
  saveMessage: string;
  onOpenApiKeys: () => void;
  isImageGenEnabled: boolean;
  onToggleImageGen: () => void;
  imageMode: 'sketch' | 'ai';
  onToggleImageMode: () => void;
  narratorText: string;
  narratorSequence?: Array<{ type: 'narrative' | 'dialogue'; text: string; gender?: 'male' | 'female' | 'unknown'; speaker?: string }>;
  narratorSequenceId?: string;
  // Radio wiring
  onRadioPlayingChange?: (isPlaying: boolean) => void;
  radioFeed: RadioFeed;
  radioEpoch: number;
  isTurnPending: boolean;
}

const GameHeader: React.FC<GameHeaderProps> = ({ title, onReturn, isMuted, onToggleMute, onSaveGame, saveMessage, onOpenApiKeys, isImageGenEnabled, onToggleImageGen, imageMode, onToggleImageMode, narratorText, narratorSequence, narratorSequenceId, onRadioPlayingChange, radioFeed, radioEpoch, isTurnPending }) => {
  const [isNarratorEnabled, setIsNarratorEnabled] = useState(false);
  const [isNarratorSpeaking, setIsNarratorSpeaking] = useState(false);
  const [isSoundOpen, setIsSoundOpen] = useState(false);
  const [radioVolume, setRadioVolume] = useState<number>(() => { try { return Number(localStorage.getItem('radio-volume') || '0.6'); } catch { return 0.6; } });
  const [narratorVolume, setNarratorVolume] = useState<number>(() => { try { return Number(localStorage.getItem('narrator-volume') || '0.8'); } catch { return 0.8; } });
  const [ambientVolume, setAmbientVolume] = useState<number>(() => { try { return Number(localStorage.getItem('ambient-volume') || '0.6'); } catch { return 0.6; } });
  const [uiVolume, setUiVolume] = useState<number>(() => { try { return Number(localStorage.getItem('ui-volume') || '0.8'); } catch { return 0.8; } });

  // User-driven change: persist and broadcast so the RadioControls slider follows
  const changeRadioVolume = (v: number) => {
    setRadioVolume(v);
    try { localStorage.setItem('radio-volume', String(v)); } catch {}
    window.dispatchEvent(new CustomEvent('radio-volume-change', { detail: { volume: v } }));
  };

  // Follow radio volume changes made elsewhere (RadioControls slider, save restore)
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as { volume?: number };
      if (typeof detail?.volume === 'number') setRadioVolume(detail.volume);
    };
    window.addEventListener('radio-volume-change', handler as EventListener);
    return () => window.removeEventListener('radio-volume-change', handler as EventListener);
  }, []);

  // Apply narrator volume immediately
  useEffect(() => {
    try { localStorage.setItem('narrator-volume', String(narratorVolume)); } catch {}
    try { ttsService.setNarratorVolume(narratorVolume); } catch {}
  }, [narratorVolume]);

  // Persist ambient/action volume and notify listeners (App ambience, SFX, etc.)
  useEffect(() => { 
    try { localStorage.setItem('ambient-volume', String(ambientVolume)); } catch {}
    window.dispatchEvent(new CustomEvent('ambient-volume-change', { detail: { volume: ambientVolume } }));
    // Reuse same value for action SFX volume for now
    window.dispatchEvent(new CustomEvent('action-volume-change', { detail: { volume: ambientVolume } }));
  }, [ambientVolume]);
  useEffect(() => { 
    try { localStorage.setItem('ui-volume', String(uiVolume)); } catch {}
    window.dispatchEvent(new CustomEvent('ui-volume-change', { detail: { volume: uiVolume } }));
  }, [uiVolume]);
  const sliders = [
    ['Radio', radioVolume, changeRadioVolume],
    ['Narrator', narratorVolume, setNarratorVolume],
    ['Ambience & actions', ambientVolume, setAmbientVolume],
    ['Interface', uiVolume, setUiVolume],
  ] as const;

  return (
    <header className="masthead">
      <h1 aria-label={title}><Icon name="compass" /><span>{title}</span><b>EST2</b></h1>
      <nav aria-label="Game controls">
        <NarratorControls text={narratorText} isEnabled={isNarratorEnabled}
          onToggleEnabled={() => setIsNarratorEnabled(prev => !prev)}
          onSpeakingChange={setIsNarratorSpeaking} sequence={narratorSequence} sequenceId={narratorSequenceId} />
        <RadioControls key={radioEpoch} isMutedGlobal={isMuted} onRadioPlayingChange={onRadioPlayingChange}
          feed={radioFeed} isBulletinBlocked={isTurnPending || isNarratorSpeaking} />
        <button className="nav-action" onClick={() => { soundService.playUi('ui_toggle'); setIsSoundOpen(true); }}
          aria-label="Game settings" aria-haspopup="dialog">
          <Icon name={isMuted ? 'muted' : 'sliders'} /><span>Settings</span>
        </button>
        <button className="nav-action save" aria-label="Save game" disabled={isTurnPending}
          onClick={() => { soundService.playUi('ui_menu_ok'); onSaveGame(); }}>
          <Icon name="save" /><span>Save</span>
        </button>
        {saveMessage && <span className="save-toast" role="status">{saveMessage}</span>}
      </nav>
      {isSoundOpen && (
        <FieldDialog title="Game settings" className="audio-panel" onClose={() => setIsSoundOpen(false)}>
          <div className="field-inner">
            <div className="rail-link">Sound <button className="tool" onClick={onToggleMute}>{isMuted ? 'Unmute' : 'Mute'}</button></div>
            {sliders.map(([label, value, setValue]) => (
              <div key={label}>
                <label htmlFor={'vol-' + label.split(' ')[0]}>{label}<span>{Math.round(value * 100)}%</span></label>
                <input id={'vol-' + label.split(' ')[0]} type="range" min={0} max={1} step={0.01} value={value}
                  onChange={event => setValue(event.currentTarget.valueAsNumber)} />
              </div>
            ))}
            <button className="tool" onClick={() => sliders.forEach(([, , setValue]) => setValue(0))}>Set all volumes to zero</button>
            <label className="option"><input type="checkbox" checked={isImageGenEnabled}
              onChange={onToggleImageGen} />Illustrate new scenes</label>
            {isImageGenEnabled && <>
              <div className="filters">
                <button aria-pressed={imageMode === 'sketch'} onClick={() => imageMode !== 'sketch' && onToggleImageMode()}>Sketch</button>
                <button aria-pressed={imageMode === 'ai'} onClick={() => imageMode !== 'ai' && onToggleImageMode()}>AI image</button>
              </div>
              <p>Sketch draws the scene from a text model’s description. AI images may cost more per turn.</p>
            </>}
            <div className="field-buttons">
              <button className="tool" onClick={() => { setIsSoundOpen(false); onOpenApiKeys(); }}>
                <Icon name="key" />API keys
              </button>
              <button className="tool" disabled={isTurnPending} onClick={onReturn}><Icon name="back" />Main menu</button>
            </div>
          </div>
        </FieldDialog>
      )}
    </header>
  );
};

export default GameHeader;
