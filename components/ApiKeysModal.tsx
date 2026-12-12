import React, { useEffect, useRef, useState } from 'react';
import { FieldDialog } from './FieldGuide';
import { soundService } from '../services/soundService';
import {
    BYOK_PROVIDERS,
    fetchByokStatus,
    getByokKeys,
    isValidKeyFormat,
    setByokKeys,
    type ByokKeys,
    type ByokProvider,
    type ByokStatus,
} from '../services/byokService';

interface ApiKeysModalProps {
    onClose: () => void;
    // Provider to draw attention to (e.g. after the server rejected or required its key)
    focusProvider?: ByokProvider | null;
    message?: string | null;
}

const ApiKeysModal: React.FC<ApiKeysModalProps> = ({ onClose, focusProvider, message }) => {
    const [draft, setDraft] = useState<ByokKeys>(() => getByokKeys());
    const [saved, setSaved] = useState<ByokKeys>(() => getByokKeys());
    const [visible, setVisible] = useState<Partial<Record<ByokProvider, boolean>>>({});
    const [status, setStatus] = useState<ByokStatus | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const focusRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        let alive = true;
        fetchByokStatus().then((s) => { if (alive) setStatus(s); });
        return () => { alive = false; };
    }, []);

    useEffect(() => {
        focusRef.current?.focus();
    }, []);


    const invalid = BYOK_PROVIDERS.filter(({ id }) => {
        const value = (draft[id] || '').trim();
        return value && !isValidKeyFormat(value);
    });
    const dirty = BYOK_PROVIDERS.some(({ id }) => (draft[id] || '').trim() !== (saved[id] || ''));

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (invalid.length) return;
        soundService.playUi('ui_menu_ok');
        setByokKeys(draft);
        const stored = getByokKeys();
        setSaved(stored);
        setNotice(BYOK_PROVIDERS.every(({ id }) => (stored[id] || '') === (draft[id] || '').trim())
            ? 'Keys saved on this device.' : 'Storage unavailable. Keys did not save.');
    };

    const handleClearAll = () => {
        soundService.playUi('ui_click');
        setByokKeys({});
        const stored = getByokKeys();
        setSaved(stored);
        setDraft(stored);
        setNotice(Object.keys(stored).length ? 'Could not clear storage.' : 'All keys removed from this device.');
    };

    const coveredBy = (id: ByokProvider) =>
        BYOK_PROVIDERS.find(p => p.id !== id && p.covers?.includes(id) && saved[p.id]);

    const badgeFor = (id: ByokProvider) => {
        if (saved[id]) return 'Your key';
        const via = coveredBy(id);
        if (via) return 'Via ' + via.label;
        if (status?.providers?.[id]?.serverKey && !status.required) return 'Server key';
        return status ? 'Not set' : '';
    };

    return (
        <FieldDialog title="API keys" onClose={onClose}>
            <form onSubmit={handleSave} className="key-form">
                <div className="field-inner">
                    <p>{status?.required
                        ? 'Add one key for narration: OpenRouter, DeepSeek or Gemini. Other providers are optional.'
                        : 'Optional. Personal keys replace server keys and usage is billed to you.'}
                        {' '}Keys are stored in this browser and sent to the game server with each request.</p>
                    {message && <p role="alert" className="warning">{message}</p>}
                    {BYOK_PROVIDERS.map(provider => {
                        const id = provider.id;
                        const inputId = 'byok-' + id;
                        const value = draft[id] || '';
                        const invalidKey = invalid.some(p => p.id === id);
                        return (
                            <section key={id} className={focusProvider === id ? 'needs-key' : ''}>
                                <label htmlFor={inputId}>{provider.label}<span className="note">{badgeFor(id)}</span></label>
                                <p>{provider.usedFor}. <a href={provider.keyUrl} target="_blank" rel="noopener noreferrer">Get key</a></p>
                                <div className="in-line">
                                    <input id={inputId} ref={focusProvider === id ? focusRef : undefined} value={value}
                                        type={visible[id] ? 'text' : 'password'} placeholder={provider.placeholder}
                                        autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
                                        aria-invalid={invalidKey} onChange={event => {
                                            setNotice(null);
                                            setDraft(prev => ({ ...prev, [id]: event.target.value }));
                                        }} />
                                    <button type="button" className="tool"
                                        aria-label={(visible[id] ? 'Hide ' : 'Show ') + provider.label + ' key'}
                                        onClick={() => setVisible(prev => ({ ...prev, [id]: !prev[id] }))}>{visible[id] ? 'Hide' : 'Show'}</button>
                                    {value && <button type="button" className="tool danger" aria-label={'Remove ' + provider.label + ' key'}
                                        onClick={() => { setNotice(null); setDraft(prev => ({ ...prev, [id]: '' })); }}>Clear</button>}
                                </div>
                                {invalidKey && <p className="warning">Enter a printable key without spaces, up to 512 characters.</p>}
                            </section>
                        );
                    })}
                </div>
                <div className="field-buttons">
                    <button className="tool primary" disabled={!dirty || invalid.length > 0}>Save keys</button>
                    <button className="tool danger" type="button" onClick={() => {
                        if (window.confirm('Remove all provider keys from this browser?')) handleClearAll();
                    }}>Clear all</button>
                    {notice && <p role="status">{notice}</p>}
                </div>
            </form>
        </FieldDialog>
    );
};

export default ApiKeysModal;
