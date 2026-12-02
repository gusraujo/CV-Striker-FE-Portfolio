import { redirect } from 'next/navigation';
// Comparativo antes/depois está disponível no detalhe de cada análise em /dashboard/historico
export default function Page() { redirect('/dashboard/historico'); }
