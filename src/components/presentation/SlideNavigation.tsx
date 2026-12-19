import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize, Minimize, LogOut } from 'lucide-react';
import { useSim, TOTAL_SLIDES } from '../../state/store';
import { SLIDES } from './SlideRenderer';

export function useFullscreen() {
  const [fs, setFs] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const toggle = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      /* fullscreen not allowed (e.g. inside an iframe) */
    }
  };
  return { fs, toggle };
}

/** Section of the deck a slide belongs to (shown beside the slide title). */
const SECTIONS: { from: number; name: string }[] = [
  { from: 0, name: 'Introduction' },
  { from: 3, name: 'Camera Angles' },
  { from: 8, name: 'Shot Sizes' },
  { from: 12, name: 'Camera Framing' },
  { from: 20, name: 'Composition' },
  { from: 37, name: 'Camera Movement' },
  { from: 71, name: 'Wrap-Up' },
];
export const sectionOf = (i: number) => [...SECTIONS].reverse().find((x) => i >= x.from)!.name;

export function SlideNavigation() {
  const slide = useSim((s) => s.slide);
  const setSlide = useSim((s) => s.setSlide);
  const setMode = useSim((s) => s.setMode);
  const { fs, toggle } = useFullscreen();

  return (
    <nav className="slide-nav" aria-label="Slide navigation">
      <button className="icon-btn lg" onClick={() => setSlide(slide - 1)} disabled={slide === 0} aria-label="Previous slide" title="Previous Slide (←)">
        <ChevronLeft size={20} />
      </button>
      <div className="counter">
        <strong>{String(slide + 1).padStart(2, '0')}</strong>
        <span>/ {TOTAL_SLIDES}</span>
      </div>
      <button className="icon-btn lg" onClick={() => setSlide(slide + 1)} disabled={slide === TOTAL_SLIDES - 1} aria-label="Next slide" title="Next Slide (→)">
        <ChevronRight size={20} />
      </button>
      <div className="progress" role="progressbar" aria-valuemin={1} aria-valuemax={TOTAL_SLIDES} aria-valuenow={slide + 1}>
        {SLIDES.map((s, i) => (
          <button key={i} className={`seg-dot ${i <= slide ? 'done' : ''} ${i === slide ? 'cur' : ''}`} onClick={() => setSlide(i)} title={`${i + 1}. ${sectionOf(i)} · ${s.title}`} aria-label={`Go to slide ${i + 1}: ${s.title}`} />
        ))}
      </div>
      <span className="nav-section">{sectionOf(slide)}</span>
      <span className="nav-title">{SLIDES[slide].title}</span>
      <button className="btn btn-ghost" onClick={toggle} title="Fullscreen">
        {fs ? <Minimize size={16} /> : <Maximize size={16} />} {fs ? 'Exit Fullscreen' : 'Fullscreen'}
      </button>
      <button
        className="btn btn-ghost"
        onClick={() => {
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          setMode('home');
        }}
        title="Exit Presentation"
      >
        <LogOut size={16} /> Exit Presentation
      </button>
    </nav>
  );
}
