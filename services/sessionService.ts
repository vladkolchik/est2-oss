import type { GameState, GameTurnUpdate, StoryEntry } from '../types';
import type { RadioFeed } from './radioNews';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || (import.meta.env.PROD ? '' : 'http://localhost:3001');

const ACCESS_KEY_STORAGE_KEY = 'gemini-fallout-rpg-accesskey';
const LOCAL_SAVE_KEY = 'est2-local-save-v1';
const LEGACY_GAME_STATE_KEY = 'gemini-fallout-rpg-gamestate';
const LEGACY_STORY_KEY = 'gemini-fallout-rpg-storyhistory';
const LEGACY_AUDIO_KEY = 'gemini-fallout-rpg-audio';
const LEGACY_SESSION_ID_KEY = 'gemini-fallout-rpg-sessionId';

// Keep the active session scoped to this tab. The local save persists its own ID.
let activeSessionId: string | null = null;

export function getActiveSessionId(): string | null {
    return activeSessionId;
}

export function adoptSessionId(sessionId: string | null): void {
    activeSessionId = sessionId;
}

interface SaveAudioSettings {
    isMuted?: boolean;
    radioVolume?: number;
    radioStation?: string;
    narratorVolume?: number;
    ambientVolume?: number;
    uiVolume?: number;
}

interface LocalSave {
    gameState: GameState;
    story: StoryEntry[];
    sessionId: string | null;
    audio?: SaveAudioSettings;
    radioFeed?: RadioFeed;
}

export function hasLocalSave(): boolean {
    return localStorage.getItem(LOCAL_SAVE_KEY) !== null || localStorage.getItem(LEGACY_GAME_STATE_KEY) !== null;
}

export function writeLocalSave(save: LocalSave): void {
    localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(save));
}

export function readLocalSave(): LocalSave | null {
    const saved = localStorage.getItem(LOCAL_SAVE_KEY);
    if (saved !== null) {
        const save = JSON.parse(saved) as LocalSave;
        if (!save?.gameState?.player || !save.gameState.location || !Array.isArray(save.story)
            || (save.sessionId !== null && typeof save.sessionId !== 'string')) {
            throw new Error('Invalid local save');
        }
        return save;
    }

    const savedState = localStorage.getItem(LEGACY_GAME_STATE_KEY);
    if (savedState === null) return null;
    const gameState = JSON.parse(savedState) as GameState & { sessionId?: string };
    const story = JSON.parse(localStorage.getItem(LEGACY_STORY_KEY) ?? 'null') as StoryEntry[];
    if (!gameState?.player || !gameState.location || !Array.isArray(story)) {
        throw new Error('Invalid legacy local save');
    }

    let audio: SaveAudioSettings | undefined;
    try { audio = JSON.parse(localStorage.getItem(LEGACY_AUDIO_KEY) ?? 'null') ?? undefined; } catch {}
    return {
        gameState,
        story,
        sessionId: typeof gameState.sessionId === 'string' && gameState.sessionId
            ? gameState.sessionId : localStorage.getItem(LEGACY_SESSION_ID_KEY),
        audio,
    };
}

export interface SessionSummary {
    sessionId: string;
    name: string | null;
    createdAt: string;
    lastPlayedAt: string;
    turnCount: number;
    location: string | null;
    level: number | null;
    hp: string | null;
    isDead: boolean;
}

export interface SessionSnapshot {
    sessionId: string;
    turns: Array<{ turn_no: number; player_action: string; gm_description: string | null }>;
    radioHistory?: Array<{ turn: number; bulletin?: string }>;
    lastTurn: {
        turnNo: number;
        currentState: Partial<GameState>;
        nextState: GameTurnUpdate;
    };
}

export class SessionApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

export function getStoredAccessKey(): string | null {
    try {
        return localStorage.getItem(ACCESS_KEY_STORAGE_KEY);
    } catch {
        return null;
    }
}

export function setStoredAccessKey(key: string | null) {
    try {
        if (key) {
            localStorage.setItem(ACCESS_KEY_STORAGE_KEY, key);
        } else {
            localStorage.removeItem(ACCESS_KEY_STORAGE_KEY);
        }
    } catch {
        // ignore storage errors
    }
}

async function sessionRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
    const key = getStoredAccessKey();
    let response: Response;
    try {
        response = await fetch(`${BACKEND_URL}${path}`, {
            ...init,
            headers: {
                'Content-Type': 'application/json',
                ...(key ? { 'x-access-key': key } : {}),
                ...(init.headers || {}),
            },
        });
    } catch {
        throw new SessionApiError('Cannot reach the backend server.', 0);
    }
    if (!response.ok) {
        const err = await response.json().catch(() => ({} as { error?: string }));
        throw new SessionApiError(err.error || `Request failed (${response.status})`, response.status);
    }
    return response.json() as Promise<T>;
}

export async function listSessions(): Promise<SessionSummary[]> {
    const data = await sessionRequest<{ sessions: SessionSummary[] }>('/api/sessions');
    return data.sessions || [];
}

export async function fetchSessionSnapshot(sessionId: string): Promise<SessionSnapshot> {
    return sessionRequest<SessionSnapshot>(`/api/sessions/${encodeURIComponent(sessionId)}`);
}

export async function renameSession(sessionId: string, name: string): Promise<void> {
    await sessionRequest(`/api/sessions/${encodeURIComponent(sessionId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ name }),
    });
}

export async function deleteSession(sessionId: string): Promise<void> {
    await sessionRequest(`/api/sessions/${encodeURIComponent(sessionId)}`, {
        method: 'DELETE',
    });
}
