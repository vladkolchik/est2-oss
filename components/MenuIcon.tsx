import React from 'react';

// Small inline glyphs keep the menu self-contained, including offline save browsing.
const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  cloud: 'M7 18H6a4 4 0 0 1-1-7.9 7 7 0 0 1 13.6-.9A4.5 4.5 0 0 1 18 18H7Z',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  key: 'M14 4a5 5 0 1 1-1.6 8.6L9 16H6v3H3v-4l8.4-8.4A5 5 0 0 1 14 4ZM17 7h.01',
  play: 'm6 4 13 8L6 20Z',
  volume: 'M3 9h4l5-4v14l-5-4H3Zm13 0q3 3 0 6m3-9q6 6 0 12',
  muted: 'M3 9h4l5-4v14l-5-4H3Zm13 0 6 6m0-6-6 6',
  close: 'M6 6l12 12M6 18 18 6',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  bag: 'M4 20V10a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1ZM8 21v-8h8v8M10 8h4',
  dice: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM8 8h.1M16 8h.1M12 12h.1M8 16h.1M16 16h.1',
  reset: 'M4 10a8 8 0 1 1 1 6M4 4v6h6',
  edit: 'M4 16 17 3l4 4L8 20l-5 1ZM13 7l4 4',
  compass: 'M2 12h3M19 12h3M12 2v3M12 19v3M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16Zm4 4-2.5 5.5L8 16l2.5-5.5Z',
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" width="20" height="20">
      <path d={paths[name]} />
    </svg>
  );
}
