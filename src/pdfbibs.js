// Générateur PDF minimal (sans bibliothèque) : dossards (8/A4) ou cartes de visite 85×55 mm (10/A4)
function bibsPDF(list, qrFor, fmt, logo) {
  const W = 595.28, H = 841.89, mm = 72 / 25.4;
  const L = fmt === "carte"
    ? { cols: 2, rows: 5, cw: 85 * mm, ch: 55 * mm, qs: 37 * mm, pad: 4 * mm, nm: 15, pr: 12, sm: 9.5, border: "0.75 G 0.4 w" }
    : { cols: 2, rows: 4, cw: (W - 44) / 2, ch: (H - 44) / 4, qs: 128, pad: 14, nm: 19, pr: 15, sm: 11, border: "0.6 G 0.6 w [4 3] 0 d" };
  const mx = (W - L.cols * L.cw) / 2, my = (H - L.rows * L.ch) / 2;
  const latin = s => String(s ?? "").normalize("NFC").replace(/[‘’]/g, "'").split("").map(c =>
    c.charCodeAt(0) > 255 ? c.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\x20-\x7e]/g, "?") : c).join("");
  const str = s => "(" + latin(s).split("").map(c => {
    const n = c.charCodeAt(0);
    if (c === "(" || c === ")" || c === "\\") return "\\" + c;
    if (n < 32 || n > 126) return "\\" + n.toString(8).padStart(3, "0");
    return c;
  }).join("") + ")";
  const f = n => (Math.round(n * 100) / 100).toString();
  const fit = (txt, max, size, k) => Math.max(7, Math.min(size, max / Math.max(1, latin(txt).length * k)));
  const per = L.cols * L.rows, pages = [];
  for (let p = 0; p < list.length; p += per) {
    let c = "";
    list.slice(p, p + per).forEach((b, i) => {
      const cx = mx + (i % L.cols) * L.cw, cy = H - my - (Math.floor(i / L.cols) + 1) * L.ch;
      c += `q ${L.border} ${f(cx)} ${f(cy)} ${f(L.cw)} ${f(L.ch)} re S Q\n`;
      // QR
      const m = qrFor(b), n = m.length, u = L.qs / n;
      const qx = cx + L.pad, qy = cy + (L.ch - L.qs) / 2;
      c += "0 g\n";
      m.forEach((row, y) => {
        let x = 0;
        while (x < n) {
          if (!row[x]) { x++; continue; }
          let e = x; while (e < n && row[e]) e++;
          c += `${f(qx + x * u)} ${f(qy + L.qs - (y + 1) * u)} ${f((e - x) * u + 0.05)} ${f(u + 0.05)} re\n`;
          x = e;
        }
      });
      c += "f\n";
      // Texte
      const tx = qx + L.qs + L.pad * 0.9, tw = cx + L.cw - tx - L.pad * 0.7;
      // Logo du collège en haut de la colonne texte
      let top = cy + L.ch;
      if (logo) {
        const mh = fmt === "carte" ? 11 * mm : 52, sc = Math.min(tw / logo.w, mh / logo.h);
        const lw = logo.w * sc, lh = logo.h * sc, ly = cy + L.ch - L.pad * 0.8 - lh;
        c += `q ${f(lw)} 0 0 ${f(lh)} ${f(tx)} ${f(ly)} cm /Im1 Do Q\n`;
        top = ly - 2;
      }
      const midY = (cy + top) / 2 + (logo ? 0 : 0);
      const nom = String(b.nom).toUpperCase();
      let lines = [nom];
      if (nom.length * 0.66 * 10 > tw) {
        const cut = nom.search(/[ \-][^ \-]*$/);
        if (cut > 0) lines = [nom.slice(0, cut + 1).trim(), nom.slice(cut + 1)];
      }
      const ns = Math.min(...lines.map(l => fit(l, tw, L.nm, 0.66)));
      const ps = fit(b.prenom, tw, L.pr, 0.55);
      const info = [b.classe + " - " + b.sexeTxt];
      if (fmt === "carte" && !b.noVma) info.push("VMA : " + (b.vma != null && b.vma !== "" ? String(b.vma).replace(".", ",") + " km/h" : "?"));
      const ss = Math.min(...info.map(t => fit(t, tw, L.sm, 0.52)));
      const blockH = lines.length * ns * 1.08 + ps * 1.35 + info.length * ss * 1.45;
      let ty = (logo ? midY : cy + L.ch / 2) + blockH / 2 - ns * 0.8;
      c += "0.08 0.13 0.24 rg\n";
      lines.forEach(l => { c += `BT /F1 ${f(ns)} Tf ${f(tx)} ${f(ty)} Td ${str(l)} Tj ET\n`; ty -= ns * 1.08; });
      ty -= ps * 0.25;
      c += `BT /F2 ${f(ps)} Tf ${f(tx)} ${f(ty)} Td ${str(b.prenom)} Tj ET\n`;
      ty -= ps * 0.6 + ss * 1.2;
      info.forEach((t, k) => {
        c += `${k ? "0.11 0.25 0.56 rg BT /F1" : "0.35 0.4 0.5 rg BT /F2"} ${f(ss)} Tf ${f(tx)} ${f(ty)} Td ${str(t)} Tj ET\n`;
        ty -= ss * 1.45;
      });
    });
    pages.push(c);
  }
  const objs = [];
  const add = s => { objs.push(s); return objs.length; };
  const cat = add(""), pagesId = add("");
  const F1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const F2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const kids = [];
  const Im = logo ? add(`<< /Type /XObject /Subtype /Image /Width ${logo.w} /Height ${logo.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.bin.length} >>\nstream\n${logo.bin}\nendstream`) : 0;
  pages.forEach(c => {
    const cs = add(`<< /Length ${c.length} >>\nstream\n${c}endstream`);
    kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${F1} 0 R /F2 ${F2} 0 R >>${Im ? ` /XObject << /Im1 ${Im} 0 R >>` : ""} >> /Contents ${cs} 0 R >>`));
  });
  objs[cat - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map(k => k + " 0 R").join(" ")}] /Count ${kids.length} >>`;
  let out = "%PDF-1.4\n";
  const off = [];
  objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + off.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("");
  out += `trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return out;
}
if (typeof module !== "undefined" && module.exports) module.exports = bibsPDF;
