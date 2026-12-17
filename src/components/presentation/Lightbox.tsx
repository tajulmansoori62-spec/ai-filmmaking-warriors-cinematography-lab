// Full-screen image viewer for slide photos. Opened from any Still; arrows/Esc are captured here
// so they don't change the slide underneath.
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { create } from 'zustand';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export type StillInfo = { kicker?: string; title: string; rows: [string, string][] };
type LB = { srcs: string[]; idx: number; title: string; info?: StillInfo } | null;
export const useLightbox = create<{ lb: LB; open: (lb: NonNullable<LB>) => void; close: () => void; go: (d: number) => void }>((set, get) => ({
  lb: null,
  open: (lb) => set({ lb }),
  close: () => set({ lb: null }),
  go: (d) => {
    const lb = get().lb;
    if (!lb) return;
    set({ lb: { ...lb, idx: (lb.idx + d + lb.srcs.length) % lb.srcs.length } });
  },
}));

export function Lightbox() {
  const lb = useLightbox((s) => s.lb);
  const close = useLightbox((s) => s.close);
  const go = useLightbox((s) => s.go);

  useEffect(() => {
    if (!lb) return;
    const onKey = (e: KeyboardEvent) => {
      if (['Escape', 'ArrowLeft', 'ArrowRight', ' ', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [lb, close, go]);

  if (!lb) return null;
  const multi = lb.srcs.length > 1;
  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={lb.title}>
      <div className="lb-media">
        <img src={lb.srcs[lb.idx]} alt={lb.title} />
      </div>
      <aside className="lb-side">
        <button className="lb-btn lb-close" onClick={close} aria-label="Close">
          <X size={22} /> Close
        </button>
        {lb.info?.kicker && <div className="lb-kicker">{lb.info.kicker}</div>}
        <h2 className="lb-title">{lb.info?.title ?? lb.title}</h2>
        {lb.info && (
          <dl className="lb-defs">
            {lb.info.rows.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {multi && (
          <div className="lb-pager">
            <button className="lb-nav" aria-label="Previous image" onClick={() => go(-1)}>
              <ChevronLeft size={30} />
            </button>
            <b>
              Example {lb.idx + 1} / {lb.srcs.length}
            </b>
            <button className="lb-nav" aria-label="Next image" onClick={() => go(1)}>
              <ChevronRight size={30} />
            </button>
          </div>
        )}
        <p className="lb-hint">Esc ya Close se wapas slide par.</p>
      </aside>
    </div>,
    document.body,
  );
}
