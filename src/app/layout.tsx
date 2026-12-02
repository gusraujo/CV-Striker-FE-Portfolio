import type { Metadata } from 'next';
import { DM_Sans, Space_Grotesk } from 'next/font/google';
import { AuthProvider } from '@/context/auth';
import { CookieConsent } from '@/components/shared/CookieConsent';
import { PostHogProvider } from '@/components/shared/PostHogProvider';
import { PostHogIdentifier } from '@/components/shared/PostHogIdentifier';
import { FeedbackPulseHost } from '@/components/feedback/FeedbackPulseHost';
import { GoogleAdSenseScript } from '@/components/shared/GoogleAdSenseScript';
import { SITE_URL, sitePath } from '@/lib/site-url';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'CV Striker | Análise ATS de Currículo com IA',
    template: '%s | CV Striker',
  },
  description:
    'Analise seu currículo contra qualquer vaga em segundos: score ATS, keywords faltando e versão reescrita pela IA. Encontre vagas compatíveis com o seu perfil e candidate-se com mais chances. 3 análises grátis.',
  keywords:
    'análise ATS currículo, currículo ATS, otimizar currículo para vaga, palavras-chave currículo, compatibilidade currículo vaga, como passar no ATS, busca de vagas emprego, vagas compatíveis perfil, reescrita currículo IA, adaptar currículo por vaga, LinkedIn otimização recrutadores, score currículo',
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'CV Striker | Análise ATS de Currículo com IA',
    description:
      'Score ATS, keywords faltando e CV reescrito pela IA — por vaga. Encontre vagas compatíveis com o seu perfil. 3 análises grátis.',
    url: SITE_URL,
    siteName: 'CV Striker',
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CV Striker | Análise ATS de Currículo com IA',
    description:
      'Score ATS, keywords faltando e CV reescrito por vaga — em segundos. Busca de vagas compatíveis inclusa. 3 análises grátis.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-snippet': -1 },
  },
};

const softwareAppLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'CV Striker',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  url: SITE_URL,
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'BRL',
    description: 'Análises de vaga ilimitadas e grátis. Plano Pro por R$19,90/mês com melhorias de currículo com IA, traduções e Biblioteca de CVs.',
  },
  description:
    'Plataforma de análise ATS de currículo com IA para o mercado brasileiro. Compara currículo com qualquer vaga, identifica keywords faltando e deal breakers, reescreve trechos com IA e inclui busca de vagas compatíveis com o perfil do candidato.',
  featureList: 'Análise ATS por vaga, Score de compatibilidade, Gap de keywords, Reescrita com IA, CV Builder, Histórico de análises, Antes e Depois, Busca de vagas, Otimização de LinkedIn',
};

const organizationLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'CV Striker',
  url: SITE_URL,
  logo: sitePath('/Logo.png'),
  description:
    'Plataforma de análise ATS de currículo com IA para o mercado brasileiro. Compara currículo com vaga, identifica keywords faltando e deal breakers.',
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer support',
    email: 'contato@example.com',
    availableLanguage: 'Portuguese',
  },
};

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${dmSans.variable} ${spaceGrotesk.variable}`}>
      <body className="font-sans bg-bg overflow-x-hidden">
        <GoogleAdSenseScript />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareAppLd) }}
        />
        <PostHogProvider>
          <AuthProvider>
            <PostHogIdentifier />
            {children}
            <FeedbackPulseHost />
          </AuthProvider>
          <CookieConsent />
        </PostHogProvider>
      </body>
    </html>
  );
}
