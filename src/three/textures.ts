// Procedural canvas textures (no external downloads needed).
import * as THREE from 'three';

const cache = new Map<string, THREE.Texture>();

export function make(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, opts: { srgb?: boolean; repeat?: [number, number]; aniso?: number } = {}) {
  const k = key;
  const hit = cache.get(k);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (opts.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = opts.aniso ?? 8;
  if (opts.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  cache.set(k, t);
  return t;
}

// deterministic pseudo random
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function concreteTexture() {
  return make('concrete', 1024, 1024, (g, w, h) => {
    const r = rng(7);
    g.fillStyle = '#5a4a40';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      const v = 70 + r() * 40;
      g.fillStyle = `rgba(${v + 10},${v},${v - 8},${0.08 + r() * 0.12})`;
      const s = 1 + r() * 3;
      g.fillRect(r() * w, r() * h, s, s);
    }
    for (let i = 0; i < 40; i++) {
      const x = r() * w, y = r() * h, rad = 30 + r() * 140;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      grd.addColorStop(0, `rgba(30,20,15,${0.08 + r() * 0.1})`);
      grd.addColorStop(1, 'rgba(30,20,15,0)');
      g.fillStyle = grd;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // floor slab seams
    g.strokeStyle = 'rgba(20,14,10,0.55)';
    g.lineWidth = 3;
    for (let i = 0; i <= 2; i++) {
      g.beginPath(); g.moveTo(0, (i * h) / 2); g.lineTo(w, (i * h) / 2); g.stroke();
      g.beginPath(); g.moveTo((i * w) / 2, 0); g.lineTo((i * w) / 2, h); g.stroke();
    }
  }, { repeat: [12, 12] });
}

export function concreteRoughness() {
  return make('concrete-r', 512, 512, (g, w, h) => {
    const r = rng(3);
    g.fillStyle = '#c8c8c8';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const x = r() * w, y = r() * h, rad = 20 + r() * 90;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      grd.addColorStop(0, `rgba(90,90,90,${0.3 + r() * 0.3})`);
      grd.addColorStop(1, 'rgba(90,90,90,0)');
      g.fillStyle = grd;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  }, { srgb: false, repeat: [12, 12] });
}

export function knurlTexture(fine = false) {
  return make('knurl' + fine, 512, 64, (g, w, h) => {
    g.fillStyle = '#141212';
    g.fillRect(0, 0, w, h);
    const n = fine ? 128 : 64;
    for (let i = 0; i < n; i++) {
      const x = (i / n) * w;
      const grd = g.createLinearGradient(x, 0, x + w / n, 0);
      grd.addColorStop(0, '#0b0a0a');
      grd.addColorStop(0.5, '#3a3634');
      grd.addColorStop(1, '#0b0a0a');
      g.fillStyle = grd;
      g.fillRect(x, 0, w / n, h);
    }
  });
}

/** Lens ring markings: dark band with engraved white/orange numbers around the circumference. */
export function ringMarkings(key: string, labels: string[], accent = '#e9b04b', span = 0.5) {
  return make('ring-' + key, 2048, 128, (g, w, h) => {
    g.fillStyle = '#121010';
    g.fillRect(0, 0, w, h);
    // knurl band
    for (let i = 0; i < 256; i++) {
      g.fillStyle = i % 2 ? '#1b1817' : '#0d0c0c';
      g.fillRect((i / 256) * w, 0, w / 256, h * 0.28);
    }
    g.fillStyle = '#2a2523';
    g.fillRect(0, h * 0.28, w, 3);
    g.font = 'bold 44px Inter, Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // labels are spread over `span` of the circumference, mirrored horizontally later by UV
    labels.forEach((lab, i) => {
      const x = w * (0.5 - span / 2 + (span * i) / Math.max(1, labels.length - 1));
      g.fillStyle = i === 0 || i === labels.length - 1 ? accent : '#f2e4c9';
      g.fillText(lab, x, h * 0.66);
      g.fillRect(x - 2, h * 0.32, 4, 14);
    });
    for (let i = 0; i <= 40; i++) {
      const x = w * (0.5 - span / 2 + (span * i) / 40);
      g.fillStyle = 'rgba(242,228,201,0.55)';
      g.fillRect(x - 1, h * 0.32, 2, 7);
    }
  });
}

export function gearTexture() {
  return make('gear', 1024, 32, (g, w, h) => {
    g.fillStyle = '#0c0b0b';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      g.fillStyle = '#3b3533';
      g.fillRect((i / 180) * w, 0, w / 360, h);
    }
  });
}

export function namePlate() {
  return make('nameplate', 512, 128, (g, w, h) => {
    g.fillStyle = '#1a1716';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#d46a39';
    g.fillRect(0, h - 10, w, 10);
    g.fillStyle = '#f2e4c9';
    g.font = '700 54px "Playfair Display", Georgia, serif';
    g.textBaseline = 'middle';
    g.fillText('WARRIOR', 20, h * 0.45);
    g.fillStyle = '#d9a66b';
    g.font = '600 30px Inter, Arial, sans-serif';
    g.fillText('CINE  8K  S35', 300, h * 0.47);
  });
}

export function ventTexture() {
  return make('vent', 256, 256, (g, w, h) => {
    g.fillStyle = '#1b1918';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#060606';
    for (let i = 0; i < 12; i++) g.fillRect(20, 14 + i * 20, w - 40, 9);
  });
}

export function softboxDiffuser() {
  return make('diffuser', 256, 256, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.72);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.6, '#fff4e6');
    grd.addColorStop(1, '#d8c7b0');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  });
}

