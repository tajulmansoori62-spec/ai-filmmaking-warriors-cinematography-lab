// MODE 01 — 15-slide cinematic presentation on a fixed 1920x1080 stage, scaled to fit.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSim, TOTAL_SLIDES } from '../../state/store';
import { SlideRenderer } from './SlideRenderer';
import { SlideNavigation } from './SlideNavigation';

export default function Presentation() {
  const slide = useSim((s) => s.slide);
  const setSlide = useSim((s) => s.setSlide);
  const host = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const fit = () => {
      const r = el.getBoundingClientRect();
      setScale(Math.min(r.width / 1920, r.height / 1080));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      const s = useSim.getState().slide;
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) {
        e.preventDefault();
        setSlide(s + 1);
      } else if (['ArrowLeft', 'PageUp'].includes(e.key)) {
        e.preventDefault();
        setSlide(s - 1);
      } else if (e.key === 'Home') setSlide(0);
      else if (e.key === 'End') setSlide(TOTAL_SLIDES - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setSlide]);

  return (
    <div className="presentation">
      <div className="stage-host" ref={host}>
        <div className="stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
          <div className="slide-wrap" key={slide}>
            <SlideRenderer index={slide} />
          </div>
          <div className="grain" aria-hidden />
          <div className="slide-num" aria-hidden>
            {String(slide + 1).padStart(2, '0')}
          </div>
        </div>
      </div>
      <SlideNavigation />
    </div>
  );
}
