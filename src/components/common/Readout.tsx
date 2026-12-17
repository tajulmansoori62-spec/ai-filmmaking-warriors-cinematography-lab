// Live-updating text without React re-renders (one shared rAF ticker).
import { useEffect, useRef } from 'react';

const subs = new Set<() => void>();
let raf = 0;
function loop() {
  subs.forEach((f) => f());
  raf = subs.size ? requestAnimationFrame(loop) : 0;
}
export function subscribeTick(f: () => void) {
  subs.add(f);
  if (!raf) raf = requestAnimationFrame(loop);
  return () => {
    subs.delete(f);
  };
}

export function Readout({ get, className }: { get: () => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const getter = useRef(get);
  getter.current = get;
  useEffect(() => {
    let last = '';
    return subscribeTick(() => {
      const v = getter.current();
      if (v !== last && ref.current) {
        ref.current.textContent = v;
        last = v;
      }
    });
  }, []);
  return <span ref={ref} className={className} />;
}
