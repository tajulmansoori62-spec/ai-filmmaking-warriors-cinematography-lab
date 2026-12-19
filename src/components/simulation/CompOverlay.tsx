// Composition guides drawn over the Live Camera View. Everything is projected every frame through the
// real cinema camera, so the lines, brackets and labels follow the actual rendered image.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useSim, effVis } from '../../state/store';
import { COMP_MAP, isCompMode, linePolylines, variantOf, type CompVariant } from '../../data/composition';
import type { Vec3 } from '../../data/presets';
import { anchors, liveHooks } from '../../three/registry';
import { compRefs } from './CompCast';
import { compRuntime } from '../../state/comp';

const W = 1600;
const H = 900;
const v3 = new THREE.Vector3();
const v4 = new THREE.Vector3();

/** World -> overlay coords (null when behind the camera). */
function proj(cam: THREE.PerspectiveCamera, p: THREE.Vector3): [number, number] | null {
  v3.copy(p).applyMatrix4(cam.matrixWorldInverse);
  if (v3.z > -0.05) return null;
  v3.applyMatrix4(cam.projectionMatrix);
  return [((v3.x + 1) / 2) * W, ((1 - v3.y) / 2) * H];
}

/** Polyline with near-plane clipping, returned as an SVG points string. */
function projLine(cam: THREE.PerspectiveCamera, pts: Vec3[]) {
  const near = -0.06;
  const cs = pts.map((p) => v4.set(p[0], p[1], p[2]).applyMatrix4(cam.matrixWorldInverse).clone());
  const out: string[] = [];
  const push = (c: THREE.Vector3) => {
    const q = c.clone().applyMatrix4(cam.projectionMatrix);
    out.push(`${(((q.x + 1) / 2) * W).toFixed(1)},${(((1 - q.y) / 2) * H).toFixed(1)}`);
  };
  for (let i = 0; i < cs.length; i++) {
    const a = cs[i];
    const prev = cs[i - 1];
    if (prev && (prev.z > near) !== (a.z > near)) {
      const t = (near - prev.z) / (a.z - prev.z);
      push(prev.clone().lerp(a, t));
    }
    if (a.z <= near) push(a);
  }
  return out.join(' ');
}

type Reg = Record<string, SVGElement | HTMLElement | null>;
const set = (el: SVGElement | HTMLElement | null | undefined, attrs: Record<string, string | number>) => {
  if (!el) return;
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
};
const show = (el: SVGElement | HTMLElement | null | undefined, on: boolean) => {
  if (el) (el as SVGElement).style.display = on ? '' : 'none';
};
const text = (el: SVGElement | HTMLElement | null | undefined, t: string) => {
  if (el && el.textContent !== t) el.textContent = t;
};

function rate(frac: number, lo: number, hi: number) {
  return frac < lo ? 'Too Little' : frac > hi ? 'Too Much' : 'Good';
}

