import { NextResponse } from 'next/server';

export function POST() {
  return NextResponse.json(
    { error: 'O envio de mensagens não está disponível nesta demonstração.' },
    { status: 503 },
  );
}
