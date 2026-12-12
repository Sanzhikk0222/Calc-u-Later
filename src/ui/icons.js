const s = (body, fill = "none") =>
  `<svg class="icon" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const icons = {
  play: s('<path d="M7 4.8 18.5 12 7 19.2z"/>'),
  book: s(
    '<path d="M4 5.5c3-1.2 5.5-1 8 .8 2.5-1.8 5-2 8-.8v13c-3-1.2-5.5-1-8 .8-2.5-1.8-5-2-8-.8z"/><path d="M12 6.3v13"/>',
  ),
  keys: s(
    '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M7.5 14h9"/>',
  ),
  back: s('<path d="M15 5l-7 7 7 7"/>'),
  close: s('<path d="M6 6l12 12M18 6 6 18"/>'),
  retry: s('<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.6h4.6"/>'),
  sound: s('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>'),
  mute: s('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l4 6M21 9l-4 6"/>'),
  pause: s('<path d="M8 5v14M16 5v14"/>'),
  desktop: s(
    '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>',
  ),
  tablet: s('<rect x="4.5" y="3" width="15" height="18" rx="2.2"/><path d="M11 18h2"/>'),
  phone: s('<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>'),
  minus: s('<path d="M6 12h12"/>'),
  plus: s('<path d="M6 12h12M12 6v12"/>'),
  star: (on) =>
    `<svg class="icon star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="${on ? "#e9b949" : "none"}" stroke="#34313d" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
};
