// The giant $100 as the investigation's masthead: the same struck glyph as the home page, static.
// Decorative only: if the evidence cannot be loaded the page simply has no glyph (the lab reports the error itself).
import('./home/giant.js').then(({ Giant }) => { const g = new Giant(document.querySelector('.inv-giant'), { align: 'left' }); g.layout(); g.set(1, 0); }).catch(e => console.warn('masthead glyph unavailable', e));
