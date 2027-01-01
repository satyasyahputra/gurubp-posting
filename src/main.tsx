import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { TournamentReport } from './components/TournamentReport';
import './standalone.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TournamentReport />
  </StrictMode>,
);
