'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { ResumeVariant } from '@/lib/types';
import { Icon } from '@/components/shared/Icon';
import { RewriteResumeFlow } from '@/components/dashboard/RewriteResumeFlow';
import { saveJobSearchContext } from '@/lib/job-search';
import { track } from '@/lib/analytics';

interface Props {
  matchId: string;
  resume: ResumeVariant | null;
  resumeId: string | null;
  jobTitle: string;
}

export function MatchActions({ matchId, resume, resumeId, jobTitle }: Props) {
  const router = useRouter();

  const handleOpenJobs = () => {
    const normalizedTitle = jobTitle.trim().toLowerCase() === 'esta vaga' ? null : jobTitle;
    saveJobSearchContext({
      resumeId,
      targetTitle: normalizedTitle,
      createdAt: Date.now(),
    });
    router.push('/dashboard/vagas');
  };

  return (
    <div className="space-y-4">
      {resume && (
        <RewriteResumeFlow matchId={matchId} originalResume={resume} jobTitle={jobTitle} />
      )}
      <Link href="/dashboard/biblioteca">
        <Card hoverable={false} className="border-sky-200/60 bg-sky-50/50 cursor-pointer group hover:shadow-sm transition-all">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex-1">
              <h3 className="font-bold text-dark text-lg leading-snug" style={{ fontFamily: 'var(--font-family-display)' }}>
                Criar versão em inglês ou espanhol
              </h3>
              <p className="text-sm text-muted leading-relaxed mt-1">
                Traduza seu currículo para outra língua na Biblioteca e use em análises futuras sem refazer o processo.
              </p>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1.5 text-sm font-semibold text-sky-600 group-hover:underline">
              <Icon name="Globe" size={15} strokeWidth={2.2} />
              Ir para Biblioteca →
            </span>
          </div>
        </Card>
      </Link>
      <Link
        href={`/dashboard/historico/${matchId}/cv-builder`}
        onClick={() => track('resume_builder_opened_from_analysis', { match_id: matchId, origin: 'match_actions' })}
      >
        <Card hoverable={false} className="border-accent/20 bg-surface cursor-pointer group hover:shadow-sm transition-all">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex-1">
              <h3 className="font-bold text-dark text-lg leading-snug" style={{ fontFamily: 'var(--font-family-display)' }}>
                Editar e baixar CV em PDF
              </h3>
              <p className="text-sm text-muted leading-relaxed mt-1">
                Ajuste resumo, skills e seções, escolha o template e baixe em PDF pronto para enviar.
              </p>
            </div>
            <Button variant="primary" size="lg" className="shrink-0 w-full sm:w-48 whitespace-nowrap pointer-events-none">
              Editar e baixar
            </Button>
          </div>
        </Card>
      </Link>
      <Card hoverable={false} className="border-sky/20 bg-surface">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <h3 className="text-lg font-bold text-dark leading-snug" style={{ fontFamily: 'var(--font-family-display)' }}>
              Buscar vagas parecidas
            </h3>
            <p className="text-sm text-muted leading-relaxed mt-1">
              Levamos apenas o currículo selecionado e o cargo desta análise como sugestão inicial. Depois você pode editar o perfil inteiro antes da busca.
            </p>
          </div>
          <Button variant="secondary" size="lg" className="shrink-0 w-full sm:w-56" onClick={handleOpenJobs}>
            Buscar vagas
          </Button>
        </div>
      </Card>
    </div>
  );
}
