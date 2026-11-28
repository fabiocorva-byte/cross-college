// ===== Moteur du cross : identifiants, courses, notes, classements =====
const NOTE_ORDER = ["V+", "V", "J", "R", "NN"];
const NIVEAUX = ["6e", "5e", "4e", "3e"];
const PRIM = ["CP", "CE1", "CE2", "CM1", "CM2"];
const isPrim = n => PRIM.includes(n);

// Majuscules, sans accents, espaces normalisés (QR = ASCII pur)
function ascii(s) {
  return String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^\x20-\x7E]/g, "").trim().replace(/\s+/g, " ").toUpperCase();
}
function classKey(c) { return ascii(c).replace(/\s/g, ""); }
function niveauOf(c) {
  const k = classKey(c), d = k.charAt(0);
  const p = /^(CP|CE1|CE2|CM1|CM2)/.exec(k);
  if (p) return p[1];
  return ["6", "5", "4", "3"].includes(d) ? d + "e" : "?";
}
function sexeOf(s) { return ascii(s).charAt(0) === "F" ? "F" : "M"; }

// Contenu du QR d'un élève : "6EBLEUE DUPONT LEA F 12" (compatible avec les anciens dossards)
function qrCode(b) {
  const v = b.vma != null && b.vma !== "" ? String(b.vma).replace(".", ",") : "0";
  return [classKey(b.classe), ascii(b.nom), ascii(b.prenom), sexeOf(b.sexe), v].join(" ");
}
// Clé de rapprochement : sans la VMA (dernier mot numérique)
function keyFromCode(code) {
  const t = ascii(code).split(" ");
  if (t.length >= 5 && /^\d+([.,]\d+)?$/.test(t[t.length - 1])) t.pop();
  return t.join(" ");
}
function keyOfEleve(b) { return keyFromCode(qrCode(b)); }
// Décode un QR inconnu de la base : {classe, nom, prenom, sexe, vma}
function parseCode(code) {
  const t = ascii(code).split(" ");
  let vma = null;
  if (t.length >= 5 && /^\d+([.,]\d+)?$/.test(t[t.length - 1])) vma = +t.pop().replace(",", ".");
  if (t.length < 4 || !/^[FM]$/.test(t[t.length - 1])) return null;
  return { classe: t[0], nom: t.slice(1, -2).join(" "), prenom: t[t.length - 2], sexe: t[t.length - 1], vma };
}

// Liste des courses selon le mode de départ (collège + primaire si la base est fournie)
function racesFor(cfg, base) {
  const list = [];
  NIVEAUX.forEach(n => {
    if (cfg.departs === "separes") {
      list.push({ id: n + "-F", niveau: n, sexe: "F", label: n + " Filles" });
      list.push({ id: n + "-M", niveau: n, sexe: "M", label: n + " Garçons" });
    } else list.push({ id: n, niveau: n, sexe: null, label: "Course des " + n });
  });
  if (base) {
    const mode = cfg.primDeparts || "niveau";
    const groups = {};
    base.forEach(b => {
      const n = niveauOf(b.classe); if (!isPrim(n)) return;
      if (mode === "classe") groups[classKey(b.classe)] = groups[classKey(b.classe)] || { n, label: String(b.classe).trim() };
      else groups[n] = { n };
    });
    const ord = (a, b) => PRIM.indexOf(groups[a].n) - PRIM.indexOf(groups[b].n) || a.localeCompare(b);
    Object.keys(groups).sort(ord).forEach(g => {
      const n = groups[g].n;
      if (mode === "classe") list.push({ id: "P-" + g, niveau: n, cls: g, sexe: null, prim: true, label: groups[g].label });
      else if (mode === "niveau-sexe") {
        list.push({ id: "P-" + n + "-F", niveau: n, sexe: "F", prim: true, label: n + " Filles" });
        list.push({ id: "P-" + n + "-M", niveau: n, sexe: "M", prim: true, label: n + " Garçons" });
      } else list.push({ id: "P-" + n, niveau: n, sexe: null, prim: true, label: "Course des " + n });
    });
  }
  return list;
}
const primDist = (cfg, n) => +((cfg.primDist || {})[n]) || 1200;
function raceOfEleve(cfg, e, base) {
  return racesFor(cfg, base).find(r => r.niveau === e.niveau && (!r.sexe || r.sexe === e.sexe) && (!r.cls || r.cls === e.classeKey));
}

