import { ResumeVariant } from './types';
import { groupSkillsForDisplay } from './skill-grouping';

function esc(str: string | undefined | null): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeUrl(url: string | undefined | null): string {
  const trimmed = url?.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[\w.-]+\.[a-z]{2,}(?:[/?#].*)?$/i.test(trimmed)) return `https://${trimmed}`;
  return '';
}

function contactLink(label: string, url: string | undefined | null): string {
  const normalized = safeUrl(url);
  if (normalized) {
    return `<a href="${esc(normalized)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(label)}">${esc(normalized)}</a>`;
  }

  return url?.trim() ? esc(url.trim()) : '';
}

function displaySkillGroupName(name: string, totalGroups: number): string {
  return totalGroups === 1 && name === 'Outras' ? 'Tecnicas' : name;
}

function skillGroupsHtml(skills: string[]): string {
  const groups = groupSkillsForDisplay(skills);
  return groups.map((group) => {
    const label = displaySkillGroupName(group.name, groups.length);
    return `
      <div class="skill-group skill-group--inline">
        <div class="skill-list"><span class="skill-inline-label">${esc(label)} (${group.skills.length}):</span> ${group.skills.map(esc).join(', ')}</div>
      </div>
    `;
  }).join('');
}

function formatPeriod(startMonth: string, startYear: string, endMonth: string, endYear: string): string {
  const start = [startMonth, startYear].filter(Boolean).join('/');
  const end = endYear === 'current' || endYear === 'atual' || (!endMonth && !endYear)
    ? 'Atual'
    : [endMonth, endYear].filter(Boolean).join('/');
  return [start, end].filter(Boolean).join(' – ');
}

export function generateCvPdf(resume: ResumeVariant): void {
  const p = resume.personalInfo;

  const contactParts = [
    p.email && `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`,
    p.phone && esc(p.phone),
    p.location && esc(p.location),
    p.linkedin && contactLink('LinkedIn', p.linkedin),
    p.github && contactLink('GitHub', p.github),
  ].filter(Boolean);

  const technicalSkills = resume.skills.technical.filter(Boolean);
  const softSkills = resume.skills.soft.filter(Boolean);

  const experiencesHtml = resume.experiences.map((exp) => `
    <div class="entry">
      <div class="entry-header">
        <strong>${esc(exp.role)}</strong>
        <span class="period">${formatPeriod(exp.startMonth, exp.startYear, exp.endMonth, exp.endYear)}</span>
      </div>
      <div class="entry-sub">${esc(exp.company)}</div>
      ${exp.technologies.length > 0 ? `<div class="chips">${exp.technologies.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>` : ''}
      ${exp.description.length > 0 ? `<ul>${exp.description.filter(Boolean).map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
    </div>
  `).join('');

  const educationHtml = resume.education.map((edu) => `
    <div class="entry">
      <div class="entry-header">
        <strong>${esc(edu.degree)}${edu.fieldOfStudy ? ` em ${esc(edu.fieldOfStudy)}` : ''}</strong>
        <span class="period">${formatPeriod(edu.startMonth, edu.startYear, edu.endMonth, edu.endYear)}</span>
      </div>
      <div class="entry-sub">${esc(edu.institution)}</div>
    </div>
  `).join('');

  const projectsHtml = resume.projects.filter((p) => p.name).map((proj) => `
    <div class="entry">
      <div class="entry-header"><strong>${esc(proj.name)}</strong></div>
      ${proj.technologies && proj.technologies.length > 0 ? `<div class="chips">${proj.technologies.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>` : ''}
      ${proj.description ? `<p class="entry-desc">${esc(proj.description)}</p>` : ''}
    </div>
  `).join('');

  const levelLabel: Record<string, string> = {
    BASICO: 'Básico', INTERMEDIARIO: 'Intermediário', AVANCADO: 'Avançado',
    FLUENTE: 'Fluente', NATIVO: 'Nativo',
  };
  const formatLang = (l: { name?: string; level?: string | null } | string) => {
    if (typeof l === 'string') return esc(l);
    const rawLevel = l.level && l.level !== 'null' ? l.level : null;
    const lvl = rawLevel ? levelLabel[rawLevel] || rawLevel : null;
    return esc(lvl ? `${l.name} (${lvl})` : l.name ?? '');
  };

  const certLine = resume.certifications.filter(Boolean).join(' • ');
  const langLine = resume.languages.filter(Boolean).map(formatLang).join(' • ');

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(p.name) || 'Curriculo'}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&family=Lora:ital,wght@0,600;1,600&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: 'Nunito', sans-serif;
      font-size: 10.5pt;
      color: #2d2a26;
      background: #fff;
      line-height: 1.5;
    }

    a { color: inherit; text-decoration: none; }

    .page {
      max-width: 210mm;
      margin: 0 auto;
      padding: 14mm 18mm;
    }

    /* ── Header ── */
    .cv-header {
      border-bottom: 2.5px solid #ff6b47;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }

    .cv-name {
      font-family: 'Lora', serif;
      font-size: 24pt;
      font-weight: 600;
      color: #2d2a26;
      letter-spacing: -0.5px;
    }

    .cv-contact {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 14px;
      margin-top: 5px;
      font-size: 9pt;
      color: #555;
    }

    .cv-contact a { color: #ff6b47; }

    .target-line {
      margin-top: 6px;
      font-size: 8.5pt;
      color: #888;
    }

    /* ── Sections ── */
    .section {
      margin-bottom: 16px;
    }

    .section-title {
      font-family: 'Lora', serif;
      font-size: 11.5pt;
      font-weight: 600;
      color: #ff6b47;
      border-bottom: 1px solid #fde8e3;
      padding-bottom: 3px;
      margin-bottom: 9px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    /* ── Entries ── */
    .entry {
      margin-bottom: 10px;
    }

    .entry:last-child { margin-bottom: 0; }

    .entry-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
    }

    .entry-header strong {
      font-size: 10.5pt;
      font-weight: 700;
      color: #2d2a26;
    }

    .period {
      font-size: 8.5pt;
      color: #888;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .entry-sub {
      font-size: 9.5pt;
      color: #666;
      margin-top: 1px;
    }

    .entry-desc {
      font-size: 9.5pt;
      color: #555;
      margin-top: 4px;
    }

    ul {
      margin-top: 4px;
      padding-left: 16px;
    }

    ul li {
      font-size: 9.5pt;
      color: #444;
      margin-bottom: 2px;
    }

    /* ── Skills chips ── */
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-top: 5px;
    }

    .chip {
      background: #fff3ef;
      color: #c85000;
      border: 1px solid #ffd0be;
      border-radius: 20px;
      padding: 1px 7px;
      font-size: 8pt;
      font-weight: 700;
    }

    /* ── Skills list ── */
    .skill-group {
      margin-bottom: 2px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .skill-group-label {
      display: inline-block;
      font-size: 8.5pt;
      font-weight: 700;
      color: #4b5563;
      background: #f6f3ff;
      border: 1px solid #ded7ff;
      border-radius: 999px;
      padding: 1px 7px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      margin-bottom: 3px;
    }

    .skill-group-label span {
      opacity: 0.62;
      font-weight: 700;
    }

    .skill-list {
      font-size: 9.3pt;
      color: #333;
      line-height: 1.42;
    }

    .skill-inline-label {
      font-weight: 800;
      color: #111827;
    }

    /* ── Summary ── */
    .summary-text {
      font-size: 10pt;
      color: #444;
      line-height: 1.6;
    }

    /* ── Two columns for last section ── */
    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0 24px;
    }

    /* ── Print notice (only on screen) ── */
    .print-notice {
      background: #fff8f5;
      border: 1px solid #ffd0be;
      border-radius: 10px;
      padding: 12px 18px;
      margin-bottom: 20px;
      font-size: 9.5pt;
      color: #666;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .print-notice strong { color: #ff6b47; }

    .print-btn {
      background: #ff6b47;
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 8px 18px;
      font-size: 10pt;
      font-weight: 700;
      font-family: 'Nunito', sans-serif;
      cursor: pointer;
      white-space: nowrap;
    }

    .print-btn:hover { background: #e05a38; }

    @page { size: A4; margin: 0; }
    @media print {
      .print-notice { display: none !important; }
      .page { padding: 10mm 14mm; max-width: 100%; }
      body { font-size: 10pt; }
      .skill-list { line-height: 1.34; }
      .skill-inline-label { color: #000; }
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="print-notice">
      <span>📄</span>
      <span>Para salvar como PDF: clique em <strong>Imprimir</strong> e escolha <strong>"Salvar como PDF"</strong> como destino.</span>
      <button class="print-btn" onclick="window.print()">🖨️ Imprimir / Salvar PDF</button>
    </div>

    <div class="cv-header">
      <div class="cv-name">${esc(p.name) || 'Nome Completo'}</div>
      <div class="cv-contact">
        ${contactParts.join('<span style="color:#ddd">|</span>')}
      </div>
    </div>

    ${resume.summary ? `
    <div class="section">
      <div class="section-title">Resumo Profissional</div>
      <p class="summary-text">${esc(resume.summary)}</p>
    </div>
    ` : ''}

    ${(technicalSkills.length > 0 || softSkills.length > 0) ? `
    <div class="section">
      <div class="section-title">Competencias</div>
      ${technicalSkills.length > 0 ? `
        ${skillGroupsHtml(technicalSkills)}
      ` : ''}
      ${softSkills.length > 0 ? `
        <div class="skill-group skill-group--inline">
          <div class="skill-list"><span class="skill-inline-label">Comportamentais (${softSkills.length}):</span> ${softSkills.map(esc).join(', ')}</div>
        </div>
      ` : ''}
    </div>
    ` : ''}

    ${resume.experiences.length > 0 ? `
    <div class="section">
      <div class="section-title">Experiencia Profissional</div>
      ${experiencesHtml}
    </div>
    ` : ''}

    ${resume.education.length > 0 ? `
    <div class="section">
      <div class="section-title">Formacao Academica</div>
      ${educationHtml}
    </div>
    ` : ''}

    ${resume.projects.length > 0 ? `
    <div class="section">
      <div class="section-title">Projetos</div>
      ${projectsHtml}
    </div>
    ` : ''}

    ${(certLine || langLine) ? `
    <div class="section">
      <div class="two-col">
        ${certLine ? `
          <div>
            <div class="section-title">Certificacoes</div>
            <div class="skill-list">${certLine}</div>
          </div>
        ` : ''}
        ${langLine ? `
          <div>
            <div class="section-title">Idiomas</div>
            <div class="skill-list">${langLine}</div>
          </div>
        ` : ''}
      </div>
    </div>
    ` : ''}
  </div>
<script>
(function(){
  var A4_H_MM=297;
  function fit(){
    var pg=document.querySelector('.page');
    if(!pg)return;
    document.body.style.zoom='';
    var probe=document.createElement('div');
    probe.style.cssText='position:absolute;visibility:hidden;height:'+A4_H_MM+'mm';
    document.body.appendChild(probe);
    var a4px=probe.offsetHeight||1122;
    document.body.removeChild(probe);
    var h=pg.offsetHeight;
    if(h>a4px){document.body.style.zoom=a4px/h;}
  }
  window.addEventListener('load',fit);
  window.addEventListener('beforeprint',fit);
  window.addEventListener('afterprint',function(){document.body.style.zoom='';});
})();
</script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const blobUrl = URL.createObjectURL(blob);
  const win = window.open(blobUrl, '_blank');
  if (!win) {
    URL.revokeObjectURL(blobUrl);
    alert('Popup bloqueado. Permita popups para este site e tente novamente.');
    return;
  }
  // Marca etapa "Currículo baixado" na ProfileCompletionCard
  try { localStorage.setItem('cvstriker:milestone:cv_downloaded', 'true'); } catch {}
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}
