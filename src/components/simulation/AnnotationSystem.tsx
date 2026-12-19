// Screen-space educational labels with guide lines, projected from 3D anchors every frame.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { anchors, frameHooks, labelText, type Rect } from '../../three/registry';
import { rig } from '../../state/rig';
import { useSim, effVis } from '../../state/store';

type Lod = 'near' | 'mid' | 'always' | 'prop';
interface LabelDef {
  id: string; // anchor id
  text: string;
  select?: string; // object id to select on click
  lod: Lod;
  dx: number;
  dy: number;
}

const LABELS: LabelDef[] = [
  { id: 'camera-body', text: 'Camera Body', select: 'camera-body', lod: 'always', dx: 50, dy: -70 },
  { id: 'cinema-lens', text: 'Cinema Lens', select: 'cinema-lens', lod: 'near', dx: -70, dy: -80 },
  { id: 'focus-ring', text: 'Focus Ring', select: 'focus-ring', lod: 'near', dx: -120, dy: 50 },
  { id: 'zoom-ring', text: 'Zoom Ring', select: 'zoom-ring', lod: 'near', dx: -150, dy: -20 },
  { id: 'aperture-ring', text: 'Aperture Ring', select: 'aperture-ring', lod: 'near', dx: -70, dy: 100 },
  { id: 'camera-monitor', text: 'Camera Monitor', select: 'camera-monitor', lod: 'near', dx: -40, dy: -110 },
  { id: 'tripod-head', text: 'Tripod Head', select: 'tripod-head', lod: 'near', dx: -140, dy: 20 },
  { id: 'pan-control', text: 'Pan Control', select: 'pan-control', lod: 'near', dx: 120, dy: 50 },
  { id: 'tilt-control', text: 'Tilt Control', select: 'tilt-control', lod: 'near', dx: 130, dy: -10 },
  { id: 'tripod-handle', text: 'Tripod Handle', select: 'tripod-handle', lod: 'near', dx: 90, dy: 70 },
  { id: 'tripod', text: 'Tripod', select: 'tripod', lod: 'mid', dx: 80, dy: 40 },
  { id: 'camera-height', text: 'Camera Height', lod: 'always', dx: 60, dy: 0 },
  { id: 'camera-position', text: 'Camera Position', lod: 'always', dx: 50, dy: 46 },
  { id: 'subject', text: 'Actor (Subject)', select: 'subject', lod: 'always', dx: 60, dy: -50 },
  { id: 'second-actor', text: 'Second Actor', select: 'second-actor', lod: 'always', dx: -70, dy: -50 },
  { id: 'restaurant-set', text: 'Restaurant Set', select: 'restaurant-set', lod: 'always', dx: 60, dy: -40 },
  { id: 'key-light', text: 'Key Light', select: 'key-light', lod: 'always', dx: -60, dy: -46 },
  { id: 'softbox', text: 'Softbox', select: 'softbox', lod: 'mid', dx: -80, dy: 40 },
  { id: 'fill-light', text: 'Fill Light', select: 'fill-light', lod: 'always', dx: 60, dy: -46 },
  { id: 'back-light', text: 'Back Light', select: 'back-light', lod: 'always', dx: 60, dy: -40 },
  { id: 'pocket-watch', text: 'Story Prop', select: 'pocket-watch', lod: 'prop', dx: 70, dy: 30 },
  { id: 'clapperboard', text: 'Clapperboard', select: 'clapperboard', lod: 'prop', dx: 60, dy: -40 },
  { id: 'video-village', text: 'Director Monitor', select: 'video-village', lod: 'prop', dx: -60, dy: -40 },
  { id: 'c-stand', text: 'C-Stand + Flag', select: 'c-stand', lod: 'prop', dx: 50, dy: -30 },
  { id: 'dolly-track', text: 'Dolly Track', select: 'dolly-track', lod: 'prop', dx: 50, dy: -30 },
  { id: 'apple-box', text: 'Apple Boxes', select: 'apple-box', lod: 'prop', dx: -60, dy: -30 },
  { id: 'cyclorama', text: 'Cyclorama', select: 'cyclorama', lod: 'prop', dx: 40, dy: -30 },
  // Camera Framing Lab (event venue): names come from labelText
  { id: 'cast-p1', text: 'Person 1', select: 'cast-p1', lod: 'always', dx: 40, dy: -44 },
  { id: 'cast-p2', text: 'Person 2', select: 'cast-p2', lod: 'always', dx: -40, dy: -44 },
  { id: 'cast-p3', text: 'Person 3', select: 'cast-p3', lod: 'always', dx: 40, dy: -64 },
  { id: 'cast-p4', text: 'Person 4', select: 'cast-p4', lod: 'always', dx: -40, dy: -64 },
  { id: 'cast-p5', text: 'Person 5', select: 'cast-p5', lod: 'always', dx: 40, dy: -84 },
  { id: 'cast-p6', text: 'Person 6', select: 'cast-p6', lod: 'always', dx: -40, dy: -84 },
  { id: 'cast-p7', text: 'Person 7', select: 'cast-p7', lod: 'always', dx: 40, dy: -104 },
  { id: 'cast-p8', text: 'Person 8', select: 'cast-p8', lod: 'always', dx: -40, dy: -104 },
  { id: 'crowd', text: 'Crowd', select: 'crowd', lod: 'always', dx: -60, dy: -60 },
  { id: 'event-stage', text: 'Event Stage + LED Screen', select: 'event-stage', lod: 'always', dx: 50, dy: -40 },
  { id: 'stage-lights', text: 'Stage Lights (Truss)', select: 'stage-lights', lod: 'always', dx: -60, dy: -30 },
  { id: 'festoon-lights', text: 'Festoon Lights', select: 'festoon-lights', lod: 'always', dx: -50, dy: -40 },
  // Composition Lab (park)
  { id: 'comp-meera', text: 'Meera (Subject)', select: 'comp-meera', lod: 'always', dx: 50, dy: -50 },
  { id: 'comp-arjun', text: 'Arjun', select: 'comp-arjun', lod: 'always', dx: 50, dy: -40 },
  { id: 'depth-fg', text: 'Foreground: Flowers', select: 'depth-fg', lod: 'always', dx: -70, dy: -40 },
  { id: 'depth-mg', text: 'Midground: Meera', select: 'depth-mg', lod: 'always', dx: 60, dy: -50 },
  { id: 'depth-bg', text: 'Background: Gazebo', select: 'depth-bg', lod: 'always', dx: 50, dy: -40 },
  { id: 'lake-horizon', text: 'Lake + Horizon', select: 'lake-horizon', lod: 'always', dx: -50, dy: -40 },
  { id: 'colonnade', text: 'Pillars (Vertical)', select: 'colonnade', lod: 'always', dx: 50, dy: -40 },
  { id: 'staircase', text: 'Staircase (Diagonal)', select: 'staircase', lod: 'always', dx: -50, dy: -40 },
  { id: 'curved-path', text: 'Curved Path', select: 'curved-path', lod: 'always', dx: 60, dy: -30 },
  { id: 'railway', text: 'Railway (Converging)', select: 'railway', lod: 'always', dx: -60, dy: -40 },
  { id: 'park-bench', text: 'Park Bench', select: 'park-bench', lod: 'always', dx: -50, dy: -40 },
  { id: 'playground', text: 'Playground', select: 'playground', lod: 'always', dx: 50, dy: -40 },
  { id: 'park-trees', text: 'Trees', select: 'park-trees', lod: 'prop', dx: -40, dy: -30 },
  { id: 'fourth-wall', text: 'Fourth Wall (imaginary)', lod: 'always', dx: 50, dy: -40 },
];

