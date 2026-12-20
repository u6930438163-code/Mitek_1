import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import StudioApp from './App';
import WorkerWorkspace from './WorkerWorkspace';
const App = import.meta.env.MODE === 'mitek' ? WorkerWorkspace : StudioApp;
import { AppErrorBoundary } from './components/AppErrorBoundary';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
