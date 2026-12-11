import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import './index.css';
import { MonogramLoader } from '@/components/Logo';
import { applyTheme, escutarPainel } from '@/lib/theme';
import Entrada from '@/pages/Entrada';

// Só a entrada vai no primeiro download: é a que abre no 4G da festa.
const Telao = lazy(() => import('@/pages/Telao'));
const Cartaz = lazy(() => import('@/pages/Cartaz'));
const Painel = lazy(() => import('@/pages/Painel'));

applyTheme();
escutarPainel();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Suspense fallback={<MonogramLoader className="min-h-dvh" />}>
        <Routes>
          <Route path="/" element={<Entrada />} />
          <Route path="/telao" element={<Telao />} />
          <Route path="/cartaz" element={<Cartaz />} />
          <Route path="/painel" element={<Painel />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </StrictMode>,
);
