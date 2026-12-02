// The slides lab (slides-lab.html, docs/slides.md): drop the agent's
// slides and play them. A page of its own, outside the app (no sign-in).
import '../coreSetup';
import React from 'react';
import ReactDOM from 'react-dom/client';
import '../styles.css';
import { initAppTheme } from '../lib/appTheme';
import SlidesLab from './SlidesLab';

initAppTheme();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SlidesLab />
  </React.StrictMode>,
);
