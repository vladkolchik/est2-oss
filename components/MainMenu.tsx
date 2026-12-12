import React, { useEffect, useRef, useState } from 'react';
import { GAME_TITLE } from '../constants';
import { readLocalSave } from '../services/sessionService';
import { Icon } from './MenuIcon';
import SessionBrowser from './SessionBrowser';

interface MainMenuProps {
  onNew: () => void;
  onLoad: () => void;
  onContinue: (sessionId: string) => void;
  onKeys: () => void;
  needsKey: boolean;
  volume: number;
  muted: boolean;
  onVolume: (volume: number) => void;
  onMute: () => void;
  disabled: boolean;
  error: string | null;
  hasDraft: boolean;
}

// Do not adopt a session or change the save while previewing its contents.
function previewSave() {
  try {
    const save = readLocalSave();
    if (!save) return null;
    const { player, location, turnNo, quests } = save.gameState;
    const quest = Array.isArray(quests) ? quests.find(q => q?.status === 'active') : undefined;
    return {
      title: [player.name || 'Unnamed drifter', player.level && 'Lv. ' + player.level, player.hp && player.hp + ' HP'].filter(Boolean).join('  ·  '),
      place: [location.name, turnNo && 'Turn ' + turnNo].filter(Boolean).join('  ·  '),
      objective: typeof quest?.name === 'string' ? quest.name : '',
      dead: player.isDead,
    };
  } catch {
    return 'unreadable';
  }
}

export default function MainMenu(props: MainMenuProps) {
  const [save, setSave] = useState(previewSave);
  const [panel, setPanel] = useState<'cloud' | 'guide' | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [title, subtitle] = GAME_TITLE.split(' ');
  const volume = Math.round(props.volume * 100) + '%';

  useEffect(() => {
    const refresh = () => setSave(previewSave());
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  useEffect(() => {
    if (panel) dialog.current?.showModal();
  }, [panel]);

  return (
    <main className="outpost start-screen">
      <header className="start-top">
        <div className="brand"><Icon name="compass" /> EST2</div>
        <div className="menu-sound">
          <button onClick={props.onMute} title={props.muted ? 'Unmute music' : 'Mute music'}
            aria-label={props.muted ? 'Unmute music' : 'Mute music'}>
            <Icon name={props.muted ? 'muted' : 'volume'} />
          </button>
          <input id="menu-volume" aria-label="Menu volume" type="range" min="0" max="1" step="0.01"
            value={props.volume} aria-valuetext={volume}
            onChange={event => props.onVolume(event.currentTarget.valueAsNumber)} />
          <span aria-hidden="true">{volume}</span>
        </div>
      </header>

      <section className="start-content" aria-labelledby="game-title">
        <h1 id="game-title">{title} <span>{subtitle}</span></h1>
        <div className="start-menu">
          {save && save !== 'unreadable' && (
            <button onClick={props.onLoad} disabled={props.disabled}
              className={'start-action ' + (!save.dead ? 'primary' : '')}>
              <Icon name="play" /><span>{save.dead ? 'Last save · Deceased' : 'Continue'}
                <small>{save.title}<br />{save.place}</small>
                {save.objective && <small>Quest: {save.objective}</small>}
              </span><Icon name="arrow" />
            </button>
          )}
          <button onClick={props.onNew} disabled={props.disabled}
            className={'start-action ' + (!save || save === 'unreadable' || save.dead ? 'primary' : '')}>
            <Icon name="plus" /><span>New game{props.hasDraft && <small>Resume your character draft</small>}</span><Icon name="arrow" />
          </button>
          <button className="start-action" onClick={() => setPanel('cloud')} disabled={props.disabled}>
            <Icon name="cloud" /><span>Cloud sessions</span><Icon name="arrow" />
          </button>
          <button className="start-action" onClick={props.onKeys} disabled={props.disabled}>
            <Icon name="key" /><span>API keys{props.needsKey && <small>Narration key needed to start</small>}</span><Icon name="arrow" />
          </button>
        </div>
        {save === 'unreadable' && <p className="menu-error" role="status">Local save unavailable. Check browser storage or try cloud sessions.</p>}
        {props.error && !panel && <p className="menu-error" role="alert">{props.error}</p>}
      </section>

      <footer className="start-bottom">
        <button onClick={() => setPanel('guide')} disabled={props.disabled}><Icon name="book" /> Field guide</button>
        <span>Mojave Desert</span>
      </footer>

      <dialog className="menu-dialog" ref={dialog} onClose={() => setPanel(null)} aria-labelledby="panel-title">
        <header>
          <h2 id="panel-title">{panel === 'cloud' ? 'Cloud sessions' : 'Field guide'}</h2>
          <button aria-label="Close" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
        </header>
        {panel === 'cloud' && (
          <>
            <SessionBrowser disabled={props.disabled} onContinue={props.onContinue} />
            {props.disabled && <p role="status">Loading session…</p>}
            {props.error && <p className="menu-error" role="alert">{props.error}</p>}
          </>
        )}
        {panel === 'guide' && (
          <dl>
            <dt>Choose an origin</dt>
            <dd>Try Lone Wanderer for a ready-made start, or write your own history. Switching origins keeps your edits in this tab.</dd>
            <dt>Tell the world what you do</dt>
            <dd>Pick a suggested action or type your own. Use @ to refer to someone, somewhere or something you’ve encountered.</dd>
            <dt>Keep your place</dt>
            <dd>Save in the game header to update the single slot on this device. Cloud sessions need a separate access code.</dd>
            <dt>Before the first turn</dt>
            <dd>The AI narrator needs a connection. If the server requires your own API key, add OpenRouter, DeepSeek or Gemini. Your provider may charge for use.</dd>
          </dl>
        )}
      </dialog>
    </main>
  );
}
