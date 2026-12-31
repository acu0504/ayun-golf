/* Round portraits of the players: a drawn head and shoulders with the golfer, hat, clothes and scarf each player picked, on their own colour.
   Face.of(look, i, colour) takes the look line that travels with an online seat; Face.svg(kit, who, i, colour) takes clothes straight from the dressing room. */
window.Face = (() => {
  const INK = '#10231d', SKIN = '#c98f6a', SHADE = '#b67b57', HAIR = ['#2a1b14', '#3a2418', '#1d1613', '#4a2f1f'];
  const P = (d, c, x = '') => `<path d="${d}" fill="${c}"${x}/>`;
  /* hats seen from the front. Each covers the top of the hair */
  const HAT = {
    cap: c => P('M18.500 24Q17.500 9 32 9T45.500 24Z', c) + P('M17.500 24.500Q19 19.500 32 19.500T46.500 24.500Q47 27 45.500 27.500Q41 23.500 32 23.500T18.500 27.500Q17 27 17.500 24.500Z', c) + P('M17.500 24.500Q19 19.500 32 19.500T46.500 24.500Q47 27 45.500 27.500Q41 23.500 32 23.500T18.500 27.500Q17 27 17.500 24.500Z', '#00000038') + '<path d="M32 9V19.500" stroke="#ffffff30"/><circle cx="32" cy="9.300" r="1.300" fill="#ffffff55"/>',
    visor: c => P('M18.500 20Q32 14.500 45.500 20L46.500 25Q47 27.500 45.500 27.500Q41 23.500 32 23.500T18.500 27.500Q17 27.500 17.500 25Z', c) + P('M17.500 24.500Q19 20.500 32 20.500T46.500 24.500Q47 27 45.500 27.500Q41 23.500 32 23.500T18.500 27.500Q17 27 17.500 24.500Z', '#00000038'),
    back: c => P('M18.500 23Q17.500 9 32 9T45.500 23Q39 19.500 32 19.500T18.500 23Z', c) + P('M27 20Q32 14.500 37 20Q32 19 27 20Z', '#00000055'),
    flat: c => P('M16.500 22Q15 11 30 9.500Q47 9 47.500 21.500Q48 25 45.500 25Q32 19 19 25.500Q16.500 25.500 16.500 22Z', c) + P('M17 22.500Q32 15.500 47.500 22Q48 25 45.500 25Q32 19 19 25.500Q16.500 25.500 17 22.500Z', '#0000002e'),
    bucket: c => P('M21 11Q32 7.500 43 11L45 20H19Z', c) + P('M19 18.500H45L50 26Q32 20.500 14 26Z', c) + P('M19 18.500H45L50 26Q32 20.500 14 26Z', '#0000002e'),
    sun: c => P('M21 20Q20 8.500 32 8.500T43 20Z', c) + `<ellipse cx="32" cy="21.500" rx="23" ry="4.600" fill="${c}"/>` + P('M20.800 18.500H43.200V20.500Q32 23 20.800 20.500Z', '#00000040'),
    none: () => ''
  };
  function svg(o, who, i = 0, colour = '#7fb79a') {
    o = o || {}; const lady = who === 'woman', veil = who === 'hijab', hat = o.hat || (veil ? 'none' : 'cap'), hair = HAIR[i % 4], brow = veil || lady ? 1.3 : 1.9, bare = hat === 'none' || hat === 'visor';
    const face = `${veil ? '' : `<circle cx="19.600" cy="31" r="3" fill="${SHADE}"/><circle cx="44.400" cy="31" r="3" fill="${SHADE}"/>`}${P('M20 26Q20 15.500 32 15.500T44 26Q44.500 36 40 41Q36 45 32 45T24 41Q19.500 36 20 26Z', SKIN)}`;
    const look = `<g stroke="${hair}" stroke-width="${brow}" fill="none" stroke-linecap="round"><path d="M24 ${27.6 - i % 2 * .4}Q26.500 26 29 27.300M35 27.300Q37.500 26 40 ${27.6 - i % 2 * .4}"/></g><g fill="${INK}"><ellipse cx="26.800" cy="31.200" rx="1.750" ry="2.100"/><ellipse cx="37.200" cy="31.200" rx="1.750" ry="2.100"/></g><g fill="#fff"><circle cx="27.400" cy="30.500" r=".6"/><circle cx="37.800" cy="30.500" r=".6"/></g>${lady || veil ? `<path d="M24.400 30L23.400 29.200M39.600 30L40.600 29.200" stroke="${INK}" stroke-width="1" stroke-linecap="round"/>` : ''}<path d="M31 35.300Q32 36.200 33 35.300" stroke="${SHADE}" stroke-width="1.300" fill="none" stroke-linecap="round"/>${i % 3 === 1 ? P('M27.500 38.300H36.500Q35.500 42.300 32 42.300T27.500 38.300Z', '#fff', ' stroke="#8d4a3a" stroke-width=".9" stroke-linejoin="round"') : `<path d="M27.800 38.800Q32 42.300 36.200 38.800" stroke="#8d4a3a" stroke-width="1.500" fill="none" stroke-linecap="round"/>`}<g fill="#e0765c" opacity=".28"><circle cx="23.800" cy="36" r="2.200"/><circle cx="40.200" cy="36" r="2.200"/></g>`;
    const glasses = o.glasses ? P('M21.500 28.500H42.500V30.500Q42 35.500 37.600 35.500Q34 35.500 33 31.500H31Q30 35.500 26.400 35.500Q22 35.500 21.500 30.500Z', '#14161a') + '<path d="M24 30L26 33.500" stroke="#ffffff66" stroke-width="1"/>' : '';
    const shirt = `${P('M4 66Q5 50 21 46.500L32 50L43 46.500Q59 50 60 66Z', o.shirt || '#1f6f52')}${P('M4 66Q5 50 21 46.500L32 50L43 46.500Q59 50 60 66Z', '#00000012')}`, collar = P('M23 45L32 53L26.500 57L19.800 47.300ZM41 45L32 53L37.500 57L44.200 47.300Z', o.trim || '#fff');
    const back = lady ? P(i % 2 ? 'M18 27Q17 12 32 12T46 27L48 49Q42 53 38 47H26Q22 53 16 49Z' : 'M18.500 27Q17.500 12 32 12T45.500 27Q46 38 43 43H21Q18 38 18.500 27Z', hair) : veil ? '' : P('M18.800 30Q17.500 13 32 13T45.200 30L43.500 32V24H20.500V32Z', hair);
    const top = veil ? P('M32 9.500Q48 10 48 28Q48 39 44.500 45L49 57Q32 64 15 57L19.500 45Q16 39 16 28Q16 10 32 9.500ZM32 17Q21.800 17 21.800 29Q21.800 43.500 32 43.500T42.200 29Q42.200 17 32 17Z', o.scarf || '#e9eef2', ' fill-rule="evenodd"') + '<path d="M20 47Q32 57 45 47M18.500 53Q30 61 44 54M42.200 32Q43 42 34 45.500" stroke="#0000002b" stroke-width="1.400" fill="none" stroke-linecap="round"/>' : bare ? P(lady ? 'M19.500 28Q18 13 32 13T44.500 28Q42 20 34 19Q26 21 19.500 28Z' : i % 2 ? 'M19.200 27Q17.500 12 33 11.500Q46.500 12 44.800 27Q43.500 20.500 39 20Q30 21 25 18.500Q20.800 21 19.200 27Z' : 'M19.200 27Q18 11 32 11T44.800 27Q43 20 32 20T19.200 27Z', hair) : lady ? P('M19.500 34Q18.500 26 20 23L22 24Q21.500 29 20.800 34ZM44.500 34Q45.500 26 44 23L42 24Q42.500 29 43.200 34Z', hair) : '';
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="${colour}"/><rect width="64" height="64" fill="#fff" opacity=".52"/><g stroke="none">${back}${veil ? '' : P('M26 40H38V48Q32 53 26 48Z', SHADE)}${shirt}${veil ? '' : o.neck === 'round' ? P('M23.500 46Q32 55 40.500 46L43 47.300Q32 59 21 47.300Z', o.trim || '#fff') : collar}${face}${look}${top}${glasses}${(HAT[hat] || HAT.none)(o.cap || '#1b1b1b')}</g></svg>`;
  }
  const wrap = (s, colour, cat = '') => `<span class="pf" style="--c:${colour}" aria-hidden="true"><i>${s}</i>${cat}</span>`;
  /* look: the line an online seat carries, or nothing while it isn't known yet */
  function of(look, i = 0, colour = '#7fb79a', pet) {
    let o = null; try { o = look && Wardrobe.unpack(look); } catch (e) { } const who = o ? o.who : 'man';
    return wrap(svg(Wardrobe.kit(o ? o.fit : null, i, who), who, i, colour), colour, pet && o && o.cat ? `<u>${CatFace.face(o.cat, 'calm', o.gold, o.wear)}</u>` : '');
  }
  return { svg, of, wrap };
})();
