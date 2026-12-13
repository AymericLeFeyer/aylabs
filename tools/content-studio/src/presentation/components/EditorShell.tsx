import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Code2, Save } from 'lucide-react';
import { PageHeader } from 'vibe-design';
import { REPO } from '../../shared/config';
import { Banner, Button, Card, SectionTitle } from './ui/primitives';

export interface SaveState {
  status: 'idle' | 'saving' | 'saved' | 'error';
  message?: string;
}

interface Props {
  /** « Nouvelle vidéo », « Modifier », … */
  kicker: string;
  title: string;
  path: string;
  markdown: string;
  errors: string[];
  saveState: SaveState;
  dirty: boolean;
  onBack: () => void;
  onSave: () => void;
  children: React.ReactNode;
}

/**
 * Cadre commun aux deux éditeurs : validation, aperçu du fichier, enregistrement.
 * « Enregistrer » ne commite pas : le commit se fait depuis « En attente »,
 * pour toutes les modifications à la fois. ⌘S / Ctrl+S enregistre aussi.
 */
export const EditorShell: React.FC<Props> = ({ kicker, title, path, markdown, errors, saveState, dirty, onBack, onSave, children }) => {
  const [showSource, setShowSource] = useState(false);
  const canSave = errors.length === 0 && saveState.status !== 'saving';

  const save = useRef(onSave);
  save.current = onSave;
  const ready = useRef(canSave);
  ready.current = canSave;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (ready.current) save.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const saveButton = (
    <Button onClick={onSave} loading={saveState.status === 'saving'} disabled={errors.length > 0} title="Enregistrer (⌘S)">
      <Save size={15} />
      Enregistrer
    </Button>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        kicker={kicker}
        title={<h1 className="line-clamp-2 text-2xl font-semibold text-text md:text-3xl">{title}</h1>}
        right={
          <>
            <Button variant="ghost" onClick={onBack}>
              <ArrowLeft size={15} />
              Retour
            </Button>
            <Button variant="secondary" onClick={() => setShowSource((s) => !s)} aria-pressed={showSource}>
              <Code2 size={15} />
              {showSource ? 'Masquer le fichier' : 'Aperçu du fichier'}
            </Button>
          </>
        }
      />

      {errors.length > 0 && (
        <Banner tone="warn" icon={<AlertCircle size={16} />}>
          <p className="font-medium">À compléter avant d’enregistrer</p>
          <ul className="mt-1 list-inside list-[square] space-y-0.5 text-[13px] text-muted marker:text-warn">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </Banner>
      )}

      {saveState.status === 'error' && (
        <Banner tone="bad" icon={<AlertCircle size={16} />}>
          {saveState.message}
        </Banner>
      )}

      {saveState.status === 'saved' && (
        <Banner tone="good" icon={<CheckCircle2 size={16} />}>
          Fiche enregistrée, en attente de commit sur {REPO.branch}.
        </Banner>
      )}

      {showSource && (
        <Card className="overflow-hidden">
          <SectionTitle icon={<Code2 size={15} />} right={<span className="num text-[11px] text-muted">{markdown.length} caractères</span>}>
            {path}
          </SectionTitle>
          <pre className="scroll-thin max-h-[420px] overflow-auto p-4 font-mono text-xs leading-relaxed text-text/85">{markdown}</pre>
        </Card>
      )}

      {children}

      <div className="panel sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-20 flex items-center gap-3 !bg-overlay/95 px-4 py-2.5 md:bottom-4">
        <code className="num hidden min-w-0 truncate text-xs text-muted sm:block">{path}</code>
        <span className="label ml-auto !text-[9.5px]" style={{ color: dirty ? 'var(--c-pending)' : undefined }}>
          {dirty ? 'Modifications non enregistrées' : 'Aucune modification'}
        </span>
        {saveButton}
      </div>
    </div>
  );
};
