import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/space-grotesk/latin-400.css';
import '@fontsource/space-grotesk/latin-600.css';
import '@fontsource/space-grotesk/latin-700.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import './styles/tokens.css';
import './styles/global.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { OpeningSequence } from './components/OpeningSequence/OpeningSequence';
import { lazy, Suspense } from 'react';
const App = lazy(() => import('./App'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <OpeningSequence>
      <Suspense
        fallback={
          <div id="boot" role="status">
            Preparing the planner…
          </div>
        }
      >
        <App />
      </Suspense>
    </OpeningSequence>
  </StrictMode>,
);
