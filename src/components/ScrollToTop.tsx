import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Remonte en haut à chaque changement de page, ou descend jusqu'à l'ancre
 * (`/support#avant-premieres`) quand l'adresse en porte une.
 */
export const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    // La page cible vient d'être montée : on attend le rendu suivant.
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, hash]);

  return null;
};
