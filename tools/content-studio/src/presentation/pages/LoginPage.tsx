import { AlertCircle, LogOut, ShieldCheck, ShieldX } from 'lucide-react';
import { ScanBackdrop, ThemeToggle } from 'vibe-design';
import type { Session } from '../../domain/auth/entities/GitHubUser';
import { REPO } from '../../shared/config';
import { Banner, Button, Spinner } from '../components/ui/primitives';

interface Props {
  phase: string;
  session: Session | null;
  error: string | null;
  onLogin: () => void;
  onLogout: () => void;
}

/** Écran de connexion : OAuth GitHub, refus explicite pour un compte sans droit d'écriture. */
export const LoginPage = ({ phase, session, error, onLogin, onLogout }: Props) => {
  const denied = phase === 'denied';

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-4">
      <ScanBackdrop />
      <ThemeToggle className="absolute right-4 top-4 z-10" />
      <div className="panel relative grid w-full max-w-sm gap-5 p-7">
        <div className="flex items-center gap-3">
          <img src="/logo.svg?v=2" alt="" className="size-10" />
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold uppercase leading-none tracking-tight glow">Content Studio</h1>
            <p className="label mt-1.5 truncate !text-[9.5px]">
              {REPO.owner}/{REPO.name}
            </p>
          </div>
        </div>

        {denied ? (
          <div className="grid gap-4">
            <div className="flex items-start gap-3 rounded-lg border border-bad/40 bg-bad/10 p-3.5">
              <ShieldX size={20} className="mt-0.5 shrink-0 text-bad" />
              <div className="text-sm">
                <p className="font-semibold text-text">Accès refusé</p>
                <p className="mt-1 text-muted">
                  Le compte <span className="font-medium text-text">{session?.user.login}</span> n’a pas le droit d’écriture sur{' '}
                  {REPO.owner}/{REPO.name}.
                </p>
              </div>
            </div>
            <Button variant="secondary" onClick={onLogout} className="w-full">
              <LogOut size={15} />
              Changer de compte
            </Button>
          </div>
        ) : (
          <div className="grid gap-4">
            <div className="flex items-start gap-3 rounded-lg border border-hud/30 bg-hud/5 p-3 text-[13px] text-text/85">
              <ShieldCheck size={18} className="mt-0.5 shrink-0 text-hud" />
              <p>
                L’accès est réservé aux comptes qui ont le droit d’écriture sur le dépôt. Chaque commit est fait au nom de ton compte GitHub.
              </p>
            </div>

            {error && (
              <Banner tone="bad" icon={<AlertCircle size={16} />}>
                {error}
              </Banner>
            )}

            {phase === 'restoring' ? (
              <div className="flex justify-center py-2">
                <Spinner label="Vérification de la session" />
              </div>
            ) : (
              <Button onClick={onLogin} className="w-full py-2">
                <GitHubMark />
                Se connecter avec GitHub
              </Button>
            )}
          </div>
        )}

        <p className="text-center text-[11px] text-faint">Le jeton GitHub reste côté serveur, dans un cookie chiffré.</p>
      </div>
    </main>
  );
};

/** Logo GitHub (lucide n'a plus les logos de marque). */
const GitHubMark = () => (
  <svg viewBox="0 0 16 16" width={16} height={16} fill="currentColor" aria-hidden>
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
  </svg>
);