export function acousticPanel() {
  return make('acoustic', 512, 512, (g, w, h) => {
    g.fillStyle = '#231915';
    g.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const v = 30 + r() * 10;
        g.fillStyle = `rgb(${v + 8},${v - 2},${v - 8})`;
        g.fillRect(x * 128 + 4, y * 128 + 4, 120, 120);
        for (let i = 0; i < 300; i++) {
          g.fillStyle = `rgba(0,0,0,${r() * 0.25})`;
          g.fillRect(x * 128 + 4 + r() * 120, y * 128 + 4 + r() * 120, 2, 2);
        }
      }
  }, { repeat: [10, 3] });
}

export function woodTexture(key = 'wood', base = '#6b4126') {
  return make(key, 512, 512, (g, w, h) => {
    const r = rng(key.length * 13);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      const y = r() * h;
      g.strokeStyle = `rgba(${r() > 0.5 ? '30,15,8' : '160,110,70'},${0.08 + r() * 0.15})`;
      g.lineWidth = 1 + r() * 3;
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 6 + (r() - 0.5) * 3);
      g.stroke();
    }
  });
}

export function irisTexture() {
  return make('iris', 256, 256, (g, w, h) => {
    g.fillStyle = '#bfb3a6';
    g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    const grd = g.createRadialGradient(cx, cy, 8, cx, cy, 62);
    grd.addColorStop(0, '#1e1008');
    grd.addColorStop(0.35, '#4a2812');
    grd.addColorStop(0.8, '#6a3c1a');
    grd.addColorStop(1, '#1a0f08');
    g.fillStyle = grd;
    g.beginPath(); g.arc(cx, cy, 62, 0, Math.PI * 2); g.fill();
    const r = rng(5);
    for (let i = 0; i < 120; i++) {
      const a = r() * Math.PI * 2;
      g.strokeStyle = `rgba(${r() > 0.5 ? '190,130,70' : '40,20,10'},0.35)`;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22);
      g.lineTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60);
      g.stroke();
    }
    g.fillStyle = '#060404';
    g.beginPath(); g.arc(cx, cy, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath(); g.arc(cx - 14, cy - 14, 7, 0, Math.PI * 2); g.fill();
    // veins on sclera
    for (let i = 0; i < 14; i++) {
      const a = r() * Math.PI * 2;
      g.strokeStyle = 'rgba(190,80,70,0.25)';
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 125, cy + Math.sin(a) * 125);
      g.quadraticCurveTo(cx + Math.cos(a + 0.2) * 100, cy + Math.sin(a + 0.2) * 100, cx + Math.cos(a) * 75, cy + Math.sin(a) * 75);
      g.stroke();
    }
  });
}

export function watchFace() {
  return make('watchface', 512, 512, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    const grd = g.createRadialGradient(cx, cy, 10, cx, cy, 250);
    grd.addColorStop(0, '#fbf4e4');
    grd.addColorStop(1, '#e4d3b0');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3a2a1c';
    g.lineWidth = 6;
    g.beginPath(); g.arc(cx, cy, 236, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#2a1d14';
    g.font = '600 52px "Playfair Display", Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const rom = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    rom.forEach((t, i) => {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      g.fillText(t, cx + Math.cos(a) * 182, cy + Math.sin(a) * 182);
    });
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const r1 = i % 5 ? 222 : 212;
      g.lineWidth = i % 5 ? 2 : 5;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      g.lineTo(cx + Math.cos(a) * 230, cy + Math.sin(a) * 230);
      g.stroke();
    }
    // hands: 11:58 — "time is running out"
    const hand = (ang: number, len: number, wdt: number, col: string) => {
      g.strokeStyle = col; g.lineWidth = wdt; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len); g.stroke();
    };
    hand(((11 + 58 / 60) / 12) * Math.PI * 2 - Math.PI / 2, 110, 12, '#1d140e');
    hand((58 / 60) * Math.PI * 2 - Math.PI / 2, 170, 7, '#1d140e');
    hand((20 / 60) * Math.PI * 2 - Math.PI / 2, 190, 2.5, '#b84b27');
    g.fillStyle = '#1d140e';
    g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.fill();
    g.font = 'italic 26px Georgia, serif';
    g.fillText('Warrior & Co.', cx, cy + 82);
  });
}

