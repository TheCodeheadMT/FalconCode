// Lessons 2 to 10 were once numbered 11 to 21. Work saved in this browser back then moves to the new ids.
// server/db.py does the same for the database.
const OLD = { 11: 2, 12: 3, 13: 4, 14: 5, 17: 6, 18: 7, 19: 8, 20: 9, 21: 10 };
export const renumber = (id) => id.replace(/\b(air|space|cyber)-(\d+)-(?=(\d+|game)$)/, (all, k, n) => (OLD[n] ? `${k}-${OLD[n]}-` : all));
/** Move unsent code drafts, which are kept under the challenge id. */
export function moveDrafts(store) {
  for (const key of Object.keys(store)) if (key.startsWith('draft:') && renumber(key) !== key) { if (store.getItem(renumber(key)) === null) store.setItem(renumber(key), store.getItem(key)); store.removeItem(key); }
}
