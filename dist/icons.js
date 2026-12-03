// Small interface pictograms on a 24 × 24 grid.
const shapes = {
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
  book: '<path d="M3 4.8c3.4-1 6-.5 9 1.4 3-1.9 5.6-2.4 9-1.4v14c-3.7-1-6.3-.4-9 1.2-2.7-1.6-5.3-2.2-9-1.2zM12 6v14"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M7.5 3v4m9-4v4m-13 3h17m-12.5 4h1m4 0h1m-6 3h1"/>',
  radio: '<circle cx="12" cy="12" r="2"/><path d="M7.3 7.4a6.6 6.6 0 0 0 0 9.2m9.4-9.2a6.6 6.6 0 0 1 0 9.2M4.2 4.4a10.8 10.8 0 0 0 0 15.2m15.6-15.2a10.8 10.8 0 0 1 0 15.2"/>',
  mic: '<rect x="8" y="2.5" width="8" height="13" rx="4"/><path d="M5 11.5a7 7 0 0 0 14 0m-7 7v3M9 22h6"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor" stroke="none"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  shrink: '<path d="M3 8h5V3m8 0v5h5M8 21v-5H3m18 0h-5v5"/>',
  shapes: '<circle cx="7" cy="8" r="4"/><rect x="11" y="12" width="9" height="9" rx="2" transform="rotate(-8 15 17)"/><path d="m15 6 3-4 3 4z"/>',
  hand: '<path d="M8.7 13.2V5a1.6 1.6 0 0 1 3.2 0v6.2-2.6a1.6 1.6 0 0 1 3.2 0v2.7-1.4a1.5 1.5 0 0 1 3 0v1.9a1.4 1.4 0 0 1 2.8 0v3.4c0 3.8-2.4 6.3-6.1 6.3h-1.2c-2.3 0-4.1-1.1-5.4-2.9l-4.6-6.2a1.6 1.6 0 0 1 2.4-2z"/>',
  undo: '<path d="m8 4-5 5 5 5M3 9h10a6.5 6.5 0 0 1 0 13" transform="translate(0 -1)"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>', move: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3m-6 12 3 3 3-3M6 9l-3 3 3 3m12-6 3 3-3 3"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5.5 6l1 15h11l1-15M10 10v7m4-7v7"/>',
  school: '<path d="m3 11 9-7 9 7M5 10v10h14V10M10 20v-5h4v5M12 4V2h4"/><circle cx="12" cy="10" r="1.4"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0z"/><circle cx="12" cy="10" r="2.2"/>',
  sound: '<path d="m3 9 4 0 5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  save: '<path d="M5 3h14v18l-7-4-7 4z"/>', check:'<path d="m4 12 5 5L20 6"/>',
  left:'<path d="m14 5-7 7 7 7"/>',right:'<path d="m10 5 7 7-7 7"/>'
};
export function icon(name) {
  return '<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+shapes[name]+'</svg>';
}
export function fillIcons(scope=document) {
  scope.querySelectorAll('[data-icon]').forEach(node=>node.replaceWith(document.createRange().createContextualFragment(icon(node.dataset.icon))));
}
