/* The weekly tournament: which course it is on, and when it ends. The scores go through js/board.js, under the week's number.
   A week runs from Monday 00:00 to Monday 00:00 UTC, the same moment everywhere. The published rules work out the same number, so change both or neither. */
window.Week = (() => {
  const WEEK = 6048e5, MONDAY = 3456e5;      // 5 January 1970 was a Monday
  const FIRST = 2972;                        // the week of 21 December 2026
  /* one course a week, round and round. Changing this list also changes which course past weeks show */
  const ORDER = ['bangi', 'carey', 'permai', 'upm', 'utama', 'tropicana', 'seriemas', 'saujana', 'subang', 'jalil', 'penang', 'perak', 'meru', 'forest'];
  const n = (t = Date.now()) => Math.max(FIRST, Math.floor((t - MONDAY) / WEEK)), ends = (w = n()) => MONDAY + (w + 1) * WEEK;
  const many = (v, s) => `${v} ${s}${v === 1 ? '' : 's'} left`;
  return {
    FIRST, n, ends, course: (w = n()) => ORDER[(w - FIRST) % ORDER.length],
    /* is this board name a week, and is that week over? */
    is: k => /^\d+$/.test(k), over: k => /^\d+$/.test(k) && +k < n(),
    left() { const h = (ends() - Date.now()) / 36e5; return h >= 48 ? many(Math.floor(h / 24), 'day') : h >= 1 ? many(Math.floor(h), 'hour') : 'Last hour'; },
    /* the end in the player's own time */
    when: (w = n()) => new Date(ends(w)).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true })
  };
})();
