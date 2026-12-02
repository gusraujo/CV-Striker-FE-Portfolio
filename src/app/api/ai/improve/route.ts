import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 60;

const MAX_CONTENT_LENGTH = 8_000;

export async function POST(req: NextRequest) {
  const authToken = req.cookies.get('auth_token')?.value;
  if (!authToken) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }

  let body: { type: string; content: string; context?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
  }

  const { type, content, context } = body;

  if (!content?.trim()) {
    return NextResponse.json({ error: 'Conteúdo vazio.' }, { status: 400 });
  }

  if (content.length > MAX_CONTENT_LENGTH) {
    return NextResponse.json({ error: 'Conteúdo excede o limite permitido.' }, { status: 400 });
  }

  if (!['headline', 'about', 'experience'].includes(type)) {
    return NextResponse.json({ error: 'Tipo de seção inválido.' }, { status: 400 });
  }

  const backendBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55_000);

  try {
    const backendRes = await fetch(`${backendBase}/linkedin/me/improve-section`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ type, content, context }),
      signal: controller.signal,
    });

    if (!backendRes.ok) {
      const errText = await backendRes.text().catch(() => '');
      console.error('[ai/improve] Backend error:', backendRes.status, errText);
      return NextResponse.json({ error: 'Falha ao melhorar texto.' }, { status: 502 });
    }

    const data = await backendRes.json();
    if (!data?.result) {
      return NextResponse.json({ error: 'Resposta inválida do serviço.' }, { status: 502 });
    }
    return NextResponse.json({ result: data.result });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return NextResponse.json({ error: 'A IA demorou demais para responder. Tente novamente.' }, { status: 504 });
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
