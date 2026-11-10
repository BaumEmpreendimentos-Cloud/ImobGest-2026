const LOGO_URL = 'https://media.base44.com/images/public/6a52b53ec06fd769adf1edab/9f741fa4a_logo.jpg';

function sanitizeFileName(name) {
  return String(name || 'relatorio')
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildPrintFileName(base) {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const data = `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
  return sanitizeFileName(`${base} - ${data}`);
}

const REPORT_STYLES = `
    * { box-sizing: border-box; }
    body { font-family: -apple-system, system-ui, sans-serif; padding: 28px; color: #1e293b; margin: 0; background: #fff; }
    .report-header { border-bottom: 2px solid #1B3A5C; padding-bottom: 10px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: flex-end; }
    .report-header h1 { font-size: 18px; color: #1B3A5C; margin: 0; }
    .report-header .subtitle { font-size: 11px; color: #64748b; margin: 2px 0 0 0; }
    .report-header .date { font-size: 10px; color: #94a3b8; white-space: nowrap; }
    .report-footer { margin-top: 20px; font-size: 9px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 8px; display: flex; align-items: center; justify-content: flex-end; gap: 6px; }
    .report-footer img { height: 16px; width: auto; }
    .report-footer .brand { font-size: 10px; font-weight: 700; color: #1B3A5C; letter-spacing: 0.2px; }
    .report-footer a { color: inherit; text-decoration: none; }
    table { width: 100%; border-collapse: collapse; font-size: 10px; margin-bottom: 12px; }
    th { background: #1B3A5C; color: #fff; padding: 5px 8px; text-align: left; font-weight: 600; font-size: 9px; text-transform: uppercase; }
    td { border-bottom: 1px solid #e2e8f0; padding: 4px 8px; vertical-align: top; }
    tr:nth-child(even) td { background: #f8fafc; }
    .rounded-xl, .rounded-lg, .rounded-md { border-radius: 0; }
    .border { border: 1px solid #e2e8f0; }
    .border-slate-200 { border-color: #e2e8f0; }
    .bg-white { background: #fff; }
    .grid { display: grid; gap: 8px; }
    .grid-cols-1 { grid-template-columns: 1fr; }
    .grid-cols-2 { grid-template-columns: 1fr 1fr; }
    .grid-cols-3 { grid-template-columns: 1fr 1fr 1fr; }
    .grid-cols-4 { grid-template-columns: repeat(4, 1fr); }
    .gap-4, .gap-3 { gap: 8px; }
    h2, h3 { font-size: 13px; color: #1B3A5C; margin: 12px 0 6px 0; }
    p { margin: 2px 0; font-size: 11px; }
    .font-bold, .font-semibold, strong, b { font-weight: 700; }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .text-left { text-align: left; }
    .tabular-nums { font-variant-numeric: tabular-nums; }
    .text-slate-400, .text-slate-500 { color: #64748b; }
    .text-slate-700, .text-slate-800 { color: #1e293b; }
    .text-white { color: #1e293b; }
    .text-xs { font-size: 10px; }
    .text-sm { font-size: 11px; }
    .text-lg { font-size: 14px; }
    .text-2xl { font-size: 18px; }
    .text-3xl { font-size: 22px; }
    .p-4, .p-5 { padding: 8px; }
    .mb-3, .mb-4 { margin-bottom: 8px; }
    .mt-1 { margin-top: 4px; }
    .mt-2 { margin-top: 8px; }
    .flex { display: flex; }
    .inline-flex { display: inline-flex; }
    .items-center { align-items: center; }
    .justify-between { justify-content: space-between; }
    .gap-2 { gap: 8px; }
    .overflow-x-auto { overflow: visible; }
    .overflow-hidden { overflow: visible; }
    .max-h-96, .max-h-80 { max-height: none; }
    .whitespace-nowrap { white-space: nowrap; }
    .truncate { overflow: visible; text-overflow: clip; white-space: normal; }
    .sticky { position: static; }
    img, svg { max-width: 100%; }
    button, .no-print, [role="button"] { display: none !important; }
    .bg-gradient-to-br, .bg-gradient-to-r { background: #1B3A5C !important; }
    .from-\\[\\#1B3A5C\\] { background: #1B3A5C !important; }
    .from-\\[\\#E07B39\\] { background: #E07B39 !important; }
    .text-white\/70, .text-white\/80, .text-white\/60 { color: #475569; }
    .w-full { width: 100%; }
    .divide-y > * + * { border-top: 1px solid #e2e8f0; }
    .hidden { display: none !important; }
    .sm\\:hidden, .md\\:hidden, .lg\\:hidden, .xl\\:hidden { display: none !important; }
    .sm\\:block, .md\\:block, .lg\\:block, .xl\\:block { display: block !important; }
    .sm\\:flex, .md\\:flex, .lg\\:flex, .xl\\:flex { display: flex !important; }
    .sm\\:inline-flex, .md\\:inline-flex, .lg\\:inline-flex { display: inline-flex !important; }
    .sm\\:grid, .md\\:grid, .lg\\:grid, .xl\\:grid { display: grid !important; }
    .sm\\:table, .md\\:table, .lg\\:table { display: table !important; }
    .sm\\:table-cell, .md\\:table-cell, .lg\\:table-cell { display: table-cell !important; }
    .sm\\:table-row, .md\\:table-row, .lg\\:table-row { display: table-row !important; }
    .sm\\:contents, .md\\:contents, .lg\\:contents { display: contents !important; }
    .md\\:grid-cols-2, .lg\\:grid-cols-2 { grid-template-columns: 1fr 1fr !important; }
    .md\\:grid-cols-3, .lg\\:grid-cols-3 { grid-template-columns: 1fr 1fr 1fr !important; }
    .md\\:grid-cols-4, .lg\\:grid-cols-4 { grid-template-columns: repeat(4, 1fr) !important; }
    .lg\\:grid-cols-5 { grid-template-columns: repeat(5, 1fr) !important; }
    .lg\\:grid-cols-6 { grid-template-columns: repeat(6, 1fr) !important; }
    @page { margin: 12mm; }
`;

function buildReportHtml({ title, subtitle, element, docTitle }) {
  const now = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const body = `
    <div class="report-header">
      <div><h1>${title}</h1>${subtitle ? `<p class="subtitle">${subtitle}</p>` : ''}</div>
      <div class="date">Gerado em ${now}</div>
    </div>
    ${element.innerHTML}
    <div class="report-footer">
      <img src="${LOGO_URL}" alt="Prumo Web" />
      <span class="brand">Prumo Web</span>
    </div>`;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${docTitle}</title><style>${REPORT_STYLES}</style></head><body>${body}</body></html>`;
}

export function printReport({ title, subtitle, contentRef, fileName }) {
  const element = contentRef?.current;
  if (!element) return;

  const docTitle = sanitizeFileName(fileName || buildPrintFileName(title));

  const win = window.open('', '_blank', 'width=1100,height=750');
  if (!win) {
    alert('Por favor, permita popups para imprimir o relatório.');
    return;
  }

  win.document.write(buildReportHtml({ title, subtitle, element, docTitle }));
  win.document.close();
  win.document.title = docTitle;
  win.focus();
  setTimeout(() => {
    try { win.document.title = docTitle; } catch (e) { /* ignore */ }
    win.print();
  }, 900);
}

export async function exportReportPdf({ title, subtitle, contentRef, fileName }) {
  const element = contentRef?.current;
  if (!element) return;

  const name = sanitizeFileName(fileName || buildPrintFileName(title));
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;background:#fff;';
  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument;
    doc.open();
    doc.write(buildReportHtml({ title, subtitle, element, docTitle: name }));
    doc.close();

    await new Promise((resolve) => setTimeout(resolve, 600));

    const target = doc.body;
    const canvas = await html2canvas(target, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
      windowWidth: 794,
      width: target.scrollWidth,
      height: target.scrollHeight,
    });

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 8;
    const imgW = pageW - margin * 2;
    const imgH = (canvas.height * imgW) / canvas.width;
    const usableH = pageH - margin * 2;
    const imgData = canvas.toDataURL('image/jpeg', 0.92);

    let offset = 0;
    let first = true;
    while (offset < imgH || first) {
      if (!first) pdf.addPage();
      pdf.addImage(imgData, 'JPEG', margin, margin - offset, imgW, imgH, undefined, 'FAST');
      offset += usableH;
      first = false;
    }

    pdf.save(`${name}.pdf`);
  } finally {
    iframe.remove();
  }
}