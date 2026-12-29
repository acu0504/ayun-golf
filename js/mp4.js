/* Writes a small MP4 file (H.264 picture, optional AAC sound) from chunks the browser has already encoded. Nothing leaves the device.
   Mp4.file({ w, h, fps, avcC, video: [{ data, key }], audio: { rate, channels, asc, chunks: [data] } | null }) gives a Blob. The index comes first, so the clip starts at once when it is sent */
window.Mp4 = (() => {
  const u8 = (...a) => new Uint8Array(a), u16 = n => u8(n >> 8 & 255, n & 255), u32 = n => u8(n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255), str = s => Uint8Array.from(s, c => c.charCodeAt(0)), zero = n => new Uint8Array(n);
  const join = l => { const o = new Uint8Array(l.reduce((a, b) => a + b.length, 0)); let i = 0; for (const b of l) { o.set(b, i); i += b.length; } return o; };
  const box = (t, ...l) => { const b = join(l); return join([u32(b.length + 8), str(t), b]); }, full = (t, v, f, ...l) => box(t, u32((v << 24 | f) >>> 0), ...l);
  const MX = join([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32)), SCALE = 1000;
  const table = (t, l) => full(t, 0, 0, u32(l.length), ...l);
  /* one track. groups: how many samples lie together at each place in the file */
  function track(id, q, groups, at) {
    const n = q.sizes.length, ms = Math.round(n * q.each / q.scale * SCALE), runs = []; groups.forEach((g, i) => { if (!i || g !== groups[i - 1]) runs.push(join([u32(i + 1), u32(g), u32(1)])); });
    const stbl = box('stbl', full('stsd', 0, 0, u32(1), q.entry), table('stts', [join([u32(n), u32(q.each)])]), ...(q.keys ? [table('stss', q.keys.map(k => u32(k + 1)))] : []), table('stsc', runs), full('stsz', 0, 0, u32(0), u32(n), ...q.sizes.map(u32)), table('stco', at.map(u32)));
    return box('trak', full('tkhd', 0, 3, u32(0), u32(0), u32(id), u32(0), u32(ms), zero(8), u16(0), u16(0), u16(q.w ? 0 : 0x100), u16(0), MX, u32((q.w || 0) * 65536), u32((q.h || 0) * 65536)),
      box('mdia', full('mdhd', 0, 0, u32(0), u32(0), u32(q.scale), u32(n * q.each), u16(0x55c4), u16(0)), full('hdlr', 0, 0, u32(0), str(q.w ? 'vide' : 'soun'), zero(12), str(q.w ? 'Video\0' : 'Sound\0')),
        box('minf', q.w ? full('vmhd', 0, 1, zero(8)) : full('smhd', 0, 0, zero(4)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl)));
  }
  function file(o) {
    const V = o.video, A = o.audio && o.audio.chunks.length ? o.audio : null, tag = (t, b) => join([u8(t, 0x80, 0x80, 0x80, b.length), b]);
    const vt = { w: o.w, h: o.h, scale: o.fps * 512, each: 512, sizes: V.map(c => c.data.length), keys: V.flatMap((c, i) => c.key ? [i] : []), entry: box('avc1', zero(6), u16(1), zero(16), u16(o.w), u16(o.h), u32(0x480000), u32(0x480000), u32(0), u16(1), zero(32), u16(24), u16(0xffff), box('avcC', o.avcC)) };
    const at = A && { scale: A.rate, each: 1024, sizes: A.chunks.map(c => c.length), entry: box('mp4a', zero(6), u16(1), zero(8), u16(A.channels), u16(16), u32(0), u32(A.rate * 65536), full('esds', 0, 0, tag(3, join([u16(1), u8(0), tag(4, join([u8(0x40, 0x15, 0, 0, 0), u32(160000), u32(128000), tag(5, A.asc)])), tag(6, u8(2))])))) };
    /* half a second of picture, then the sound that goes with it */
    const parts = [], vg = [], ag = [], vo = [], ao = [], step = Math.round(o.fps / 2); let i = 0, j = 0;
    while (i < V.length || A && j < A.chunks.length) {
      if (i < V.length) { const l = V.slice(i, i + step); vg.push(l.length); parts.push([vo, l.map(c => c.data)]); i += l.length; }
      if (A && j < A.chunks.length) { const to = i >= V.length ? A.chunks.length : Math.min(A.chunks.length, Math.ceil(i / o.fps * A.rate / 1024)), l = A.chunks.slice(j, to); if (l.length) { ag.push(l.length); parts.push([ao, l]); j = to; } }
    }
    const head = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41')), ms = Math.round(V.length / o.fps * SCALE);
    const moov = base => { vo.length = ao.length = 0; let p = base; for (const [to, l] of parts) { to.push(p); for (const d of l) p += d.length; } return box('moov', full('mvhd', 0, 0, u32(0), u32(0), u32(SCALE), u32(ms), u32(0x10000), u16(0x100), zero(10), MX, zero(24), u32(3)), track(1, vt, vg, vo), ...(A ? [track(2, at, ag, ao)] : [])); };
    const start = head.length + moov(0).length + 8, data = parts.flatMap(p => p[1]), size = data.reduce((a, d) => a + d.length, 8);
    return new Blob([head, moov(start), u32(size), str('mdat'), ...data], { type: 'video/mp4' });
  }
  return { file };
})();
