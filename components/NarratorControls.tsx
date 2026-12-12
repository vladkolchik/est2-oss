import React, { useState, useEffect, useRef } from 'react';
import { FieldDialog } from './FieldGuide';
import { Icon } from './MenuIcon';
import { ttsService, NarratorState, TTSProvider } from '../services/ttsService';
import { soundService } from '../services/soundService';

interface NarratorControlsProps {
    text: string;
    isEnabled: boolean;
    onToggleEnabled: () => void;
    onSpeakingChange?: (speaking: boolean) => void;
    // Optional structured sequence to narrate in order (narrative + dialogues)
    sequence?: Array<{ type: 'narrative' | 'dialogue'; text: string; gender?: 'male' | 'female' | 'unknown'; speaker?: string }>
    // Unique id for current message batch to avoid interrupting with same batch
    sequenceId?: string;
}

const NarratorControls: React.FC<NarratorControlsProps> = ({ 
    text, 
    isEnabled, 
    onToggleEnabled,
    onSpeakingChange,
    sequence,
    sequenceId
}) => {
    const [narratorState, setNarratorState] = useState<NarratorState>({
        isPlaying: false,
        isPaused: false,
        currentAudio: null,
        currentText: '',
        provider: TTSProvider.GEMINI,
        sequenceActive: false,
        sequenceIndex: -1,
        sequenceLength: 0,
    });
    const [isLoading, setIsLoading] = useState(false);
    const isSpeaking = isEnabled && (isLoading || (!narratorState.isPaused && (narratorState.isPlaying || narratorState.sequenceActive)));
    useEffect(() => {
        onSpeakingChange?.(isSpeaking);
    }, [isSpeaking, onSpeakingChange]);
    const [error, setError] = useState<string | null>(null);
    const [isOpen, setOpen] = useState(false);
    const [isAutoMode, setIsAutoMode] = useState<boolean>(() => {
        try { return localStorage.getItem('narrator-auto-mode') === '1'; } catch { return false; }
    });
    const [lastNarrated, setLastNarrated] = useState<string>('');
    const lastSequenceIdRef = useRef<string | undefined>(undefined);
    const [selectedProvider, setSelectedProvider] = useState<TTSProvider>(() => {
        try {
            const saved = localStorage.getItem('narrator-provider') as TTSProvider | null;
            return saved && Object.values(TTSProvider).includes(saved) ? saved : TTSProvider.GEMINI;
        } catch {
            return TTSProvider.GEMINI;
        }
    });

    // Initialize provider on mount
    useEffect(() => {
        ttsService.setProvider(selectedProvider);
    }, [selectedProvider]);

    // Update narrator state periodically
    useEffect(() => {
        const interval = setInterval(() => {
            setNarratorState(ttsService.getState());
        }, 100);

        return () => clearInterval(interval);
    }, []);

    // Auto-speak when new narrative text/sequence arrives
    useEffect(() => {
        const tryAutoSpeak = async () => {
            if (!isEnabled || !isAutoMode) return;
            // If we have a structured sequence, prefer it over plain text
            if (sequence && sequence.length > 0) {
                // If the same batch ID is received, append without interrupting
                if (sequenceId && lastSequenceIdRef.current === sequenceId) {
                    try {
                        await ttsService.speakSequence(sequence.map(seg => ({
                            text: seg.text,
                            role: seg.type === 'narrative' ? 'narrator' : 'npc',
                            gender: seg.gender,
                            speaker: seg.speaker,
                        })), { provider: selectedProvider, sequenceId, appendIfSameId: true });
                        return;
                    } catch (err) {
                        // fall through to start fresh
                    }
                }
                try {
                    setIsLoading(true);
                    setError(null);
                    ttsService.stopAudio();
                    // Map to TTS segments
                    await ttsService.speakSequence(sequence.map(seg => ({
                        text: seg.text,
                        role: seg.type === 'narrative' ? 'narrator' : 'npc',
                        gender: seg.gender,
                        speaker: seg.speaker,
                    })), { provider: selectedProvider, sequenceId });
                    setLastNarrated('sequence');
                    lastSequenceIdRef.current = sequenceId;
                } catch (err) {
                    const msg = err instanceof Error ? err.message : 'Failed to auto narrate sequence';
                    setError(msg);
                } finally {
                    setIsLoading(false);
                }
                return;
            }

            const t = (text || '').trim();
            if (!t || t === lastNarrated) return;
            try {
                setIsLoading(true);
                setError(null);
                // Interrupt current playback and speak latest
                ttsService.stopAudio();
                await ttsService.speakText(t, { provider: selectedProvider });
                setLastNarrated(t);
            } catch (err) {
                const msg = err instanceof Error ? err.message : 'Failed to auto narrate';
                setError(msg);
            } finally {
                setIsLoading(false);
            }
        };
        tryAutoSpeak();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [text, isEnabled, isAutoMode, JSON.stringify(sequence || [])]);

    const handleToggleAuto = () => {
        setIsAutoMode(prev => {
            const next = !prev;
            try { localStorage.setItem('narrator-auto-mode', next ? '1' : '0'); } catch {}
            return next;
        });
    };

    const handleProviderChange = (provider: TTSProvider) => {
        setSelectedProvider(provider);
        ttsService.setProvider(provider);
        try { localStorage.setItem('narrator-provider', provider); } catch {}
        console.log(`🔧 Switched to ${provider} TTS provider`);
    };

    const handlePlay = async () => {
        if (!isEnabled) return;

        setIsLoading(true);
        setError(null);

        try {
            // If currently paused, resume playback immediately
            if (narratorState.isPaused) {
                ttsService.resumeAudio();
                return;
            }
            // If we have a structured sequence, play it
            if (sequence && sequence.length > 0) {
                await ttsService.speakSequence(sequence.map(seg => ({
                    text: seg.text,
                    role: seg.type === 'narrative' ? 'narrator' : 'npc',
                    gender: seg.gender,
                    speaker: seg.speaker,
                })), { provider: selectedProvider, sequenceId });
                lastSequenceIdRef.current = sequenceId;
                return;
            }

            if (!text.trim()) return;
            await ttsService.speakText(text, { provider: selectedProvider });
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to play narration';
            setError(errorMessage);
            console.error('Narrator error:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handlePause = () => {
        ttsService.pauseAudio();
    };

    const handleStop = () => {
        ttsService.stopAudio();
        setError(null);
    };

    const handleToggleNarrator = () => {
        if (narratorState.isPlaying) {
            handleStop();
        }
        onToggleEnabled();
    };

    const providers = [
        [TTSProvider.GEMINI, 'Gemini'],
        [TTSProvider.CHIRP, 'Chirp 3 HD'],
        [TTSProvider.ELEVENLABS, 'ElevenLabs'],
        [TTSProvider.SILERO, 'Silero · Local'],
    ] as const;
    const { isPlaying, isPaused, currentAudio, sequenceIndex, sequenceLength } = narratorState;

    return (
        <>
            <button type="button" className="nav-action" aria-label="Narrator controls" aria-haspopup="dialog"
                data-playing={isSpeaking} onClick={() => { soundService.playUi('ui_menu_ok'); setOpen(true); }}>
                <Icon name="mic" /><span>Narrator</span>
            </button>
            {isOpen && (
                <FieldDialog title="Narrator" className="audio-panel" onClose={() => setOpen(false)}>
                    <div className="field-inner">
                        <label className="option"><input type="checkbox" checked={isEnabled} onChange={handleToggleNarrator} />Enable narrator</label>
                        <label className="option"><input type="checkbox" checked={isAutoMode} onChange={handleToggleAuto} />Read new turns automatically</label>
                        <p>Cloud voices may use provider credits. Choose a preferred voice service below.</p>
                        <div className="chooser">
                            {providers.map(([id, name]) => (
                                <button key={id} onClick={() => handleProviderChange(id)} aria-pressed={selectedProvider === id}>
                                    {name}
                                    {narratorState.provider === id && isPlaying && <small>Playing</small>}
                                </button>
                            ))}
                        </div>
                        {isEnabled && (
                            <>
                                {narratorState.sequenceActive && (
                                    <div className="field-buttons">
                                        <button className="tool" disabled={sequenceIndex <= 0 || !currentAudio}
                                            onClick={() => ttsService.prev()} aria-label="Previous segment"><Icon name="back" /></button>
                                        <span>{Math.max(0, sequenceIndex + 1)} / {sequenceLength}</span>
                                        <button className="tool" disabled={sequenceIndex < 0 || !currentAudio || sequenceIndex >= sequenceLength - 1}
                                            onClick={() => ttsService.next()} aria-label="Next segment"><Icon name="arrow" /></button>
                                    </div>
                                )}
                                <div className="field-buttons">
                                    {isPlaying && !isPaused
                                        ? <button className="tool" onClick={handlePause}>Pause</button>
                                        : <button className="tool primary" onClick={handlePlay}
                                            disabled={isLoading || (!isPaused && !text.trim() && !sequence?.length)}>
                                            {isLoading ? 'Generating…' : isPaused ? 'Resume' : 'Play'}
                                        </button>}
                                    {(isPlaying || isPaused) && <button className="tool" onClick={handleStop}>Stop</button>}
                                </div>
                            </>
                        )}
                        {error && <p role="alert" className="warning">{error}</p>}
                    </div>
                </FieldDialog>
            )}
        </>
    );
};

export default NarratorControls;
