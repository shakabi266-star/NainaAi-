/* Naina AI scene engine.
 * Turns a text prompt into an animated scene drawn on a 2D canvas.
 * Prompt keywords (English + Hindi) pick the theme: time of day, water, forest,
 * city, weather, particles. The prompt text seeds the random layout, so the same
 * prompt always produces the same video.
 */
(function (root) {
  function hash(s) {
    let h = 2166136261;
    for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return h >>> 0;
  }
  function rng(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const mod1 = v => ((v % 1) + 1) % 1;

  function wrapText(ctx, text, maxW) {
    const words = text.split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; }
      else line = t;
    }
    if (line) lines.push(line);
    if (lines.length > 3) { lines.length = 3; lines[2] += '…'; }
    return lines;
  }

  function buildScene(prompt, ctx, W, H) {
    const p = String(prompt || '').toLowerCase();
    const has = (...w) => w.some(x => p.includes(x));
    const R = rng(hash(p));

    const night = has('night', 'moon', 'star', 'space', 'galaxy', 'रात', 'चाँद', 'चांद', 'तारे', 'अंतरिक्ष');
    const dusk = has('sunset', 'sunrise', 'dawn', 'golden', 'evening', 'सुबह', 'शाम', 'सूर्यास्त', 'सूर्योदय');
    const boat = has('boat', 'ship', 'नाव', 'जहाज');
    const ocean = boat || has('ocean', 'sea', 'lake', 'wave', 'beach', 'river', 'समुद्र', 'झील', 'नदी', 'लहर');
    const forest = has('forest', 'tree', 'jungle', 'nature', 'जंगल', 'पेड़');
    const city = has('city', 'neon', 'cyber', 'street', 'building', 'शहर');
    const snow = has('snow', 'winter', 'बर्फ');
    const rain = has('rain', 'storm', 'बारिश', 'तूफान');
    const fire = has('fire', 'volcano', 'lava', 'desert', 'आग', 'रेगिस्तान');

    const hz = H * (ocean ? 0.58 : 0.64);
    const sky = night ? ['#04060f', '#1d2557'] : dusk ? ['#2d2060', '#ff9d5c'] :
      fire ? ['#3a0f06', '#ff7b2c'] : snow ? ['#8ea6c4', '#eaf2fb'] :
      rain ? ['#252c38', '#5b6779'] : ['#2f7fe0', '#c4e9ff'];
    const cols = night ? ['#0b1235', '#070c27', '#040719'] :
      dusk ? ['#6b3a72', '#43275f', '#26164a'] :
      fire ? ['#74260f', '#431609', '#220b05'] :
      snow ? ['#cfdbe9', '#adbfd4', '#8da3bf'] :
      forest ? ['#4a8a58', '#2f6140', '#1b402a'] :
      rain ? ['#44505f', '#323c49', '#222a35'] : ['#6c9fb0', '#47767f', '#2c5258'];
    const water = night ? ['#0a1236', '#02040f'] : dusk ? ['#c36a6e', '#1b1238'] :
      snow ? ['#9db6d0', '#4c6a8c'] : ['#2b84b8', '#0b3358'];

    const layers = [0, 1, 2].map(i => ({
      amp: H * (0.07 + 0.03 * i), f1: 1.2 + R() * 1.5, f2: 3 + R() * 3,
      p1: R() * 6.28, p2: R() * 6.28, base: hz - H * (0.10 - i * 0.03),
      par: 0.2 + i * 0.25, col: cols[i]
    }));
    const stars = Array.from({ length: night ? 170 : 0 }, () => ({ x: R(), y: R() * 0.55, s: 0.5 + R() * 1.6, ph: R() * 6.28 }));
    const clouds = Array.from({ length: night ? 3 : 6 }, () => ({ x0: R(), y: 0.08 + R() * 0.3, s: 0.6 + R() * 0.9, v: 0.01 + R() * 0.02 }));
    const trees = Array.from({ length: forest ? 16 : 0 }, () => ({ x: R() * 1.6, s: 0.6 + R() * 0.9 }));
    const blds = Array.from({ length: city ? 34 : 0 }, () => ({ x: R() * 1.5, w: 0.04 + R() * 0.05, h: 0.15 + R() * 0.4, seed: R() }));
    const kind = snow ? 'snow' : rain ? 'rain' : fire ? 'ember' : (night || forest) ? 'firefly' : 'dust';
    const nParts = kind === 'rain' ? 160 : kind === 'dust' ? 40 : 110;
    const parts = Array.from({ length: nParts }, () => ({ x: R(), y: R(), v: 0.5 + R(), w: 0.5 + R() * 2, ph: R() * 6.28, s: 0.6 + R() * 1.8 }));

    function ridge(L, px) {
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) {
        const u = (x + px * L.par) / W;
        const y = L.base - L.amp * (0.6 * Math.sin(u * L.f1 * 6.28 + L.p1) + 0.4 * Math.sin(u * L.f2 * 6.28 + L.p2) + 0.5);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = L.col;
      ctx.fill();
    }

    return function draw(ts, dur, opts) {
      opts = opts || {};
      const cam = Math.max(0, Math.min(1, ts / dur));
      const px = cam * W * 0.28;
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(1 + 0.07 * cam, 1 + 0.07 * cam);
      ctx.translate(-W / 2, -H / 2);

      // sky
      let g = ctx.createLinearGradient(0, 0, 0, hz);
      g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
      ctx.fillStyle = g;
      ctx.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);

      // stars
      ctx.fillStyle = '#fff';
      for (const s of stars) {
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(ts * 2 + s.ph));
        ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.s, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // sun / moon
      const sx = W * (0.25 + 0.5 * cam);
      const sy = night ? H * 0.2 : dusk ? hz - H * 0.05 - H * 0.1 * cam : H * 0.18;
      const sr = H * 0.07;
      if (!rain) {
        g = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 4);
        g.addColorStop(0, night ? 'rgba(210,225,255,0.5)' : 'rgba(255,230,170,0.55)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(sx - sr * 4, sy - sr * 4, sr * 8, sr * 8);
        ctx.fillStyle = night ? '#eef3ff' : dusk ? '#ffd38a' : '#fff6d0';
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 6.283); ctx.fill();
      }

      // clouds
      for (const c of clouds) {
        const cx = (mod1(c.x0 + ts * c.v / 1.4) * 1.4 - 0.2) * W;
        const cy = c.y * H, r = H * 0.05 * c.s;
        ctx.fillStyle = night ? 'rgba(70,80,130,0.35)' : rain ? 'rgba(40,46,58,0.7)' : 'rgba(255,255,255,0.6)';
        for (let k = 0; k < 4; k++) {
          ctx.beginPath(); ctx.arc(cx + k * r * 0.9, cy + (k % 2) * r * 0.2, r * (1 - 0.12 * k), 0, 6.283); ctx.fill();
        }
      }

      // distant ridges
      const nr = (ocean || city) ? 2 : 3;
      for (let i = 0; i < nr; i++) ridge(layers[i], px);

      // water
      if (ocean) {
        g = ctx.createLinearGradient(0, hz, 0, H);
        g.addColorStop(0, water[0]); g.addColorStop(1, water[1]);
        ctx.fillStyle = g; ctx.fillRect(-W * 0.1, hz, W * 1.2, H);
        if (!rain) {
          ctx.fillStyle = night ? 'rgba(220,230,255,0.5)' : 'rgba(255,220,160,0.5)';
          for (let k = 0; k < 26; k++) {
            const f = k / 26, y = hz + f * f * (H - hz);
            const w = (14 + f * 90) * (0.6 + 0.4 * Math.sin(ts * 3 + k));
            ctx.globalAlpha = 0.5 * (1 - f * 0.7);
            ctx.fillRect(sx - w / 2, y, w, 2 + f * 3);
          }
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
        for (let k = 1; k < 14; k++) {
          const f = k / 14, y = hz + f * f * (H - hz);
          ctx.beginPath();
          for (let x = 0; x <= W; x += 16) {
            const yy = y + Math.sin(x * 0.012 * (1 + f) + ts * (1.2 + f) + k) * (2 + f * 8);
            if (x) ctx.lineTo(x, yy); else ctx.moveTo(x, yy);
          }
          ctx.stroke();
        }
      }

      // boat
      if (boat) {
        const bx = W * (0.2 + 0.55 * cam), by = hz + H * 0.075 + Math.sin(ts * 1.8) * H * 0.006, s = H * 0.09;
        ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.sin(ts * 1.8 + 1) * 0.04);
        ctx.fillStyle = '#17110f';
        ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.lineTo(s * 0.7, s * 0.35); ctx.lineTo(-s * 0.7, s * 0.35); ctx.closePath(); ctx.fill();
        ctx.fillRect(-2, -s * 1.5, 4, s * 1.5);
        ctx.fillStyle = night ? '#cfd6ff' : '#f6efe2';
        ctx.beginPath(); ctx.moveTo(4, -s * 1.45); ctx.lineTo(s * 0.85, -s * 0.1); ctx.lineTo(4, -s * 0.1); ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      // near ridge (land scenes)
      if (!ocean && !city) ridge(layers[2], px);

      // city
      if (city) {
        const gy = H * 0.9;
        for (const b of blds) {
          const span = W * 1.6;
          const x = ((b.x * W - px * 0.6) % span + span) % span - W * 0.3;
          const bw = b.w * W, bh = b.h * H;
          ctx.fillStyle = night ? '#080c1c' : '#2a3142';
          ctx.fillRect(x, gy - bh, bw, bh);
          for (let wy = gy - bh + 8; wy < gy - 10; wy += 14) {
            for (let wx = x + 6; wx < x + bw - 8; wx += 12) {
              const on = ((Math.sin(wx * 12.9 + wy * 7.7 + b.seed * 99) * 43758.5) % 1 + 1) % 1 > 0.55;
              if (on) { ctx.fillStyle = night ? 'rgba(255,214,120,0.9)' : 'rgba(255,240,190,0.5)'; ctx.fillRect(wx, wy, 5, 7); }
            }
          }
        }
        ctx.fillStyle = night ? '#05070f' : '#1c2230';
        ctx.fillRect(-W * 0.1, gy, W * 1.2, H - gy + 4);
      }

      // trees
      if (forest) {
        ctx.fillStyle = cols[2]; ctx.fillRect(-W * 0.1, H * 0.93, W * 1.2, H * 0.1);
        for (const t of trees) {
          const span = W * 1.6;
          const x = ((t.x * W - px * 0.9) % span + span) % span - W * 0.3;
          const s = H * 0.28 * t.s, by = H * 0.95;
          ctx.fillStyle = '#2a1a10'; ctx.fillRect(x - s * 0.04, by - s * 0.25, s * 0.08, s * 0.25);
          for (let k = 0; k < 3; k++) {
            ctx.fillStyle = snow ? (k % 2 ? '#e9f1f8' : '#cfdce8') : (k % 2 ? '#14351f' : '#0f2a1b');
            const w = s * (0.5 - k * 0.12), y0 = by - s * 0.2 - k * s * 0.28;
            ctx.beginPath(); ctx.moveTo(x - w, y0); ctx.lineTo(x + w, y0); ctx.lineTo(x, y0 - s * 0.45); ctx.closePath(); ctx.fill();
          }
        }
      }

      // particles
      for (const q of parts) {
        if (kind === 'snow') {
          const y = mod1(q.y + ts * 0.05 * q.v) * H, x = mod1(q.x + Math.sin(ts * q.w + q.ph) * 0.02) * W;
          ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(x, y, q.s * 1.6, 0, 6.283); ctx.fill();
        } else if (kind === 'rain') {
          const y = mod1(q.y + ts * 0.9 * q.v) * H, x = mod1(q.x - ts * 0.1 * q.v) * W;
          ctx.strokeStyle = 'rgba(200,215,235,0.45)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + H * 0.035); ctx.stroke();
        } else if (kind === 'ember') {
          const y = (1 - mod1(q.y + ts * 0.08 * q.v)) * H, x = mod1(q.x + Math.sin(ts * q.w + q.ph) * 0.03) * W;
          ctx.fillStyle = 'rgba(255,160,60,0.9)'; ctx.beginPath(); ctx.arc(x, y, q.s * 1.4, 0, 6.283); ctx.fill();
        } else if (kind === 'firefly') {
          const x = (q.x + Math.sin(ts * 0.5 * q.w + q.ph) * 0.03) * W;
          const y = (0.5 + q.y * 0.45 + Math.sin(ts * 0.7 * q.w + q.ph) * 0.02) * H;
          ctx.globalAlpha = 0.2 + 0.8 * Math.abs(Math.sin(ts * 1.5 * q.w + q.ph));
          ctx.fillStyle = '#d8ff8a'; ctx.beginPath(); ctx.arc(x, y, q.s * 1.5, 0, 6.283); ctx.fill();
          ctx.globalAlpha = 1;
        } else {
          const x = mod1(q.x + ts * 0.01 * q.v) * W, y = (q.y * 0.8 + 0.1 + Math.sin(ts * q.w + q.ph) * 0.01) * H;
          ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(x, y, q.s, 0, 6.283); ctx.fill();
        }
      }
      ctx.restore();

      // vignette
      g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // caption + watermark
      const fs = Math.round(Math.min(W, H) * 0.045);
      if (opts.caption !== false && prompt) {
        const a = Math.max(0, Math.min(1, (ts - 0.6) / 0.6, (dur - 0.6 - ts) / 0.6));
        if (a > 0) {
          ctx.font = '700 ' + fs + 'px system-ui, sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
          const lines = wrapText(ctx, String(prompt), W * 0.84);
          ctx.globalAlpha = a; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 8; ctx.fillStyle = '#fff';
          lines.forEach((ln, i) => ctx.fillText(ln, W / 2, H * 0.92 - (lines.length - 1 - i) * fs * 1.25));
          ctx.shadowBlur = 0; ctx.globalAlpha = 1;
        }
      }
      ctx.font = '700 ' + Math.round(fs * 0.55) + 'px system-ui, sans-serif';
      ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillText('Naina AI', W - fs * 0.6, fs * 1.1);

      // fade in / out
      const f = Math.max(0, Math.min(1, ts / 0.6, (dur - ts) / 0.6));
      if (f < 1) { ctx.fillStyle = 'rgba(0,0,0,' + (1 - f) + ')'; ctx.fillRect(0, 0, W, H); }
    };
  }

  const api = { buildScene, hash, rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NainaEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
