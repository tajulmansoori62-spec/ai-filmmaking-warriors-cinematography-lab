// Studio visibility controls. One central state (store.vis + cinematic + clean), read by every overlay.
//  - SHOW / HIDE ALL TEXT (T)      - CLEAN CINEMATIC VIEW (V): no overlays, controls stay
//  - Display menu: Annotations, Camera Path, Camera HUD, Grid & Helpers, Equipment + interface panels
//  - Only Views (H): panels hidden too · Fullscreen (F)
import { useEffect, useRef, useState } from 'react';
import { Box, Check, Clapperboard, Columns2, Expand, Layers, Minimize, MonitorPlay, RotateCcw, SlidersHorizontal, Type, EyeOff } from 'lucide-react';
import { effVis, useSim, type UiPart, type ViewMode, type VisKey } from '../../state/store';

const OVERLAYS: { k: VisKey; label: string; hint: string }[] = [
  { k: 'text', label: 'All Text', hint: 'Labels, readouts, tags, floating text (sab ek saath)' },
  { k: 'annotations', label: 'Annotations', hint: 'Educational markers + composition guides' },
  { k: 'path', label: 'Camera Path', hint: 'Movement ki trajectory line aur arrows' },
  { k: 'hud', label: 'Camera HUD', hint: 'Live view par mm, f-stop, REC (default OFF)' },
  { k: 'grid', label: 'Grid & Helper Lines', hint: 'Frame guides, frustum, focus plane, height line' },
];
const PANELS: { k: UiPart; label: string; hint: string }[] = [
  { k: 'info', label: 'Info Panel', hint: 'Explanation text panel' },
  { k: 'dock', label: 'Bottom Controls', hint: 'Camera control dock' },
  { k: 'titles', label: 'Panel Titles & Hints', hint: 'Panel headers aur hint lines' },
  { k: 'cards', label: 'Object Cards & Compare Strip', hint: 'Selected object card, compare buttons' },
];

