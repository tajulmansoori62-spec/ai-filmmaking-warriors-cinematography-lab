import { create } from 'zustand';
import { needsSecondActor } from '../data/presets';
import { compStateFor, isCompMode, type CompState } from '../data/composition';
import { MOVE_MAP, isMoveId } from '../data/movements';
import { AVATARS, CROWD_DEFAULT, CROWD_MAX, CROWD_MIN, CROWD_STEP, FRAMING_LAYOUTS, type CastMember } from '../data/framing';

export type AppMode = 'home' | 'presentation' | 'simulation';
export type ViewMode = 'split' | 'workspace' | 'live';
export type ControlMode = 'auto' | 'manual';
export type RigMode = 'tripod' | 'free';
/** Camera Movement Lab UI state (the per-frame time lives in state/moves.ts). */
export interface MoveUi {
  variant: string;
  /** comparison pair id, or null */
  pair: string | null;
  /** in a comparison: which movement the Live Camera View shows */
  live: 'a' | 'b';
  speed: number;
}
/** Interface panels (layout) the student can hide to give the views more space. */
export type UiPart = 'info' | 'dock' | 'titles' | 'cards';
export type UiVis = Record<UiPart, boolean>;
const UI_ALL: UiVis = { info: true, dock: true, titles: true, cards: true };

/**
 * Overlays drawn ON TOP of the 3D views (never inside the WebGL camera image).
 * One central state: every text / overlay component reads it through `effVis`.
 */
export type VisKey = 'text' | 'annotations' | 'path' | 'hud' | 'grid';
export type VisState = Record<VisKey, boolean>;
export const VIS_DEFAULT: VisState = { text: true, annotations: true, path: true, hud: false, grid: true };
const VIS_NONE: VisState = { text: false, annotations: false, path: false, hud: false, grid: false };

/** What is actually visible: Clean Cinematic View (or the panel-free Clean View) hides every overlay. */
export function effVis(s: { vis: VisState; cinematic: boolean; clean: boolean }): VisState {
  return s.cinematic || s.clean ? VIS_NONE : s.vis;
}

interface SimState {
  mode: AppMode;
  slide: number; // 0-based
  returnSlide: number | null;
  presetId: string | null;
  viewMode: ViewMode;
  controlMode: ControlMode;
  rigMode: RigMode;
  interaction: boolean;
  selectedId: string | null;
  demoRunning: boolean;
  /** Second actor (needed for Over the Shoulder). */
  secondActor: boolean;
  /** Light stands, fixtures and set props. Light sources stay on either way. */
  showEquipment: boolean;
  /** Camera Framing Lab: the people standing at the event, editable by the student. */
  cast: CastMember[];
  /** Number of people in the Crowd Shot. */
  crowdCount: number;
  /** Composition Lab: subject placement, light look, layers and guide toggles. Null outside the lab. */
  comp: CompState | null;
  /** Camera Movement Lab. Null outside the lab. */
  move: MoveUi | null;
  /** Which interface panels are visible. */
  ui: UiVis;
  /** Overlay visibility (text, annotations, camera path, HUD, grid). */
  vis: VisState;
  /** Clean Cinematic View: all overlays hidden, panels and controls stay. Reversible. */
  cinematic: boolean;
  /** Clean View: everything but the 3D workspace and the camera image is hidden. */
  clean: boolean;

  setMode: (m: AppMode) => void;
  setSlide: (i: number) => void;
  openSimulation: (presetId: string | null, fromSlide?: number) => void;
  backToPresentation: () => void;
  setPreset: (id: string | null) => void;
  setViewMode: (v: ViewMode) => void;
  setControlMode: (c: ControlMode) => void;
  setRigMode: (r: RigMode) => void;
  toggleInteraction: () => void;
  select: (id: string | null) => void;
  setDemoRunning: (b: boolean) => void;
  toggleSecondActor: () => void;
  toggleEquipment: () => void;
  moveCast: (id: string, dx: number, dz: number) => void;
  turnCast: (id: string, deg: number) => void;
  toggleCast: (id: string) => void;
  addCast: () => void;
  removeCast: () => void;
  resetCast: () => void;
  setCrowd: (n: number) => void;
  setComp: (patch: Partial<CompState>) => void;
  setMove: (patch: Partial<MoveUi>) => void;
  toggleUi: (k: UiPart) => void;
  toggleVis: (k: VisKey) => void;
  setCinematic: (on: boolean) => void;
  showAllUi: () => void;
  toggleClean: (on?: boolean) => void;
}

const layoutFor = (id: string | null) => (FRAMING_LAYOUTS[id ?? ''] ?? []).map((m) => ({ ...m }));
const castFor = (id: string | null) => ({ cast: layoutFor(id), crowdCount: CROWD_DEFAULT });
const castSel = (id: string) => `cast-${id}`;
const moveFor = (id: string | null, prev: MoveUi | null) => ({
  move: isMoveId(id) ? { variant: MOVE_MAP[id].variants[0].id, pair: null, live: 'a' as const, speed: prev?.speed ?? 1 } : null,
});
const compFor = (id: string | null, prev: CompState | null) => ({ comp: isCompMode(id) ? compStateFor(id, undefined, prev ? { guides: prev.guides } : undefined) : null });

export const TOTAL_SLIDES = 74;
/** Final Summary slide (index). */
export const SUMMARY_SLIDE = 72;