export function CompOverlay({ forceGuides }: { forceGuides?: boolean }) {
  const presetId = useSim((s) => s.presetId);
  const ev = useSim(effVis);
  const comp = useSim((s) => s.comp);
  const selectedId = useSim((s) => s.selectedId);
  const r = useRef<Reg>({});
  const reg = (k: string) => (e: SVGElement | HTMLElement | null) => {
    r.current[k] = e;
  };
  const mode = isCompMode(presetId) ? presetId : null;
  const variant: CompVariant | null = mode && comp ? variantOf(mode, comp.variant) : null;
  const guides = !!comp && (comp.guides || !!forceGuides);
  const lines: Vec3[][] = !variant
    ? []
    : variant.line
      ? linePolylines(variant.line)
      : [];

  const state = useRef({ mode, variant, comp, selectedId, lines });
  state.current = { mode, variant, comp, selectedId, lines };

  useEffect(() => {
    const head = new THREE.Vector3();
    const eye = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    const hook = (cam: THREE.PerspectiveCamera) => {
      const { mode, variant, comp, selectedId, lines } = state.current;
      const R = r.current;
      if (!mode || !variant || !comp) return;
      // ---- subject eye + head top (live bones)
      let haveHead = false;
      if (compRefs.meeraHead) {
        compRefs.meeraHead.getWorldPosition(head);
        eye.copy(head);
        eye.y += 0.075;
        haveHead = true;
      }
      const eyeP = haveHead ? proj(cam, eye) : null;
      const topP = haveHead ? proj(cam, tmp.copy(head).add(new THREE.Vector3(0, compRuntime.headTop, 0))) : null;

      // subject ring + nearest intersection
      if (R.subj) {
        const on = !!eyeP && (mode === 'comp-thirds' || mode === 'comp-center' || mode === 'comp-basics');
        show(R.subj, on);
        if (on && eyeP) set(R.subj, { cx: eyeP[0], cy: eyeP[1] });
      }
      if (comp.grid) {
        const pts: [number, number][] = [[W / 3, H / 3], [(2 * W) / 3, H / 3], [W / 3, (2 * H) / 3], [(2 * W) / 3, (2 * H) / 3]];
        pts.forEach((p, i) => {
          const near = !!eyeP && Math.hypot(eyeP[0] - p[0], eyeP[1] - p[1]) < 70;
          set(R[`ix${i}`], { class: near ? 'ix hit' : 'ix' });
        });
      }
      // horizon (thirds lab)
      if (R.horizon) {
        const on = mode === 'comp-thirds';
        show(R.horizon, on);
        show(R.horizonT, on);
        if (on) {
          const fwd = tmp.set(0, 0, -1).applyQuaternion(cam.quaternion);
          fwd.y = 0;
          fwd.normalize();
          const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
          const c = new THREE.Vector3().copy(cam.position).addScaledVector(fwd, 2000);
          const a = proj(cam, c.clone().addScaledVector(right, -3000));
          const b = proj(cam, c.clone().addScaledVector(right, 3000));
          if (a && b) {
            set(R.horizon, { x1: a[0], y1: a[1], x2: b[0], y2: b[1] });
            const y = (a[1] + b[1]) / 2;
            // keep the label away from the subject: opposite half of the frame
            const subjLeft = !eyeP || eyeP[0] < W / 2;
            set(R.horizonT, { x: subjLeft ? W - 24 : 24, y: y - 12, 'text-anchor': subjLeft ? 'end' : 'start' });
            const third = y < H / 2 ? 'upper third' : 'lower third';
            const where = Math.abs(y - H / 3) < 40 ? 'upper third par' : Math.abs(y - (2 * H) / 3) < 40 ? 'lower third par' : Math.abs(y - H / 2) < 30 ? 'center mein' : `${third} ke paas`;
            text(R.horizonT, `HORIZON · ${where}`);
          }
        }
      }

      // ---- breathing space
      const kind = variant.breath;
      ['head', 'look', 'lead'].forEach((k) => show(R[`b-${k}`], kind === k && !!eyeP));
      if (kind === 'head' && topP && eyeP) {
        const x = Math.min(W - 60, eyeP[0] + 150);
        const top = Math.max(0, topP[1]);
        set(R.hLine, { x1: x, y1: 0, x2: x, y2: top });
        set(R.hTick1, { x1: x - 18, y1: 2, x2: x + 18, y2: 2 });
        set(R.hTick2, { x1: x - 18, y1: top, x2: x + 18, y2: top });
        set(R.hHead, { x1: eyeP[0] - 120, y1: topP[1], x2: x + 18, y2: topP[1] });
        const frac = (topP[1] / H);
        const label = topP[1] < 0 ? 'HEADROOM · sir kat raha hai (Too Little)' : `HEADROOM · ${Math.round(frac * 100)}% · ${rate(frac, 0.035, 0.16)}`;
        set(R.hText, { x: Math.min(W - 520, x + 26), y: Math.max(36, top / 2 + 10) });
        text(R.hText, label);
      }
      if ((kind === 'look' || kind === 'lead') && eyeP && compRefs.meeraRoot) {
        const root = compRefs.meeraRoot;
        const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion()));
        const base = kind === 'look' ? eye.clone() : eye.clone().add(new THREE.Vector3(0, -0.5, 0));
        const a = proj(cam, base);
        const b = proj(cam, base.clone().addScaledVector(dir, 0.6));
        if (a && b) {
          const sign = b[0] >= a[0] ? 1 : -1;
          const edge = sign > 0 ? W : 0;
          const room = Math.abs(edge - a[0]) / W;
          const k = kind === 'look' ? 'l' : 'd';
          set(R[`${k}Line`], { x1: a[0] + sign * 40, y1: a[1], x2: edge - sign * 14, y2: a[1] });
          set(R[`${k}Head`], { points: `${edge - sign * 4},${a[1]} ${edge - sign * 30},${a[1] - 14} ${edge - sign * 30},${a[1] + 14}` });
          set(R[`${k}Text`], { x: sign > 0 ? Math.min(W - 470, a[0] + 60) : Math.max(20, a[0] - 470), y: a[1] - 22 });
          text(R[`${k}Text`], `${kind === 'look' ? 'LOOK ROOM' : 'LEAD ROOM'} · ${Math.round(room * 100)}% · ${rate(room, 0.36, 0.78)}`);
        }
      }

      // ---- leading lines
      lines.forEach((pl, i) => {
        const el = R[`ln${i}`];
        if (el) set(el, { points: projLine(cam, pl) });
      });
      if (R.lnSubj) {
        show(R.lnSubj, lines.length > 0 && !!eyeP);
        if (eyeP && lines.length) set(R.lnSubj, { cx: eyeP[0], cy: eyeP[1] + 40 });
      }

      // ---- depth layers
      if (mode === 'comp-depth') {
        (['fg', 'mg', 'bg'] as const).forEach((k) => {
          const id = `depth-${k}`;
          const a = anchors.get(id);
          const g = R[`d-${k}`];
          let visible = !!a;
          let o = a;
          while (o && visible) {
            if (!o.visible) visible = false;
            o = o.parent as THREE.Object3D;
          }
          show(g, visible);
          if (!a || !visible) return;
          a.getWorldPosition(tmp);
          const p = proj(cam, tmp);
          if (!p) return show(g, false);
          const dist = cam.position.distanceTo(tmp.setY(cam.position.y));
          const x = Math.max(20, Math.min(W - 380, p[0] - 60));
          const y = Math.max(40, Math.min(H - 40, p[1]));
          set(g, { transform: `translate(${x.toFixed(0)},${y.toFixed(0)})`, class: `dlabel ${selectedId === id ? 'sel' : ''}` });
          text(R[`d-${k}-t`], `${k === 'fg' ? 'FOREGROUND' : k === 'mg' ? 'MIDGROUND' : 'BACKGROUND'} · ${dist.toFixed(1)} m`);
        });
      }

      // ---- fourth wall eye-line
      if (mode === 'comp-fourth' && eyeP) {
        const broken = comp.fourthBroken;
        show(R.eyeLine, !broken);
        show(R.eyeHit, broken);
        if (!broken && compRefs.arjunHead) {
          const ah = compRefs.arjunHead.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.075, 0));
          const ap = proj(cam, ah);
          if (ap) set(R.eyeLine, { x1: eyeP[0] + 24, y1: eyeP[1], x2: ap[0] - 24, y2: ap[1] });
          set(R.eyeText, { x: Math.max(20, eyeP[0] - 40), y: Math.max(36, eyeP[1] - 150) });
          text(R.eyeText, 'EYE-LINE · Arjun ki taraf (camera ignore)');
        }
        if (broken) {
          set(R.eyeHit, { cx: eyeP[0], cy: eyeP[1] });
          set(R.eyeText, { x: Math.max(20, eyeP[0] - 40), y: Math.max(36, eyeP[1] - 150) });
          text(R.eyeText, 'DIRECT EYE CONTACT · audience se baat');
        }
      }
    };
    liveHooks.add(hook);
    return () => {
      liveHooks.delete(hook);
    };
  }, []);

  if (!mode || !comp || !variant || !ev.annotations) return null;
  const story = mode === 'comp-story';
  return (
    <svg className={`comp-overlay${ev.text ? '' : ' no-text'}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
      {comp.grid && (
        <g className="thirds">
          <line x1={W / 3} y1={0} x2={W / 3} y2={H} />
          <line x1={(2 * W) / 3} y1={0} x2={(2 * W) / 3} y2={H} />
          <line x1={0} y1={H / 3} x2={W} y2={H / 3} />
          <line x1={0} y1={(2 * H) / 3} x2={W} y2={(2 * H) / 3} />
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} ref={reg(`ix${i}`)} className="ix" cx={i % 2 ? (2 * W) / 3 : W / 3} cy={i < 2 ? H / 3 : (2 * H) / 3} r={13} />
          ))}
        </g>
      )}
      {guides && (
        <g className="cg">
          {mode === 'comp-center' && (
            <g className="center-cross">
              <line x1={W / 2} y1={H / 2 - 40} x2={W / 2} y2={H / 2 + 40} />
              <line x1={W / 2 - 40} y1={H / 2} x2={W / 2 + 40} y2={H / 2} />
            </g>
          )}
          <circle ref={reg('subj')} className="subj" r={30} cx={-100} cy={-100} />
          <line ref={reg('horizon')} className="horizon" />
          <text ref={reg('horizonT')} className="glabel" />
          <g ref={reg('b-head')} style={{ display: 'none' }}>
            <line ref={reg('hLine')} className="bracket" />
            <line ref={reg('hTick1')} className="bracket" />
            <line ref={reg('hTick2')} className="bracket" />
            <line ref={reg('hHead')} className="dash" />
            <text ref={reg('hText')} className="glabel" />
          </g>
          <g ref={reg('b-look')} style={{ display: 'none' }}>
            <line ref={reg('lLine')} className="bracket" />
            <polygon ref={reg('lHead')} className="arrow" />
            <text ref={reg('lText')} className="glabel" />
          </g>
          <g ref={reg('b-lead')} style={{ display: 'none' }}>
            <line ref={reg('dLine')} className="bracket" />
            <polygon ref={reg('dHead')} className="arrow" />
            <text ref={reg('dText')} className="glabel" />
          </g>
          {lines.map((_, i) => (
            <polyline key={`${variant.id}-${i}`} ref={reg(`ln${i}`)} className="lead-line" />
          ))}
          <circle ref={reg('lnSubj')} className="subj" r={44} cx={-100} cy={-100} style={{ display: 'none' }} />
          {mode === 'comp-depth' &&
            (['fg', 'mg', 'bg'] as const).map((k) => (
              <g key={k} ref={reg(`d-${k}`)} className="dlabel">
                <rect x={0} y={-30} width={360} height={44} rx={8} />
                <text ref={reg(`d-${k}-t`)} x={16} y={0} />
              </g>
            ))}
          {mode === 'comp-fourth' && (
            <g>
              <line ref={reg('eyeLine')} className="bracket" markerEnd="url(#cg-arrow)" />
              <circle ref={reg('eyeHit')} className="subj" r={36} />
              <text ref={reg('eyeText')} className="glabel" />
            </g>
          )}
          {story && <text className="glabel big" x={28} y={H - 110}>{`${variant.label.toUpperCase()}`}</text>}
          <defs>
            <marker id="cg-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="#e6884e" />
            </marker>
          </defs>
        </g>
      )}
    </svg>
  );
}

/** Small caption under the live view: what the current lab shot teaches. */
export function compTitle(presetId: string | null) {
  return isCompMode(presetId) ? COMP_MAP[presetId].title : '';
}
