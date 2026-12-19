// Display controls: hide text / panels so the 3D workspace and the camera image stay clear.
// "Display" menu = choose what to show, "Clean View" (H) = only the views, Fullscreen (F).
import { useEffect, useRef, useState } from 'react';
import { Box, Columns2, Check, Expand, EyeOff, Layers, MonitorPlay, Minimize, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useSim, type UiPart, type ViewMode } from '../../state/store';

const PARTS: { k: UiPart; label: string; hint: string }[] = [
  { k: 'info', label: 'Info Panel', hint: 'Right side ka explanation text' },
  { k: 'dock', label: 'Bottom Controls', hint: 'Neeche ka camera control dock' },
  { k: 'hud', label: 'Camera HUD', hint: 'mm, f-stop, REC jaisi readings' },
  { k: 'titles', label: 'Panel Titles & Hints', hint: 'Panels ke header aur hint lines' },
  { k: 'overlayText', label: 'Composition Text', hint: 'Live view par likhe labels' },
  { k: 'overlay', label: 'Composition Lines', hint: 'Grid, arrows, lines, circles' },
  { k: 'cards', label: 'Object Cards & Tags', hint: 'Selected object cards, compare strip' },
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

/** Toolbar buttons: Display menu, Clean View, Fullscreen. */
export function DisplayMenu() {
  const ui = useSim((s) => s.ui);
  const toggleUi = useSim((s) => s.toggleUi);
  const showAllUi = useSim((s) => s.showAllUi);
  const showLabels = useSim((s) => s.showLabels);
  const toggleLabels = useSim((s) => s.toggleLabels);
  const showGuides = useSim((s) => s.showGuides);
  const toggleGuides = useSim((s) => s.toggleGuides);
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

  const hidden = PARTS.filter((p) => !ui[p.k]).length + (showLabels ? 0 : 1) + (showGuides ? 0 : 1);

  const Row = ({ on, label, hint, onClick }: { on: boolean; label: string; hint: string; onClick: () => void }) => (
    <button className={`dm-row ${on ? 'on' : ''}`} role="menuitemcheckbox" aria-checked={on} onClick={onClick}>
      <span className="dm-check">{on && <Check size={13} />}</span>
      <span className="dm-text">
        <b>{label}</b>
        <small>{hint}</small>
      </span>
    </button>
  );

  return (
    <div className="display-ctl" ref={box}>
      <button className={`toggle ${open ? 'on' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" title="Screen par kya dikhe, yahan choose karo">
        <SlidersHorizontal size={15} /> Display{hidden ? ` · ${hidden} hidden` : ''}
      </button>
      <button className="toggle clean-btn" onClick={() => { setOpen(false); toggleClean(true); }} title="Sirf 3D Workspace aur Camera View (H)">
        <EyeOff size={15} /> Clean View <kbd>H</kbd>
      </button>
      <button className={`toggle ${fs ? 'on' : ''}`} onClick={toggleFullscreen} title="Fullscreen (F)" aria-label="Fullscreen">
        {fs ? <Minimize size={15} /> : <Expand size={15} />}
      </button>
      {open && (
        <div className="display-menu" role="menu" aria-label="Display options">
          <div className="dm-head">
            <Layers size={14} /> SHOW ON SCREEN
          </div>
          {PARTS.map((p) => (
            <Row key={p.k} on={ui[p.k]} label={p.label} hint={p.hint} onClick={() => toggleUi(p.k)} />
          ))}
          <Row on={showLabels} label="3D Labels" hint="Workspace mein object ke naam" onClick={toggleLabels} />
          <Row on={showGuides} label="Frame Guides" hint="Live view ki thirds / safe lines" onClick={toggleGuides} />
          <div className="dm-foot">
            <button className="mini-btn" onClick={showAllUi}>
              <RotateCcw size={13} /> Show All
            </button>
            <button className="mini-btn on" onClick={() => { setOpen(false); toggleClean(true); }}>
              <EyeOff size={13} /> Clean View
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

/** Small floating bar shown only in Clean View. */
export function CleanBar() {
  const clean = useSim((s) => s.clean);
  const toggleClean = useSim((s) => s.toggleClean);
  const viewMode = useSim((s) => s.viewMode);
  const setViewMode = useSim((s) => s.setViewMode);
  const fs = useFullscreen();
  if (!clean) return null;
  return (
    <div className="clean-bar" role="toolbar" aria-label="Clean View">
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
