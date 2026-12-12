
import React, { useCallback, useEffect, useState } from 'react';
import { soundService } from '../services/soundService';
import {
    listSessions,
    renameSession,
    deleteSession,
    getStoredAccessKey,
    setStoredAccessKey,
    SessionApiError,
    type SessionSummary,
} from '../services/sessionService';

interface SessionBrowserProps {
    onContinue: (sessionId: string) => void;
    disabled: boolean;
}

function formatDate(iso: string): string {
    try {
        return new Date(iso).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' });
    } catch {
        return iso;
    }
}

function sessionLabel(session: SessionSummary): string {
    return session.name || `Vault Log #${session.sessionId.slice(0, 8)}`;
}

const SessionBrowser: React.FC<SessionBrowserProps> = ({ onContinue, disabled }) => {
    const [hasKey, setHasKey] = useState<boolean>(() => !!getStoredAccessKey());
    const [keyInput, setKeyInput] = useState('');
    const [sessions, setSessions] = useState<SessionSummary[] | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [unavailable, setUnavailable] = useState(false);

    const loadSessions = useCallback(async () => {
        setIsLoading(true);
        setUnavailable(false);
        setError(null);
        try {
            const list = await listSessions();
            setSessions(list);
        } catch (e) {
            if (e instanceof SessionApiError && e.status === 401) {
                setStoredAccessKey(null);
                setHasKey(false);
                setSessions(null);
                setError('Access denied. Check the access code.');
            } else if (e instanceof SessionApiError && (e.status === 503 || e.status === 0)) {
                // Keep Refresh available in case of transient failure.
                setUnavailable(true);
            } else {
                setError((e as Error).message);
            }
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (hasKey) {
            loadSessions();
        }
    }, [hasKey, loadSessions]);

    const handleConnect = (e: React.FormEvent) => {
        e.preventDefault();
        const key = keyInput.trim();
        if (!key) return;
        soundService.playUi('ui_menu_ok');
        setStoredAccessKey(key);
        setKeyInput('');
        setHasKey(true);
    };

    const handleRename = async (session: SessionSummary) => {
        const name = window.prompt('New session name:', session.name || '');
        if (name === null) return;
        try {
            await renameSession(session.sessionId, name);
            await loadSessions();
        } catch (e) {
            setError((e as Error).message);
        }
    };

    const handleDelete = async (session: SessionSummary) => {
        const confirmed = window.confirm(
            `Delete "${sessionLabel(session)}" permanently? This erases its whole story and long-term memory.`
        );
        if (!confirmed) return;
        try {
            await deleteSession(session.sessionId);
            await loadSessions();
        } catch (e) {
            setError((e as Error).message);
        }
    };

    return (
        <div className="session-panel">
            {unavailable && <p role="status">Cloud sessions are unavailable. Check the server connection or try again.</p>}
            {hasKey && (
                <button className="tool" onClick={loadSessions} disabled={disabled || isLoading}>
                    {isLoading ? 'Scanning…' : 'Refresh'}
                </button>
            )}
            {!hasKey ? (
                <form onSubmit={handleConnect}>
                    <label htmlFor="access-code">Cloud access code</label>
                    <div className="in-line">
                        <input id="access-code" type="password" autoComplete="off" value={keyInput}
                            onChange={e => setKeyInput(e.target.value)} />
                        <button className="tool" type="submit" disabled={!keyInput.trim()}>Connect</button>
                    </div>
                </form>
            ) : sessions?.length ? (
                <ul>
                    {sessions.map(session => (
                        <li key={session.sessionId}>
                            <strong>{sessionLabel(session)} {session.isDead && '[DECEASED]'}</strong>
                            <p>{session.level ? `Lv. ${session.level} · ` : ''}
                                {session.location ? `${session.location} · ` : ''}
                                {session.turnCount} turns · {formatDate(session.lastPlayedAt)}</p>
                            <div className="in-line">
                                <button
                                    onMouseEnter={() => soundService.playUi('ui_menu_focus')}
                                    onClick={() => { soundService.playUi('ui_menu_ok'); onContinue(session.sessionId); }}
                                    disabled={disabled || isLoading}
                                    className="tool primary"
                                >Continue</button>
                                <button onClick={() => handleRename(session)} disabled={disabled || isLoading} className="tool">Rename</button>
                                <button onClick={() => handleDelete(session)} disabled={disabled || isLoading} className="tool">Delete</button>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : !isLoading && !unavailable && !error && <p>No cloud sessions yet.</p>}
            {error && <p className="menu-error" role="alert">{error}</p>}
        </div>
    );
};

export default SessionBrowser;
