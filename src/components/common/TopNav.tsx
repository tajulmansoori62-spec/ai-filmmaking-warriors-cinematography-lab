import { Aperture, BookOpen, Box, Home, Presentation as PresIcon, ScrollText } from 'lucide-react';
import { useSim, SUMMARY_SLIDE } from '../../state/store';

export function TopNav() {
  const mode = useSim((s) => s.mode);
  const slide = useSim((s) => s.slide);
  const setMode = useSim((s) => s.setMode);
  const setSlide = useSim((s) => s.setSlide);
  const openSimulation = useSim((s) => s.openSimulation);
  const presetId = useSim((s) => s.presetId);

  const goSlide = (i: number) => {
    setSlide(i);
    setMode('presentation');
  };

  return (
    <header className="topnav">
      <button className="brand" onClick={() => setMode('home')}>
        <Aperture size={22} />
        <span>
          AI FILMMAKING WARRIORS <em>Day 02 · Cinematography Lab</em>
        </span>
      </button>
      <nav>
        <button className={mode === 'home' ? 'on' : ''} onClick={() => setMode('home')}>
          <Home size={15} /> Home
        </button>
        <button className={mode === 'presentation' && slide !== 1 && slide !== 21 ? 'on' : ''} onClick={() => setMode('presentation')}>
          <PresIcon size={15} /> Presentation
        </button>
        <button className={mode === 'simulation' ? 'on' : ''} onClick={() => mode !== 'simulation' && openSimulation(presetId, slide)}>
          <Box size={15} /> 3D Simulation
        </button>
        <button className={mode === 'presentation' && slide === 1 ? 'on' : ''} onClick={() => goSlide(1)}>
          <BookOpen size={15} /> Learning Objectives
        </button>
        <button className={mode === 'presentation' && slide === SUMMARY_SLIDE ? 'on' : ''} onClick={() => goSlide(SUMMARY_SLIDE)}>
          <ScrollText size={15} /> Final Summary
        </button>
      </nav>
    </header>
  );
}
