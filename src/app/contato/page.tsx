import type { Metadata } from 'next';
import { sitePath } from '@/lib/site-url';
import { ContactPageContent } from './ContactPageContent';

export const metadata: Metadata = {
  title: 'Contato',
  description:
    'Fale com o CV Striker. Atendemos suporte, comercial, parcerias e imprensa em um único canal: contato@example.com.',
  openGraph: {
    title: 'Contato | CV Striker',
    description:
      'Canal único de contato do CV Striker para suporte, comercial, parcerias e imprensa.',
    url: sitePath('/contato'),
  },
  alternates: { canonical: sitePath('/contato') },
};

export default function ContatoPage() {
  return <ContactPageContent />;
}
