// Client-side "Your property details for registration" PDF, built with the vendored jsPDF (vendor/jspdf.umd.min.js).
import { certStatus, formatDate, formatShort, todayISO } from './dates.js';
import { regionById } from './regions.js';
import { CERT_LABELS, OCCUPANCY_LABELS, CERT_ORDER, currentCert } from './model.js';
import { PROPERTYMARK_SOURCE_URL } from './config.js';

export const CHECKLIST = [
  'Check every detail on this sheet against your original certificates. Correct anything that does not match.',
  'Check each certificate is still in date, and renew any that have expired or are about to.',
  'Have your certificates, or copies of them, to hand in case the official service asks for them.',
  'Read the questions on the official form carefully. It may ask for information that is not on this sheet, or ask for it in a different way.',
  'Register yourself on the official service and pay the official fee there. RegisterReady does not register for you.',
  'Keep your GOV.UK One Login details to yourself. RegisterReady will never ask for them.',
  'If you are unsure about any of your obligations, check official guidance or speak to a qualified adviser.',
];
export const DISCLAIMERS = [
  'RegisterReady is an independent organisational tool. It is not the official landlord register and is not affiliated with, endorsed by or part of GOV.UK, MHCLG or any government body.',
  'This sheet is not an official form. It lists the details you entered in RegisterReady so you have them to hand. We do not know the exact fields of the official form.',
  'It is not legal advice and does not tell you whether you are compliant.',
  'Giving false information on the register can lead to a fine of up to £40,000 (source: Propertymark). You are responsible for checking that what you submit is accurate.',
];

// Standard PDF fonts only cover Latin-1. Replace anything else so the PDF never shows garbage.
function safe(s) {
  return String(s ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '?');
}

