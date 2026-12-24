/* Visitor counter, website version only. It asks GoatCounter for one tiny picture per visit and one per round started.
   It sends the page's name and which website you came from. Nothing about the player, their swings or the camera. No cookies.
   If the counter is blocked or down, the game doesn't notice. */
(() => {
  const TO = 'https://acu0504.goatcounter.com/count', here = location.hostname;
  if (navigator.webdriver || /^(localhost|127\.)/.test(here) || location.protocol !== 'https:') return;      // tests are not visitors
  const send = (p, t, event, from) => { try { const q = new URLSearchParams({ p, t, rnd: Math.random().toString(36).slice(2, 7) }); if (event) q.set('e', 'true'); if (from) q.set('r', from); const i = new Image(); i.referrerPolicy = 'no-referrer'; i.src = TO + '?' + q; } catch (e) { } };
  let from = ''; try { const u = new URL(document.referrer); if (u.hostname !== here) from = u.origin; } catch (e) { }
  send(location.pathname, 'TrueArc Beta', false, from);
  addEventListener('truearc:round', () => send('round-started', 'Round started', true));
})();
