import type { Metadata } from 'next';
import Link from 'next/link';
import { sitePath } from '@/lib/site-url';

export const metadata: Metadata = {
  title: 'Política de Privacidade',
  description: 'Como o CV Striker coleta, usa e protege seus dados pessoais conforme a LGPD.',
  alternates: { canonical: sitePath('/privacidade') },
  robots: { index: true, follow: true },
  openGraph: {
    title: 'Política de Privacidade | CV Striker',
    description: 'Como o CV Striker coleta, usa e protege seus dados pessoais conforme a LGPD.',
    url: sitePath('/privacidade'),
  },
};

export default function PrivacidadePage() {
  return (
    <div className="min-h-screen bg-white py-16 px-4">
      <div className="max-w-3xl mx-auto">
        <Link href="/" className="text-sm text-gray-500 hover:text-gray-700 mb-8 inline-block">
          ← Voltar ao início
        </Link>

        <h1 className="text-3xl font-bold text-gray-900 mb-2">Política de Privacidade</h1>
        <p className="text-sm text-gray-400 mb-10">Última atualização: abril de 2026</p>

        <div className="prose prose-gray max-w-none space-y-8 text-gray-700 text-sm leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-3">1. Quem somos</h2>
            <p>
              O <strong>CV Striker</strong> é uma plataforma de análise de currículos com inteligência artificial.
              Somos responsáveis pelo tratamento dos dados pessoais coletados neste site, nos termos da
              Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018).
            </p>
            <p className="mt-2">
              Contato:{' '}
              <a href="mailto:contato@example.com" className="underline">
                contato@example.com
              </a>
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-3">2. Dados que coletamos</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Cadastro:</strong> nome, e-mail e senha.
              </li>
              <li>
                <strong>Currículo:</strong> dados profissionais que você insere, como experiência, formação, habilidades,
                projetos e contatos.
              </li>
              <li>
                <strong>Análises:</strong> descrições de vagas que você submete para análise.
              </li>
              <li>
                <strong>Pagamento:</strong> transações de assinatura processadas pelo Stripe. Não armazenamos dados de
                cartão de crédito.
              </li>
              <li>
                <strong>Uso:</strong> logs de acesso, IPs e eventos de uso para fins de segurança e melhoria do serviço.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-3">3. Como usamos seus dados</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Fornecer e operar o serviço de análise de currículo.</li>
              <li>Autenticar sua conta e manter sua sessão segura.</li>
              <li>Processar pagamentos e gerenciar sua assinatura.</li>
              <li>Enviar comunicações transacionais, como confirmações de compra e alertas de conta.</li>
              <li>Melhorar os modelos de IA e a qualidade das análises de forma agregada e anonimizada.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-3">4. Compartilhamento de dados</h2>
            <p>Seus dados são compartilhados apenas com:</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li>
                <strong>Stripe</strong> — processamento de pagamentos.
              </li>
              <li>
                <strong>Google Firebase</strong> — autenticação via Google.
              </li>
              <li>
                <strong>Provedores de IA</strong> — processamento do conteúdo do currículo e da vaga para
                gerar a análise. Esses dados são enviados somente no momento da análise e não são usados para treinar
                modelos de terceiros.
              </li>
              <li>
                <strong>Supabase</strong> — armazenamento dos dados no banco de dados.
              </li>
            </ul>
            <p className="mt-2">Não vendemos nem compartilhamos seus dados com terceiros para fins de marketing.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-3">5. Seus direitos (LGPD)</h2>
            <p>Você tem direito a:</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li>Confirmar a existência de tratamento dos seus dados.</li>
              <li>Acessar os dados que temos sobre você.</li>
              <li>Corrigir dados incompletos, inexatos ou desatualizados.</li>
              <li>Solicitar a anonimização, bloqueio ou eliminação de dados desnecessários.</li>
              <li>Solicitar a exclusão total da sua conta e dos seus dados.</li>
              <li>Revogar o consentimento a qualquer momento.</li>
            </ul>
            <p className="mt-2">
              Para exercer esses direitos, entre em contato:{' '}
              <a href="mailto:contato@example.com" className="underline">
                contato@example.com
              </a>
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-3">6. Cookies</h2>
            <p>
              Usamos cookies estritamente necessários para manter sua sessão autenticada. Não utilizamos cookies
              de rastreamento ou publicidade. Ferramentas de analytics podem ser usadas para análise agregada de uso,
              sem identificação individual.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-3">7. Segurança</h2>
            <p>
              Aplicamos medidas técnicas de segurança, como HTTPS em todas as comunicações, autenticação segura
              e controles de acesso compatíveis com o tipo de dado tratado.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-3">8. Retenção de dados</h2>
            <p>
              Seus dados são mantidos enquanto sua conta estiver ativa. Ao solicitar a exclusão da conta, os dados
              pessoais serão removidos em até 30 dias, exceto quando houver obrigação legal de retenção.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-3">9. Alterações nesta política</h2>
            <p>
              Podemos atualizar esta política periodicamente. Quando isso acontecer, a data no topo desta página
              será revisada. Mudanças relevantes poderão ser comunicadas por e-mail.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
