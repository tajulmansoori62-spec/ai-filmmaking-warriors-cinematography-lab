import { Suspense, lazy } from 'react';
import { useSim } from './state/store';
import { TopNav } from './components/common/TopNav';
import { Home } from './components/common/Home';
import Presentation from './components/presentation/Presentation';
import { Lightbox } from './components/presentation/Lightbox';

const Simulation = lazy(() => import('./components/simulation/Simulation'));
const RenderStill = lazy(() => import('./components/RenderStill'));

export default function App() {
  const mode = useSim((s) => s.mode);
  const clean = useSim((s) => s.clean);
  const params = new URLSearchParams(window.location.search);
  if (params.get('render')) {
    return (
      <Suspense fallback={null}>
        <RenderStill params={params} />
      </Suspense>
    );
  }
  return (
    <div className={`app mode-${mode}${mode === 'simulation' && clean ? ' ui-clean' : ''}`}>
      <TopNav />
      <main className="app-main">
        {mode === 'home' && <Home />}
        {mode === 'presentation' && <Presentation />}
        {mode === 'simulation' && (
          <Suspense fallback={<div className="loading">Loading Cinematography Lab…</div>}>
            <Simulation />
          </Suspense>
        )}
      </main>
      <Lightbox />
    </div>
  );
}
