'use client';

export function Ticker() {
  const items = [
    '⚡ 75% dos currículos são eliminados por software antes de um recrutador abrir',
    '⚡ Keywords faltando reduzem seu score mesmo que você tenha a experiência certa',
    '⚡ Um requisito obrigatório não atendido pode desclassificar automaticamente',
    '⚡ Score calculado por 4 dimensões: skills, experiência, must-haves e idiomas',
    '⚡ Funciona com vagas do LinkedIn, Gupy, Indeed, Catho e qualquer outra fonte',
  ];

  return (
    <section className="bg-white py-4 my-8 border-y border-border overflow-hidden group">
      <div className="animate-ticker whitespace-nowrap flex gap-12 group-hover:[animation-play-state:paused]">
        {[...items, ...items].map((item, idx) => (
          <span key={idx} className="text-base font-medium text-dark/70">
            {item}
          </span>
        ))}
      </div>
    </section>
  );
}
