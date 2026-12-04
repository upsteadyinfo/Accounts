/* Tiny PDF writer for bills and statements: text, lines, filled boxes and QR codes
   on A4 pages, using the PDF's built-in Helvetica fonts. No outside library, works offline.
   Coordinates are in points (1/72 inch) measured from the TOP-left corner of the page. */
(function () {
  // Helvetica character widths (per 1000 units) for characters 32..126
  const W = {R:[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584],B:[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584]};
  const PW = 595.28, PH = 841.89;
  // The built-in fonts only have basic Latin letters, so other symbols are swapped for plain ones.
  const clean = s => String(s == null ? '' : s)
    .replace(/₹/g, 'Rs.').replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/[–—−]/g, '-').replace(/×/g, 'x').replace(/…/g, '...').replace(/·/g, '-')
    .replace(/\s+/g, ' ').replace(/[^\x20-\x7E]/g, '?');
  const esc = s => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const width = (s, size, bold) => { const t = W[bold ? 'B' : 'R']; let w = 0; for (const ch of s) w += t[ch.charCodeAt(0) - 32] || 556; return w * size / 1000; };
  const f = n => (Math.round(n * 100) / 100).toString();
  const rgb = c => c.map(v => f(v / 255)).join(' ');

  class Doc {
    constructor() { this.pages = []; this.addPage(); this.W = PW; this.H = PH; }
    addPage() { this.ops = []; this.pages.push(this.ops); }
    measure(s, size = 10, bold = false) { return width(clean(s), size, bold); }
    text(x, y, s, o = {}) {
      const size = o.size || 10, bold = !!o.bold; s = clean(s);
      let w = width(s, size, bold);
      if (o.max && w > o.max) { while (s.length > 1 && width(s + '...', size, bold) > o.max) s = s.slice(0, -1); s += '...'; w = width(s, size, bold); }
      const xx = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
      this.ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(o.color || [17, 17, 17])} rg ${f(xx)} ${f(PH - y)} Td (${esc(s)}) Tj ET`);
      return w;
    }
    wrap(s, max, size = 10, bold = false) {
      const out = [];
      for (const para of String(s == null ? '' : s).split('\n')) {
        let line = '';
        for (const word of clean(para).split(' ')) {
          const t = line ? line + ' ' + word : word;
          if (width(t, size, bold) <= max || !line) line = t; else { out.push(line); line = word; }
        }
        out.push(line);
      }
      return out.filter((l, i, a) => l || i < a.length - 1);
    }
    rect(x, y, w, h, fill) { this.ops.push(`${rgb(fill)} rg ${f(x)} ${f(PH - y - h)} ${f(w)} ${f(h)} re f`); }
    line(x1, y1, x2, y2, color = [205, 209, 219], lw = 0.6) { this.ops.push(`${lw} w ${rgb(color)} RG ${f(x1)} ${f(PH - y1)} m ${f(x2)} ${f(PH - y2)} l S`); }
    qr(m, x, y, size) {
      const n = m.length, s = size / n;
      this.rect(x - 4, y - 4, size + 8, size + 8, [255, 255, 255]);
      for (let r = 0; r < n; r++) for (let c = 0; c < n;) {
        if (!m[r][c]) { c++; continue; }
        let e = c; while (e < n && m[r][e]) e++;
        this.ops.push(`0 0 0 rg ${f(x + c * s)} ${f(PH - y - (r + 1) * s)} ${f((e - c) * s + 0.05)} ${f(s + 0.05)} re f`);
        c = e;
      }
    }
    blob(footer) {
      const n = this.pages.length;
      if (footer) this.pages.forEach((ops, i) => { this.ops = ops; this.text(PW / 2, PH - 22, footer + (n > 1 ? `   -   Page ${i + 1} of ${n}` : ''), { size: 8, align: 'center', color: [130, 130, 130] }); });
      const objs = [], kids = [];
      objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
      objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
      objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
      this.pages.forEach((ops, i) => {
        const p = 5 + i * 2, c = p + 1, body = ops.join('\n');
        kids.push(p + ' 0 R');
        objs[p] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${c} 0 R >>`;
        objs[c] = `<< /Length ${body.length} >>\nstream\n${body}\nendstream`;
      });
      objs[2] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${n} >>`;
      let out = '%PDF-1.4\n'; const offs = [];
      for (let i = 1; i < objs.length; i++) { offs[i] = out.length; out += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
      const x = out.length;
      out += `xref\n0 ${objs.length}\n0000000000 65535 f \n` + offs.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
      out += `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
      return new Blob([out], { type: 'application/pdf' });
    }
  }
  window.PDFDoc = Doc;
})();