export const useSim = create<SimState>((set, get) => ({
  mode: 'home',
  slide: 0,
  returnSlide: null,
  presetId: null,
  viewMode: 'split',
  controlMode: 'manual',
  rigMode: 'tripod',
  interaction: true,
  selectedId: null,
  demoRunning: false,
  secondActor: false,
  showEquipment: true,
  cast: [],
  crowdCount: CROWD_DEFAULT,
  comp: null,
  move: null,
  ui: { ...UI_ALL },
  vis: { ...VIS_DEFAULT },
  cinematic: false,
  clean: false,

  setMode: (mode) => set({ mode }),
  setSlide: (i) => set({ slide: Math.max(0, Math.min(TOTAL_SLIDES - 1, i)) }),
  openSimulation: (presetId, fromSlide) =>
    set({
      mode: 'simulation',
      presetId,
      secondActor: needsSecondActor(presetId),
      returnSlide: fromSlide ?? get().slide,
      selectedId: null,
      ...castFor(presetId),
      ...compFor(presetId, get().comp),
      ...moveFor(presetId, get().move),
    }),
  backToPresentation: () => {
    const r = get().returnSlide;
    set({ mode: 'presentation', slide: r ?? get().slide, selectedId: null });
  },
  setPreset: (presetId) =>
    set((s) => ({
      presetId,
      secondActor: needsSecondActor(presetId),
      ...castFor(presetId),
      ...compFor(presetId, s.comp),
      ...moveFor(presetId, s.move),
      selectedId: s.selectedId?.startsWith('cast-') || s.selectedId?.startsWith('depth-') ? null : s.selectedId,
    })),
  setViewMode: (viewMode) => set({ viewMode }),
  setMove: (patch) => set((s) => (s.move ? { move: { ...s.move, ...patch } } : {})),
  toggleUi: (k) => set((s) => ({ ui: { ...s.ui, [k]: !s.ui[k] } })),
  // leaving Cinematic first shows the student's own overlay choices again; "Show All" restores everything
  toggleVis: (k) => set((s) => (s.cinematic ? { cinematic: false, vis: { ...VIS_NONE, [k]: true } } : { vis: { ...s.vis, [k]: !s.vis[k] } })),
  setCinematic: (cinematic) => set({ cinematic }),
  showAllUi: () => set({ ui: { ...UI_ALL }, clean: false, cinematic: false, vis: { ...VIS_DEFAULT, hud: true } }),
  toggleClean: (on) => set((s) => ({ clean: on ?? !s.clean })),
  setControlMode: (controlMode) => set({ controlMode }),
  setRigMode: (rigMode) => set({ rigMode }),
  toggleInteraction: () =>
    set((s) => ({ interaction: !s.interaction, selectedId: s.interaction ? null : s.selectedId })),
  select: (selectedId) => set({ selectedId }),
  setDemoRunning: (demoRunning) => set({ demoRunning }),
  toggleSecondActor: () => set((s) => ({ secondActor: !s.secondActor })),
  toggleEquipment: () => set((s) => ({ showEquipment: !s.showEquipment })),
  moveCast: (id, dx, dz) =>
    set((s) => ({
      cast: s.cast.map((m) =>
        m.id === id ? { ...m, x: Math.max(-6, Math.min(6, m.x + dx)), z: Math.max(-3.6, Math.min(8, m.z + dz)) } : m,
      ),
    })),
  turnCast: (id, deg) => set((s) => ({ cast: s.cast.map((m) => (m.id === id ? { ...m, rot: (m.rot + deg + 360) % 360 } : m)) })),
  toggleCast: (id) =>
    set((s) => ({
      cast: s.cast.map((m) => (m.id === id ? { ...m, visible: !m.visible } : m)),
      selectedId: s.selectedId === castSel(id) ? null : s.selectedId,
    })),
  addCast: () =>
    set((s) => {
      if (s.presetId === 'crowd-shot') return { crowdCount: Math.min(CROWD_MAX, s.crowdCount + CROWD_STEP) };
      const hidden = s.cast.find((m) => !m.visible && !m.pov);
      if (hidden) return { cast: s.cast.map((m) => (m === hidden ? { ...m, visible: true } : m)) };
      if (s.cast.length >= 8) return {};
      const used = new Set(s.cast.map((m) => m.avatar));
      const av = AVATARS.find((a) => !used.has(a.key)) ?? AVATARS[s.cast.length % AVATARS.length];
      const shown = s.cast.filter((m) => !m.pov);
      const right = shown.reduce((mx, m) => Math.max(mx, m.x), -0.75);
      const n = s.cast.length + 1;
      return {
        cast: [...s.cast, { id: `p${n}`, avatar: av.key, x: Math.min(5, right + 0.74), z: 0.3, rot: -20, pose: 'stand', visible: true, role: 'Naya character: tumne add kiya' }],
      };
    }),
  removeCast: () =>
    set((s) => {
      if (s.presetId === 'crowd-shot') return { crowdCount: Math.max(CROWD_MIN, s.crowdCount - CROWD_STEP) };
      const shown = s.cast.filter((m) => m.visible && !m.pov);
      if (shown.length <= 1) return {};
      const last = shown[shown.length - 1];
      return {
        cast: s.cast.map((m) => (m === last ? { ...m, visible: false } : m)),
        selectedId: s.selectedId === castSel(last.id) ? null : s.selectedId,
      };
    }),
  resetCast: () => set((s) => ({ ...castFor(s.presetId), selectedId: s.selectedId?.startsWith('cast-') ? null : s.selectedId })),
  setCrowd: (n) => set({ crowdCount: Math.max(CROWD_MIN, Math.min(CROWD_MAX, n)) }),
  setComp: (patch) => set((s) => (s.comp ? { comp: { ...s.comp, ...patch } } : {})),
}));
