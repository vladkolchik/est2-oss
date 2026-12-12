
import React, { useMemo, useRef, useState } from 'react';
import { Icon } from './MenuIcon';
import { extractMentionsFromText } from '../services/mentions';

interface PlayerInputProps {
  onAction: (action: string, mentions?: string[]) => void;
  disabled: boolean;
  mentionOptions?: string[];
}

interface ActiveMention {
  start: number;
  end: number;
  query: string;
}

function findActiveMention(text: string, caret: number): ActiveMention | null {
  const beforeCaret = text.slice(0, caret);

  const braceStart = beforeCaret.lastIndexOf('@{');
  if (braceStart >= 0) {
    const token = beforeCaret.slice(braceStart + 2);
    if (!token.includes('}')) {
      return { start: braceStart, end: caret, query: token };
    }
  }

  const match = beforeCaret.match(/(^|\s)@([^\s@{}]*)$/);
  if (!match) return null;

  const mentionToken = match[2] || '';
  const start = caret - mentionToken.length - 1;
  if (start < 0) return null;
  return { start, end: caret, query: mentionToken };
}

const PlayerInput: React.FC<PlayerInputProps> = ({ onAction, disabled, mentionOptions = [] }) => {
  const [input, setInput] = useState('');
  const [activeMention, setActiveMention] = useState<ActiveMention | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const suggestions = useMemo(() => {
    if (!activeMention) return [];

    const uniqueOptions = Array.from(
      new Set(mentionOptions.map((x) => String(x || '').trim()).filter(Boolean))
    );

    const query = activeMention.query.trim().toLowerCase();
    const filtered = query
      ? uniqueOptions.filter((option) => option.toLowerCase().includes(query))
      : uniqueOptions;

    return filtered.slice(0, 8);
  }, [activeMention, mentionOptions]);

  const suggestionsOpen = !disabled && !!activeMention && suggestions.length > 0;

  const applyMention = (mention: string) => {
    if (!activeMention) return;

    const normalized = String(mention || '').trim();
    if (!normalized) return;

    const renderedMention = normalized.includes(' ') ? `@{${normalized}}` : `@${normalized}`;
    const nextInput = `${input.slice(0, activeMention.start)}${renderedMention} ${input.slice(activeMention.end)}`;
    const caretPosition = activeMention.start + renderedMention.length + 1;

    setInput(nextInput);
    setActiveMention(null);
    setHighlightedIndex(0);

    requestAnimationFrame(() => {
      if (!inputRef.current) return;
      inputRef.current.focus();
      inputRef.current.setSelectionRange(caretPosition, caretPosition);
    });
  };

  const handleInputChange = (value: string, caret: number | null) => {
    setInput(value);
    if (caret === null || disabled) {
      setActiveMention(null);
      return;
    }

    const mention = findActiveMention(value, caret);
    setActiveMention(mention);
    setHighlightedIndex(0);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !disabled) {
      const mentions = extractMentionsFromText(input);
      onAction(input, mentions);
      setInput('');
      setActiveMention(null);
      setHighlightedIndex(0);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!suggestionsOpen || e.nativeEvent.isComposing) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % suggestions.length);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
      return;
    }

    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      applyMention(suggestions[highlightedIndex] || suggestions[0]);
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setActiveMention(null);
      setHighlightedIndex(0);
    }
  };

  const insertAt = () => {
    const element = inputRef.current;
    const start = element?.selectionStart ?? input.length;
    const prefix = input.slice(0, start);
    const before = prefix + (/\S$/.test(prefix) ? ' @' : '@');
    handleInputChange(before + input.slice(element?.selectionEnd ?? start), before.length);
    element?.focus();
    requestAnimationFrame(() => element?.setSelectionRange(before.length, before.length));
  };

  return (
    <form onSubmit={handleSubmit} className="command-box">
      {suggestionsOpen && (
        <div className="mentions" id="mention-list" role="listbox" aria-label="Mention suggestions">
          {suggestions.map((suggestion, index) => (
            <button key={suggestion} type="button" role="option" aria-selected={highlightedIndex === index}
              id={'mention-' + index} tabIndex={-1}
              onMouseDown={e => e.preventDefault()} onClick={() => applyMention(suggestion)}>
              @{suggestion}
            </button>
          ))}
        </div>
      )}
      <button type="button" onClick={insertAt} disabled={disabled} aria-label="Mention a person, place or item"
        title="Mention a person, place or item">@</button>
      <input ref={inputRef} id="player-action" aria-label="Your action" type="text" value={input}
        role="combobox" aria-expanded={suggestionsOpen} aria-autocomplete="list"
        aria-controls={suggestionsOpen ? 'mention-list' : undefined}
        aria-activedescendant={suggestionsOpen ? 'mention-' + highlightedIndex : undefined}
        onChange={e => handleInputChange(e.target.value, e.target.selectionStart)}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          setTimeout(() => {
            if (document.activeElement === inputRef.current) return;
            setActiveMention(null);
            setHighlightedIndex(0);
          }, 120);
        }}
        disabled={disabled} autoComplete="off"
        placeholder={disabled ? 'Awaiting response…' : 'What do you do?'} />
      <button type="submit" className="primary" aria-label="Send action" disabled={disabled || !input.trim()}>
        <span>Send</span><Icon name="arrow" />
      </button>
    </form>
  );
}
export default PlayerInput;
