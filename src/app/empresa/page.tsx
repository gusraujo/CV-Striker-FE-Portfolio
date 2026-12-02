import type { Metadata } from 'next';
import { sitePath } from '@/lib/site-url';
import { InstitutionalPage } from '@/components/shared/InstitutionalPage';

export const metadata: Metadata = {
  title: 'Empresa',
  description:
    'Conheça a empresa por trás do CV Striker: como pensamos produto, mercado de trabalho brasileiro e ferramentas de carreira com IA.',
  openGraph: {
    title: 'Empresa | CV Striker',
    description: 'Conheça a empresa por trás do CV Striker e como pensamos produto e mercado.',
    url: sitePath('/empresa'),
  },
  alternates: { canonical: sitePath('/empresa') },
};

export default function EmpresaPage() {
  return (
    <InstitutionalPage
      canonicalPath="/empresa"
      eyebrow="Empresa"
      title="Construímos um produto para quem quer gastar energia nas vagas certas"
      description="O CV Striker nasceu para resolver um problema específico do mercado: candidatos fortes continuam sendo descartados porque o currículo não conversa com o filtro automático nem com a forma como a vaga foi escrita."
      sections={[
        {
          title: 'O que fazemos',
          body: [
            'Transformamos descrições de vaga em diagnósticos acionáveis. Em vez de entregar um número isolado, queremos mostrar onde o currículo perde pontos e o que realmente muda a leitura do perfil.',
            'O foco do produto é o mercado brasileiro, com linguagem, formato e contexto de recrutamento que fazem sentido para quem está aplicando aqui.',
          ],
        },
        {
          title: 'Como pensamos produto',
          body: [
            'Não tratamos IA como enfeite. Cada análise precisa ajudar o usuário a decidir se vale adaptar, reescrever ou ignorar uma vaga.',
            'Também priorizamos clareza: scores, gaps e sugestões só têm valor quando explicam o motivo por trás da recomendação.',
          ],
        },
      ]}
      ctaTitle="Quer acompanhar a evolução do produto?"
      ctaDescription="A melhor forma de entender nosso caminho é usar o dashboard, testar análises reais e ver quais sinais ajudam mais na tomada de decisão."
    />
  );
}