function fmtTime(min, dixiemes) {
  if (min == null) return "";
  if (dixiemes) {
    const t = Math.floor(min * 600);
    const m = Math.floor(t / 600), s = Math.floor((t % 600) / 10), d = t % 10;
    return m + ":" + String(s).padStart(2, "0") + "." + d;
  }
  const t = Math.round(min * 60);
  return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
}
function parseTime(raw) {
  let s = String(raw ?? "").replace(/\s/g, "").replace(",", ".");
  if (!s) return null;
  const p = s.split(":").map(Number);
  if (p.some(isNaN)) return null;
  if (p.length === 3) return p[0] * 60 + p[1] + p[2] / 60;
  if (p.length === 2) return p[0] + p[1] / 60;
  return null;
}

function compute(data) {
  const cfg = data.cfg, bareme = data.bareme, pts = data.points;
  const byVma = {};
  bareme.forEach(r => (byVma[Math.round(r[0])] = r));
  const vmaMin = Math.min(...bareme.map(r => r[0])), vmaMax = Math.max(...bareme.map(r => r[0]));

  const idx = {};
  const eleves = data.base.map((b, i) => {
    const e = {
      id: i, nom: b.nom, prenom: b.prenom, classe: b.classe, classeKey: classKey(b.classe),
      niveau: niveauOf(b.classe), sexe: sexeOf(b.sexe), vma: b.vma === "" || b.vma == null ? null : +b.vma,
      code: qrCode(b), minutes: null, statut: "absent", horsBase: false
    };
    idx[keyOfEleve(b)] = e;
    return e;
  });

  // Arrivées de toutes les courses
  const inconnus = [];
  Object.entries(data.courses || {}).forEach(([rid, c]) => {
    (c.arrivees || []).forEach(a => {
      const k = keyFromCode(a.code);
      let e = idx[k];
      if (!e) {
        const p = parseCode(a.code);
        if (!p) { inconnus.push(a.code); return; }
        e = { id: eleves.length, nom: p.nom, prenom: p.prenom, classe: p.classe, classeKey: p.classe,
          niveau: niveauOf(p.classe), sexe: p.sexe, vma: p.vma, code: a.code, minutes: null, statut: "absent", horsBase: true };
        eleves.push(e); idx[k] = e;
      }
      if (a.st) { if (e.minutes == null) { e.st = a.st; e.course = rid; } return; }   // absent / dispensé
      const m = a.ms / 60000;
      if (e.minutes == null || m < e.minutes) { e.minutes = m; e.course = rid; e.st = null; }
    });
  });

  eleves.forEach(e => {
    e.prim = isPrim(e.niveau);
    e.distance = e.prim ? primDist(cfg, e.niveau) : (cfg.distance || 2500);
    if (e.prim) {   // primaire : pas de note, seulement le temps et les classements
      e.note = null; e.points = 0;
      if (e.st && e.minutes == null) { e.statut = "nn"; e.motif = e.st === "abs" ? "Absent" : "Dispensé"; }
      else e.statut = e.minutes == null ? "absent" : "classe";
      return;
    }
    if (e.st && e.minutes == null) {
      e.note = "NN"; e.points = pts.NN || 0; e.statut = "nn";
      e.motif = e.st === "abs" ? "Absent" : "Dispensé"; return;
    }
    if (e.minutes == null) { e.note = null; e.points = 0; return; }
    const v = Math.min(vmaMax, Math.max(cfg.plancher, Math.round(e.vma || cfg.plancher)));
    e.vmaUtil = v;
    const row = byVma[v] || byVma[vmaMin];
    e.seuils = row.slice(1);
    if (e.minutes >= cfg.tempsNN) e.note = "NN";
    else if (e.minutes <= row[1]) e.note = "V+";
    else if (e.minutes <= row[2]) e.note = "V";
    else if (e.minutes <= row[3]) e.note = "J";
    else e.note = "R";
    e.points = pts[e.note] || 0;
    e.statut = e.note === "NN" ? "nn" : "classe";
  });

  const coureurs = eleves.filter(e => e.statut === "classe");
  const rankBy = (list, f) => list.slice().sort((a, b) => a.minutes - b.minutes).forEach((e, i) => (e[f] = i + 1));
  [...NIVEAUX, ...PRIM].forEach(n => {
    rankBy(coureurs.filter(e => e.niveau === n), "rangNiveau");
    ["F", "M"].forEach(s => rankBy(coureurs.filter(e => e.niveau === n && e.sexe === s), "rangNivSexe"));
  });
  ["F", "M"].forEach(s => rankBy(coureurs.filter(e => e.sexe === s && !e.prim), "rangGeneral"));
  ["F", "M"].forEach(s => rankBy(coureurs.filter(e => e.sexe === s && e.prim), "rangGeneralPrim"));

  const classes = {};
  eleves.forEach(e => {
    const c = (classes[e.classeKey] = classes[e.classeKey] || { key: e.classeKey, label: e.classe, niveau: e.niveau, eleves: [], effectif: 0 });
    c.eleves.push(e); c.effectif++;
  });
  Object.values(classes).forEach(c => {
    const s = c.eleves.filter(e => e.statut === "classe").sort((a, b) => b.points - a.points || a.minutes - b.minutes);
    s.forEach((e, i) => (e.rangClasse = i + 1));
    const pris = s.slice(0, cfg.nbPris);
    c.score = pris.reduce((t, e) => t + e.points, 0);
    c.partants = s.length;
    c.retenus = pris.map(e => e.id);
    c.repart = {};
    NOTE_ORDER.forEach(n => (c.repart[n] = c.eleves.filter(e => e.note === n).length));
  });
  const challenge = {};
  NIVEAUX.forEach(n => {
    const L = Object.values(classes).filter(c => c.niveau === n).sort((a, b) => b.score - a.score || b.partants - a.partants);
    L.forEach((c, i) => (c.rang = i > 0 && L[i - 1].score === c.score ? L[i - 1].rang : i + 1));
    challenge[n] = L;
  });
  // Challenge primaire : somme des places (classement du niveau) des N premiers de la classe, le plus petit total gagne
  const primChallenge = {};
  const N = +cfg.primNb || 6;
  PRIM.forEach(n => {
    const L = Object.values(classes).filter(c => c.niveau === n);
    if (!L.length) return;
    L.forEach(c => {
      const s = c.eleves.filter(e => e.statut === "classe").sort((a, b) => a.rangNiveau - b.rangNiveau);
      c.partants = s.length;
      c.places = s.slice(0, N).map(e => e.rangNiveau);
      c.complet = c.places.length >= N;
      c.total = c.places.reduce((t, x) => t + x, 0);
      c.moyenne = s.length ? s.slice(0, N).reduce((t, e) => t + e.minutes, 0) / Math.min(N, s.length) : null;
    });
    L.sort((a, b) => (b.complet - a.complet) || (a.complet ? a.total - b.total : b.places.length - a.places.length || a.total - b.total));
    L.forEach((c, i) => (c.rang = c.complet ? (i > 0 && L[i - 1].complet && L[i - 1].total === c.total ? L[i - 1].rang : i + 1) : null));
    primChallenge[n] = L;
  });
  return { eleves, coureurs, classes, challenge, primChallenge, inconnus, cfg, idx };
}

if (typeof module !== "undefined" && module.exports)
  module.exports = { PRIM, isPrim, niveauOf, primDist, compute, qrCode, keyFromCode, keyOfEleve, parseCode, racesFor, raceOfEleve, fmtTime, parseTime, ascii, NOTE_ORDER, NIVEAUX };
