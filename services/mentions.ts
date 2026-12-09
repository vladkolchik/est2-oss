const BRACED_MENTION_REGEX = /@\{([^}]+)\}/g;
const SIMPLE_MENTION_REGEX = /(^|\s)@([^\s@{}]+)/g;

export function extractMentionsFromText(text: string): string[] {
    const input = String(text || '');
    const mentions: string[] = [];

    for (const match of input.matchAll(BRACED_MENTION_REGEX)) {
        const value = match[1].trim();
        if (value) mentions.push(value);
    }

    for (const match of input.matchAll(SIMPLE_MENTION_REGEX)) {
        const value = match[2].trim();
        if (value) mentions.push(value);
    }

    return Array.from(new Set(mentions)).slice(0, 12);
}
