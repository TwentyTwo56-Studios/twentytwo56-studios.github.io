// The mark: 2256 drawn from a single shape. The 5 is the 2 mirrored, the 6 is that 5 closed by one more stroke.
const TWO = 'M6 6H44A8 8 0 0 1 52 14V38A8 8 0 0 1 44 46H14A8 8 0 0 0 6 54V78A8 8 0 0 0 14 86H52';
const SIX = TWO.replace('H52', 'H43');
const CLOSE = 'M6 34V78A8 8 0 0 0 14 86H16';
export const mark = (cls = 'mark', label = '') => `<svg class="${cls}" viewBox="0 0 292 92" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><g class="d d1"><path d="${TWO}"/></g><g transform="translate(78)"><g class="d d2"><path d="${TWO}"/></g></g><g transform="translate(156)"><g class="d d3"><path d="${TWO}"/></g></g><g transform="translate(234)"><g class="d d4"><path d="${SIX}"/></g><path class="close" d="${CLOSE}"/></g></svg>`;
