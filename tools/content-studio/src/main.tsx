import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { VibeToaster } from 'vibe-design';
import { App } from './App';
import './index.css';
import { capturePrefill } from './shared/prefill';

// Avant tout rendu : la connexion GitHub renvoie à la racine et perdrait les paramètres.
capturePrefill();

const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false } } });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
      <VibeToaster />
    </QueryClientProvider>
  </StrictMode>
);
