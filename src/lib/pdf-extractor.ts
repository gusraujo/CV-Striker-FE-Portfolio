// pdfjs usa DOMMatrix e outras APIs de browser — nunca importar no topo
// para evitar falha durante SSR/prerender do Next.js.
// O import dinâmico garante que o módulo só é avaliado no browser.

export async function extractTextFromPDF(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  }
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buffer }).promise;

  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();

    // Agrupa por Y com tolerância de 3px e ordena por X dentro de cada linha
    const lineMap = new Map<number, Array<{ text: string; x: number }>>();

    for (const item of content.items as Array<{ str: string; transform: number[] }>) {
      if (!item.str.trim()) continue;
      // transform[4] = X, transform[5] = Y
      const y = Math.round(item.transform[5] / 3) * 3; // tolerância de 3px
      const x = item.transform[4];
      if (!lineMap.has(y)) lineMap.set(y, []);
      lineMap.get(y)!.push({ text: item.str, x });
    }

    const sortedLines = [...lineMap.entries()]
      .sort((a, b) => b[0] - a[0]) // de cima para baixo (Y maior = topo)
      .map(([, items]) =>
        items
          .sort((a, b) => a.x - b.x) // da esquerda para direita
          .map(i => i.text)
          .join(' ')
          .trim(),
      )
      .filter(Boolean);

    pages.push(sortedLines.join('\n'));
  }

  return pages.join('\n');
}
