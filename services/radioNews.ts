export interface RadioReport {
    turn: number;
    text: string;
}

export interface RadioFeed {
    turn: number;
    reports: RadioReport[];
}

export const EMPTY_RADIO_FEED: RadioFeed = { turn: 0, reports: [] };
export const RADIO_TURN_INTERVAL = 8;
export const RADIO_TIME_INTERVAL_MS = 8 * 60 * 1000;

const REPORT_DELAY = 2;
const REPORT_MAX_AGE = 20;

export function recordRadioTurn(feed: RadioFeed, bulletin?: string): RadioFeed {
    const turn = feed.turn + 1;
    const reports = feed.reports.filter(report => turn - report.turn <= REPORT_MAX_AGE);
    const text = bulletin?.trim();
    if (text && !reports.some(report => report.text.toLowerCase() === text.toLowerCase())) {
        reports.push({ turn, text });
    }
    return { turn, reports };
}

export function getRadioReport(feed: RadioFeed, afterTurn: number): RadioReport | undefined {
    return feed.reports.filter(report => report.turn > afterTurn && feed.turn - report.turn >= REPORT_DELAY).at(-1);
}

// Keep the server turn number, even when the history window is truncated.
export function restoreRadioFeed(
    turn: number,
    history: Array<{ turn: number; bulletin?: string | null }>,
): RadioFeed {
    const earliest = Math.max(1, turn - REPORT_MAX_AGE);
    const sorted = history.filter(row => row.turn >= earliest && row.turn <= turn)
        .sort((a, b) => a.turn - b.turn);
    let feed = EMPTY_RADIO_FEED;
    for (const row of sorted) {
        feed = recordRadioTurn({ ...feed, turn: row.turn - 1 }, row.bulletin ?? undefined);
    }
    return { ...feed, turn };
}

export function readSavedRadioFeed(value: unknown): RadioFeed {
    if (!value || typeof value !== 'object') return EMPTY_RADIO_FEED;
    const { turn, reports } = value as Partial<RadioFeed>;
    if (typeof turn !== 'number' || !Number.isSafeInteger(turn) || turn < 0 || !Array.isArray(reports)) {
        return EMPTY_RADIO_FEED;
    }
    return restoreRadioFeed(turn, reports.flatMap(report =>
        report && Number.isSafeInteger(report.turn) && typeof report.text === 'string'
            ? [{ turn: report.turn, bulletin: report.text }]
            : [],
    ));
}