export function isFullscreen() {
  return !!document.fullscreenElement;
}
export function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
function useFullscreen() {
  const [fs, setFs] = useState(isFullscreen());
  useEffect(() => {
    const f = () => setFs(isFullscreen());
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  return fs;
}

/** Toggles all text; leaving Cinematic View brings text back with the student's other choices. */
export function toggleAllText() {
  const s = useSim.getState();
  if (s.cinematic) {
    useSim.setState({ cinematic: false, vis: { ...s.vis, text: true } });
    return;
  }
  s.toggleVis('text');
}
export function toggleCinematic() {
  const s = useSim.getState();
  s.setCinematic(!s.cinematic);
}

function Row({ on, label, hint, onClick, dim }: { on: boolean; label: string; hint: string; onClick: () => void; dim?: boolean }) {
  return (
    <button className={`dm-row ${on ? 'on' : ''} ${dim ? 'dim' : ''}`} role="menuitemcheckbox" aria-checked={on} onClick={onClick}>
      <span className="dm-check">{on && <Check size={13} />}</span>
      <span className="dm-text">
        <b>{label}</b>
        <small>{hint}</small>
      </span>
    </button>
  );
}

/** Toolbar: Text switch, Clean Cinematic View, Display menu, Only Views, Fullscreen. */
export function DisplayMenu() {
  const ui = useSim((s) => s.ui);
  const vis = useSim((s) => s.vis);
  const cinematic = useSim((s) => s.cinematic);
  const ev = useSim(effVis);
  const toggleUi = useSim((s) => s.toggleUi);
  const toggleVis = useSim((s) => s.toggleVis);
  const showAllUi = useSim((s) => s.showAllUi);
  const showEquipment = useSim((s) => s.showEquipment);
  const toggleEquipment = useSim((s) => s.toggleEquipment);
  const toggleClean = useSim((s) => s.toggleClean);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const fs = useFullscreen();

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [open]);

  return (
    <div className="display-ctl" ref={box}>
      <button className={`toggle text-btn ${ev.text ? '' : 'on'}`} onClick={toggleAllText} aria-pressed={!ev.text} title="Saara text hide / show (T)">
        <Type size={15} /> {ev.text ? 'Hide All Text' : 'Show All Text'} <kbd>T</kbd>
      </button>
      <button className={`toggle cine-btn ${cinematic ? 'on' : ''}`} onClick={toggleCinematic} aria-pressed={cinematic} title="Clean Cinematic View: koi overlay nahi, sirf film scene (V)">
        <Clapperboard size={15} /> {cinematic ? 'Exit Cinematic' : 'Clean Cinematic View'} <kbd>V</kbd>
      </button>
      <button className={`toggle ${open ? 'on' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" title="Har overlay aur panel alag se">
        <SlidersHorizontal size={15} /> Display
      </button>
      <button className="toggle" onClick={() => { setOpen(false); toggleClean(true); }} title="Only Views: panels bhi hide (H)">
        <EyeOff size={15} /> <kbd>H</kbd>
      </button>
      <button className={`toggle ${fs ? 'on' : ''}`} onClick={toggleFullscreen} title="Fullscreen (F)" aria-label="Fullscreen">
        {fs ? <Minimize size={15} /> : <Expand size={15} />}
      </button>
      {open && (
        <div className="display-menu" role="menu" aria-label="Display options">
          <div className="dm-head">
            <Layers size={14} /> OVERLAYS IN THE 3D VIEWS
          </div>
          {cinematic && <p className="dm-note">Clean Cinematic View ON hai: sab overlays chhupe hain. Koi option tick karoge to Cinematic band ho jayega.</p>}
          {OVERLAYS.map((p) => (
            <Row key={p.k} on={ev[p.k]} dim={cinematic && vis[p.k]} label={p.label} hint={p.hint} onClick={() => toggleVis(p.k)} />
          ))}
          <Row on={showEquipment} label="Equipment" hint="Tripod, dolly, crane, lights ke models" onClick={toggleEquipment} />
          <div className="dm-head sub">INTERFACE PANELS</div>
          {PANELS.map((p) => (
            <Row key={p.k} on={ui[p.k]} label={p.label} hint={p.hint} onClick={() => toggleUi(p.k)} />
          ))}
          <div className="dm-foot">
            <button className="mini-btn wide" onClick={showAllUi}>
              <RotateCcw size={13} /> Show All
            </button>
            <button className="mini-btn wide on" onClick={() => { setOpen(false); toggleCinematic(); }}>
              <Clapperboard size={13} /> Cinematic
            </button>
            <button className="mini-btn wide" onClick={() => { setOpen(false); toggleClean(true); }}>
              <EyeOff size={13} /> Only Views
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const VIEWS: { id: ViewMode; label: string; icon: JSX.Element }[] = [
  { id: 'workspace', label: 'Workspace', icon: <Box size={15} /> },
  { id: 'split', label: 'Split', icon: <Columns2 size={15} /> },
  { id: 'live', label: 'Camera', icon: <MonitorPlay size={15} /> },
];

/** Small floating bar shown only in Only Views mode. */
export function CleanBar() {
  const clean = useSim((s) => s.clean);
  const toggleClean = useSim((s) => s.toggleClean);
  const viewMode = useSim((s) => s.viewMode);
  const setViewMode = useSim((s) => s.setViewMode);
  const fs = useFullscreen();
  if (!clean) return null;
  return (
    <div className="clean-bar" role="toolbar" aria-label="Only Views">
      <div className="seg">
        {VIEWS.map((v) => (
          <button key={v.id} className={viewMode === v.id ? 'on' : ''} onClick={() => setViewMode(v.id)} title={`${v.label} view`}>
            {v.icon} {v.label}
          </button>
        ))}
      </div>
      <button className="toggle" onClick={toggleFullscreen} title="Fullscreen (F)" aria-label="Fullscreen">
        {fs ? <Minimize size={15} /> : <Expand size={15} />}
      </button>
      <button className="btn btn-primary" onClick={() => toggleClean(false)} title="Controls wapas lao (H / Esc)">
        Show UI <kbd>H</kbd>
      </button>
    </div>
  );
}