export function buildDataSheet(properties, me) {
  const { jsPDF } = window.jspdf || {};
  if (!jsPDF) throw new Error('PDF library not loaded');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, H = 297, M = 18, CW = W - 2 * M;
  const today = todayISO();
  let y = M;
  const ACC = [67, 56, 202], INK = [27, 31, 36], MUTED = [90, 97, 107];

  const ensure = (need) => { if (y + need > H - 20) { doc.addPage(); y = M; } };
  const text = (str, { size = 10.5, bold = false, color = INK, indent = 0, gap = 1.5, width = CW - indent } = {}) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(...color);
    const lines = doc.splitTextToSize(safe(str), width);
    const lh = size * 0.42;
    for (const line of lines) { ensure(lh); doc.text(line, M + indent, y + lh * 0.8); y += lh; }
    y += gap;
  };
  const rule = () => { ensure(4); doc.setDrawColor(220, 216, 207); doc.setLineWidth(0.3); doc.line(M, y, W - M, y); y += 4; };
  const bullets = (items, numbered = false) => items.forEach((it, i) => {
    const mark = numbered ? `${i + 1}.` : '[  ]';
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(...INK);
    ensure(5); doc.text(mark, M, y + 3.6);
    text(it, { indent: 9, gap: 1.6 });
  });

  // Header
  doc.setFillColor(...ACC); doc.roundedRect(M, y, 9, 9, 1.8, 1.8, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(255, 255, 255); doc.text('R', M + 4.5, y + 6.4, { align: 'center' });
  doc.setTextColor(...INK); doc.setFontSize(11); doc.text('RegisterReady', M + 12, y + 6.2);
  y += 15;
  text('Your property details for registration', { size: 20, bold: true, gap: 2 });
  const region = regionById(me && me.region);
  text(`Prepared on ${formatDate(today)}${region ? ` · Region: ${region.name}` : ''} · ${properties.length === 1 ? '1 property' : properties.length + ' properties'}`, { size: 10, color: MUTED, gap: 3 });

  // Notice box
  const note = 'Not an official document. Independent tool, not the official register, not legal advice. Use this sheet to fill in the official registration form yourself, and check every detail against your certificates first.';
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
  const nLines = doc.splitTextToSize(safe(note), CW - 10);
  const nH = nLines.length * 4.3 + 6;
  ensure(nH); doc.setFillColor(238, 240, 255); doc.setDrawColor(...ACC); doc.rect(M, y, CW, nH, 'F'); doc.setFillColor(...ACC); doc.rect(M, y, 1.6, nH, 'F');
  doc.setTextColor(...INK); nLines.forEach((l, i) => doc.text(l, M + 5, y + 5.5 + i * 4.3));
  y += nH + 6;

  // Properties
  const cols = [{ t: 'Certificate', w: 44 }, { t: 'Issued', w: 26 }, { t: 'Expires', w: 26 }, { t: 'Reference', w: 40 }, { t: 'Status', w: CW - 136 }];
  for (const p of properties) {
    ensure(40);
    text(p.label || 'Property', { size: 14, bold: true, color: ACC, gap: 1 });
    const addr = [p.address_line1, p.address_line2, p.town, p.postcode].filter(Boolean).join(', ');
    const facts = [
      ['Address', addr || 'Not entered'],
      ['Postcode', p.postcode || 'Not entered'],
      ['Type of let', OCCUPANCY_LABELS[p.occupancy_type] || 'Not entered'],
      ['Number of households', p.households ? String(p.households) : 'Not entered'],
    ];
    for (const [k, v] of facts) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...MUTED);
      ensure(5); doc.text(safe(k), M, y + 3.4);
      text(v, { size: 10, indent: 46, gap: 0.8 });
    }
    y += 2.5;
    text(`Certificate status as at ${formatDate(today)}, worked out from the dates entered:`, { size: 9, color: MUTED, gap: 1.5 });
    // Table header
    ensure(14);
    doc.setFillColor(243, 241, 236); doc.rect(M, y, CW, 7, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...INK);
    let x = M + 1.5; cols.forEach((c) => { doc.text(safe(c.t), x, y + 4.8, { maxWidth: c.w - 2 }); x += c.w; });
    y += 7;
    for (const type of CERT_ORDER) {
      const c = currentCert(p, type);
      const na = type === 'gas' && p.gas_not_applicable && !c;
      const st = na ? 'Not applicable (no gas)' : certStatusText(c, today);
      const cells = [CERT_LABELS[type].short, c ? formatShort(c.issued_on) || '-' : '-', c ? formatShort(c.expires_on) || '-' : '-', c && c.reference ? c.reference : '-', st];
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
      const wrapped = cells.map((v, i) => doc.splitTextToSize(safe(v), cols[i].w - 3));
      const rh = Math.max(...wrapped.map((w) => w.length)) * 3.9 + 3;
      ensure(rh);
      x = M + 1.5;
      wrapped.forEach((w, i) => { doc.setTextColor(...INK); w.forEach((l, j) => doc.text(l, x, y + 4.6 + j * 3.9)); x += cols[i].w; });
      y += rh; doc.setDrawColor(230, 227, 220); doc.setLineWidth(0.2); doc.line(M, y, W - M, y);
    }
    y += 3;
    const files = CERT_ORDER.map((t) => currentCert(p, t)).filter((c) => c && c.has_file).map((c) => CERT_LABELS[c.type].short);
    text(files.length ? `Copies stored in RegisterReady: ${files.join(', ')}.` : 'No certificate copies stored in RegisterReady.', { size: 9, color: MUTED, gap: 5 });
    rule();
  }

  // Checklist
  ensure(30);
  text('Check before you submit', { size: 14, bold: true, gap: 2 });
  bullets(CHECKLIST);
  y += 3;
  ensure(30);
  text('About this sheet', { size: 14, bold: true, gap: 2 });
  bullets(DISCLAIMERS, true);
  text(`Fine source: ${PROPERTYMARK_SOURCE_URL}`, { size: 8, color: MUTED });

  // Footer on every page
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...MUTED);
    doc.text('RegisterReady by Heedifi Ltd - independent tool, not the official register, not legal advice.', M, H - 10);
    doc.text(`Page ${i} of ${pages}`, W - M, H - 10, { align: 'right' });
  }
  doc.setProperties({ title: 'Your property details for registration', subject: 'Prepared with RegisterReady (not an official document)', creator: 'RegisterReady' });
  return doc;
}

function certStatusText(c, today) {
  const s = certStatus(c, today);
  if (s.key === 'missing') return 'Missing: no details entered';
  if (s.key === 'valid') return 'In date';
  if (s.key === 'expiring') return s.days === 0 ? 'Expires today' : `Expires in ${s.days} day${s.days === 1 ? '' : 's'}`;
  return 'Expired';
}