export function letterTexture() {
  return make('letter', 512, 700, (g, w, h) => {
    g.fillStyle = '#efe2c6';
    g.fillRect(0, 0, w, h);
    const r = rng(9);
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = `rgba(120,90,50,${r() * 0.06})`;
      g.fillRect(r() * w, r() * h, 3, 3);
    }
    g.fillStyle = '#3b2a1e';
    g.font = 'italic 34px Georgia, serif';
    g.fillText('Meet me at midnight.', 50, 110);
    g.font = 'italic 26px Georgia, serif';
    const lines = ['The old studio, stage 2.', 'Bring the key.', 'Come alone.', '', '                     — R.'];
    lines.forEach((l, i) => g.fillText(l, 50, 180 + i * 48));
    g.strokeStyle = 'rgba(59,42,30,0.25)';
    for (let y = 450; y < h - 40; y += 40) {
      g.beginPath(); g.moveTo(50, y); g.lineTo(w - 50, y); g.stroke();
    }
  });
}

export function clapperTexture() {
  return make('clapper', 512, 400, (g, w, h) => {
    g.fillStyle = '#151313';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f2e4c9';
    g.lineWidth = 4;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.beginPath();
    g.moveTo(14, 150); g.lineTo(w - 14, 150);
    g.moveTo(14, 260); g.lineTo(w - 14, 260);
    g.moveTo(w / 3, 150); g.lineTo(w / 3, 260);
    g.moveTo((2 * w) / 3, 150); g.lineTo((2 * w) / 3, 260);
    g.stroke();
    g.fillStyle = '#f2e4c9';
    g.font = '700 46px "Playfair Display", Georgia, serif';
    g.fillText('AI FILMMAKING', 40, 70);
    g.font = '700 40px Inter, Arial';
    g.fillStyle = '#d46a39';
    g.fillText('WARRIORS', 40, 122);
    g.fillStyle = '#f2e4c9';
    g.font = '500 24px Inter, Arial';
    g.fillText('SCENE', 36, 180); g.fillText('SHOT', w / 3 + 22, 180); g.fillText('TAKE', (2 * w) / 3 + 22, 180);
    g.font = '700 50px Inter, Arial';
    g.fillText('02', 60, 240); g.fillText('4A', w / 3 + 46, 240); g.fillText('3', (2 * w) / 3 + 60, 240);
    g.font = '500 24px Inter, Arial';
    g.fillText('DIRECTOR: YOU', 36, 310);
    g.fillText('CAMERA: CINEMATOGRAPHY LAB', 36, 350);
  });
}

export function clapperStripes() {
  return make('clapstripes', 512, 64, (g, w, h) => {
    g.fillStyle = '#111';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2e4c9';
    for (let i = -2; i < 12; i++) {
      g.beginPath();
      g.moveTo(i * 60, h); g.lineTo(i * 60 + 30, h); g.lineTo(i * 60 + 60, 0); g.lineTo(i * 60 + 30, 0);
      g.closePath(); g.fill();
    }
  });
}

export function canvasFabric(key: string, color: string, text?: string) {
  return make('fabric-' + key, 256, 256, (g, w, h) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    const r = rng(key.length);
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = `rgba(0,0,0,${r() * 0.08})`;
      g.fillRect(r() * w, r() * h, 2, 1);
    }
    if (text) {
      g.fillStyle = '#f2e4c9';
      g.font = '700 34px Inter, Arial';
      g.textAlign = 'center';
      g.fillText(text, w / 2, h / 2 + 12);
    }
  });
}

export function cycGradient() {
  return make('cyc', 64, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#2e221c');
    grd.addColorStop(0.5, '#6e5546');
    grd.addColorStop(1, '#8a705e');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  });
}

export function screenStandby() {
  return make('standby', 256, 160, (g, w, h) => {
    g.fillStyle = '#0d0b0a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#d46a39';
    g.font = '600 18px Inter, Arial';
    g.fillText('NO SIGNAL', 80, 86);
  });
}
