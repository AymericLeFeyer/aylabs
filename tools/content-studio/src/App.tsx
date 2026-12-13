import { useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import { takePrefill } from './shared/prefill';
import { Layout } from './presentation/components/Layout';
import { StudioProvider } from './presentation/context/StudioContext';
import { useSession } from './presentation/hooks/useSession';
import { ContentListPage } from './presentation/pages/ContentListPage';
import { ControlPage } from './presentation/pages/ControlPage';
import { EditorRoute } from './presentation/pages/EditorRoute';
import { HiddenVideosPage } from './presentation/pages/HiddenVideosPage';
import { LoginPage } from './presentation/pages/LoginPage';
import { PendingPage } from './presentation/pages/PendingPage';

export const App = () => {
  const { phase, session, error, login, logout } = useSession();

  if (phase !== 'authenticated' || !session) {
    return <LoginPage phase={phase} session={session} error={error} onLogin={login} onLogout={logout} />;
  }

  return (
    <StudioProvider user={session.user} onLogout={logout}>
      <Studio />
    </StudioProvider>
  );
};

/** Une fiche demandée par l'URL (depuis le Creator Studio) ouvre directement l'éditeur, une seule fois. */
function usePrefillRedirect() {
  const navigate = useNavigate();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const prefill = takePrefill();
    if (prefill) {
      navigate(prefill.kind === 'video' ? '/videos/nouvelle' : '/produits/nouveau', { state: { prefill }, replace: true });
    }
  }, [navigate]);
}

function Studio() {
  usePrefillRedirect();
  const { pathname } = useLocation();
  // Chaque changement d'écran repart en haut de page.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<ControlPage />} />
        <Route path="videos" element={<ContentListPage kind="video" />} />
        <Route path="videos/nouvelle" element={<EditorRoute kind="video" mode="create" />} />
        <Route path="videos/:slug" element={<EditorRoute kind="video" mode="edit" />} />
        <Route path="videos/:slug/copie" element={<EditorRoute kind="video" mode="duplicate" />} />
        <Route path="produits" element={<ContentListPage kind="product" />} />
        <Route path="produits/nouveau" element={<EditorRoute kind="product" mode="create" />} />
        <Route path="produits/:slug" element={<EditorRoute kind="product" mode="edit" />} />
        <Route path="produits/:slug/copie" element={<EditorRoute kind="product" mode="duplicate" />} />
        <Route path="masquees" element={<HiddenVideosPage />} />
        <Route path="en-attente" element={<PendingPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
