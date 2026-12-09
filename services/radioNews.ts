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
