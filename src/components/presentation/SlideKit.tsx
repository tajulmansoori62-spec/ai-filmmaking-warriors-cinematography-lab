// Small building blocks shared by all slide files.
import type { ReactNode } from 'react';
import { MoveRight, Video } from 'lucide-react';
import { useSim } from '../../state/store';

export function SimButton({ preset, label, onOpen }: { preset: string; label: string; onOpen?: () => void }) {
  const openSimulation = useSim((s) => s.openSimulation);
  const slide = useSim((s) => s.slide);
  return (
    <button
      className="sim-btn"
      onClick={() => {
        openSimulation(preset, slide);
        onOpen?.();
      }}
    >
      <Video size={18} />
      <span>
        GO TO 3D SIMULATION
        <small>{label}</small>
      </span>
      <MoveRight size={18} />
    </button>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="eyebrow r1">{children}</div>;
}
