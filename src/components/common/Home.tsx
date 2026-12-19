import { ArrowRight, BookOpen, Box, Presentation as PresIcon, ScrollText } from 'lucide-react';
import { asset } from '../../assetUrl';
import { useSim, SUMMARY_SLIDE, TOTAL_SLIDES } from '../../state/store';
import { FilmStrip } from '../presentation/Visuals';

export function Home() {
  const setMode = useSim((s) => s.setMode);
  const setSlide = useSim((s) => s.setSlide);
  const slide = useSim((s) => s.slide);
  const openSimulation = useSim((s) => s.openSimulation);
  const presetId = useSim((s) => s.presetId);
  const go = (i: number) => {
    setSlide(i);
    setMode('presentation');
  };
  return (
    <div className="home">
      <div className="home-bg" style={{ backgroundImage: `url(${asset('renders/hero-studio.jpg')})` }} />
      <div className="home-shade" />
      <div className="home-content">
        <div className="eyebrow">DAY 02 — CINEMATOGRAPHY LAB</div>
        <h1 className="mega">
          AI FILMMAKING
          <br />
          <em>WARRIORS</em>
        </h1>
        <p className="tagline">Lights. Camera. Action.</p>
        <p className="lead">Camera Angles &amp; Shot Sizes: ek premium presentation aur ek real-time 3D film studio, jahan har concept ko live camera se dekha ja sakta hai.</p>
        <div className="home-cards">
          <button className="home-card primary" onClick={() => setMode('presentation')}>
            <PresIcon />
            <div>
              <h3>Presentation</h3>
              <p>{slide > 0 ? `Slide ${slide + 1} se continue karo` : `${TOTAL_SLIDES} cinematic slides`}</p>
            </div>
            <ArrowRight />
          </button>
          <button className="home-card" onClick={() => openSimulation(presetId, slide)}>
            <Box />
            <div>
              <h3>3D Simulation</h3>
              <p>Virtual cinema camera + live view</p>
            </div>
            <ArrowRight />
          </button>
          <button className="home-card" onClick={() => go(1)}>
            <BookOpen />
            <div>
              <h3>Learning Objectives</h3>
              <p>Aaj ke session ke goals</p>
            </div>
            <ArrowRight />
          </button>
          <button className="home-card" onClick={() => go(SUMMARY_SLIDE)}>
            <ScrollText />
            <div>
              <h3>Final Summary</h3>
              <p>Five fundamentals</p>
            </div>
            <ArrowRight />
          </button>
        </div>
      </div>
      <FilmStrip className="bottom-strip" />
    </div>
  );
}
