import { create } from 'zustand';
import { needsSecondActor } from '../data/presets';
import { compStateFor, isCompMode, type CompState } from '../data/composition';
import { AVATARS, CROWD_DEFAULT, CROWD_MAX, CROWD_MIN, CROWD_STEP, FRAMING_LAYOUTS, type CastMember } from '../data/framing';

export type AppMode = 'home' | 'presentation' | 'simulation';
export type ViewMode = 'split' | 'workspace' | 'live';
export type ControlMode = 'auto' | 'manual';
export type RigMode = 'tripod' | 'free';
/** Screen elements the student can hide to keep the views clear. */
export type UiPart = 'info' | 'dock' | 'hud' | 'titles' | 'overlayText' | 'overlay' | 'cards';
export type UiVis = Record<UiPart, boolean>;
const UI_ALL: UiVis = { info: true, dock: true, hud: true, titles: true, overlayText: true, overlay: true, cards: true };

interface SimState {
  mode: AppMode;
  slide: number; // 0-based
  returnSlide: number | null;
  presetId: string | null;
  viewMode: ViewMode;
  controlMode: ControlMode;
  rigMode: RigMode;
  showLabels: boolean;
  interaction: boolean;
  selectedId: string | null;
  showGuides: boolean;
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
  /** Which screen elements are visible. */
  ui: UiVis;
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
  toggleLabels: () => void;
  toggleInteraction: () => void;
  select: (id: string | null) => void;
  toggleGuides: () => void;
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
  toggleUi: (k: UiPart) => void;
  showAllUi: () => void;
  toggleClean: (on?: boolean) => void;
}

const layoutFor = (id: string | null) => (FRAMING_LAYOUTS[id ?? ''] ?? []).map((m) => ({ ...m }));
const castFor = (id: string | null) => ({ cast: layoutFor(id), crowdCount: CROWD_DEFAULT });
const castSel = (id: string) => `cast-${id}`;
const compFor = (id: string | null, prev: CompState | null) => ({ comp: isCompMode(id) ? compStateFor(id, undefined, prev ? { guides: prev.guides } : undefined) : null });

export const TOTAL_SLIDES = 40;

export const useSim = create<SimState>((set, get) => ({
  mode: 'home',
  slide: 0,
  returnSlide: null,
  presetId: null,
  viewMode: 'split',
  controlMode: 'manual',
  rigMode: 'tripod',
  showLabels: true,
  interaction: true,
  selectedId: null,
  showGuides: true,
  demoRunning: false,
  secondActor: false,
  showEquipment: true,
  cast: [],
  crowdCount: CROWD_DEFAULT,
  comp: null,
  ui: { ...UI_ALL },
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
      selectedId: s.selectedId?.startsWith('cast-') || s.selectedId?.startsWith('depth-') ? null : s.selectedId,
    })),
  setViewMode: (viewMode) => set({ viewMode }),
  toggleUi: (k) => set((s) => ({ ui: { ...s.ui, [k]: !s.ui[k] } })),
  showAllUi: () => set({ ui: { ...UI_ALL }, clean: false, showLabels: true }),
  toggleClean: (on) => set((s) => ({ clean: on ?? !s.clean })),
  setControlMode: (controlMode) => set({ controlMode }),
  setRigMode: (rigMode) => set({ rigMode }),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  toggleInteraction: () =>
    set((s) => ({ interaction: !s.interaction, selectedId: s.interaction ? null : s.selectedId })),
  select: (selectedId) => set({ selectedId }),
  toggleGuides: () => set((s) => ({ showGuides: !s.showGuides })),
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