function isShown(o: THREE.Object3D) {
  let p: THREE.Object3D | null = o;
  while (p) {
    if (!p.visible) return false;
    p = p.parent;
  }
  return true;
}

export function AnnotationSystem() {
  const ev = useSim(effVis);
  const showLabels = ev.annotations && ev.text;
  const textOn = ev.text;
  const selectedId = useSim((s) => s.selectedId);
  const interaction = useSim((s) => s.interaction);
  const select = useSim((s) => s.select);
  const layer = useRef<HTMLDivElement>(null);
  const labelEls = useRef<(HTMLButtonElement | null)[]>([]);
  const lineEls = useRef<(SVGLineElement | null)[]>([]);
  const dotEls = useRef<(SVGCircleElement | null)[]>([]);
  const textEls = useRef<(HTMLSpanElement | null)[]>([]);
  const state = useRef({ showLabels, selectedId, textOn });
  state.current = { showLabels, selectedId, textOn };

  useEffect(() => {
    const v = new THREE.Vector3();
    const camPos = new THREE.Vector3();
    const placed: { x: number; y: number; w: number; h: number }[] = [];
    frameHooks.afterRender = (cam: THREE.PerspectiveCamera, ws: Rect | null) => {
      const { showLabels: show, selectedId: sel, textOn: tOn } = state.current;
      placed.length = 0;
      cam.getWorldPosition(camPos);
      const rigDist = camPos.distanceTo(v.set(rig.x, rig.y, rig.z));
      LABELS.forEach((L, i) => {
        const el = labelEls.current[i], line = lineEls.current[i], dot = dotEls.current[i];
        if (!el || !line || !dot) return;
        const hide = () => {
          el.style.visibility = 'hidden';
          line.style.visibility = 'hidden';
          dot.style.visibility = 'hidden';
        };
        const isSel = tOn && !!sel && L.select === sel;
        const a = anchors.get(L.id);
        if (!ws || !a || !isShown(a) || (!show && !isSel)) return hide();
        a.getWorldPosition(v);
        const objDist = camPos.distanceTo(v);
        if (!isSel) {
          if (L.lod === 'near' && rigDist > 3.4) return hide();
          if (L.lod === 'mid' && rigDist > 12 && L.id !== 'softbox') return hide();
          if (L.id === 'softbox' && objDist > 12) return hide();
          if (L.lod === 'prop' && objDist > 7.5) return hide();
        }
        v.project(cam);
        if (v.z > 1 || v.z < -1) return hide();
        const x = (v.x * 0.5 + 0.5) * ws.w;
        const y = (-v.y * 0.5 + 0.5) * ws.h;
        if (x < -20 || y < -20 || x > ws.w + 20 || y > ws.h + 20) return hide();
        // dynamic texts
        const t = textEls.current[i];
        if (t) {
          if (L.id === 'camera-height') t.textContent = `Camera Height · ${rig.y.toFixed(2)} m`;
          else if (L.id === 'camera-position') t.textContent = `Camera Position · ${rig.x.toFixed(1)}, ${rig.z.toFixed(1)}`;
          else if (L.id === 'camera-body') t.textContent = rigDist > 3.4 ? 'Cinema Camera' : 'Camera Body';
          else if (labelText.has(L.id) && t.textContent !== labelText.get(L.id)) t.textContent = labelText.get(L.id)!;
        }
        const w = el.offsetWidth || 90, h = el.offsetHeight || 24;
        let lx = x + L.dx - (L.dx < 0 ? w : 0);
        let ly = y + L.dy - h / 2;
        // simple collision avoidance
        for (let k = 0; k < 6; k++) {
          const hit = placed.find((p) => lx < p.x + p.w + 4 && lx + w + 4 > p.x && ly < p.y + p.h + 3 && ly + h + 3 > p.y);
          if (!hit) break;
          ly = L.dy < 0 ? hit.y - h - 4 : hit.y + hit.h + 4;
        }
        lx = Math.max(4, Math.min(ws.w - w - 4, lx));
        ly = Math.max(4, Math.min(ws.h - h - 4, ly));
        placed.push({ x: lx, y: ly, w, h });
        el.style.visibility = 'visible';
        el.style.transform = `translate(${lx.toFixed(1)}px, ${ly.toFixed(1)}px)`;
        const ex = L.dx < 0 ? lx + w : lx;
        line.setAttribute('x1', x.toFixed(1));
        line.setAttribute('y1', y.toFixed(1));
        line.setAttribute('x2', ex.toFixed(1));
        line.setAttribute('y2', (ly + h / 2).toFixed(1));
        line.style.visibility = 'visible';
        dot.setAttribute('cx', x.toFixed(1));
        dot.setAttribute('cy', y.toFixed(1));
        dot.style.visibility = 'visible';
      });
    };
    return () => {
      frameHooks.afterRender = null;
    };
  }, []);

  return (
    <div className="annotations" ref={layer}>
      <svg className="annotation-lines">
        {LABELS.map((L, i) => (
          <g key={L.id} className={selectedId && L.select === selectedId ? 'active' : ''}>
            <line ref={(el) => (lineEls.current[i] = el)} />
            <circle ref={(el) => (dotEls.current[i] = el)} r={3.2} />
          </g>
        ))}
      </svg>
      {LABELS.map((L, i) => (
        <button
          key={L.id}
          ref={(el) => {
            if (el && !el.dataset.bound) {
              // stop the native event before OrbitControls (on the workspace) captures the pointer
              el.addEventListener('pointerdown', (ev) => ev.stopPropagation());
              el.dataset.bound = '1';
            }
            labelEls.current[i] = el;
          }}
          className={`annotation-label ${selectedId && L.select === selectedId ? 'active' : ''} ${L.select ? '' : 'static'}`}
          style={{ visibility: 'hidden' }}
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            if (L.select && interaction) select(L.select === selectedId ? null : L.select);
          }}
          tabIndex={L.select && interaction ? 0 : -1}
          title={L.select ? (interaction ? 'Click karke details dekho' : 'Object Interaction OFF hai') : undefined}
        >
          <span ref={(el) => (textEls.current[i] = el)}>{L.text}</span>
        </button>
      ))}
    </div>
  );
}
