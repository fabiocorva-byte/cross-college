const QRGen = require('../src/qrgen.js');
const m = QRGen('CROSS', 'L'), n = m.length;
const S = 104, x0 = 388, y0 = 22, cell = (S - 16) / n;
let qr = '';
m.forEach((row, y) => row.forEach((v, x) => { if (v) qr += `M${(x0 + 8 + x * cell).toFixed(2)} ${(y0 + 8 + y * cell).toFixed(2)}h${cell.toFixed(2)}v${cell.toFixed(2)}h-${cell.toFixed(2)}z`; }));

const P = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
function runner(o) {
  const { x, y, s, skin, skin2, hair, hairCol, shirt, shirt2, shorts, shoe, num } = o;
  const Sx = 10, Sy = -128, Hx = -6, Hy = -40, head = [24, -166];
  const ph = o.phase || 0; // 0 = pose A, 1 = pose miroir (jambes inversées)
  const armF = ph ? [[Sx, Sy], [-22, -100], [-42, -74]] : [[Sx, Sy], [40, -98], [62, -126]];
  const armB = ph ? [[Sx, Sy], [40, -98], [62, -126]] : [[Sx, Sy], [-22, -100], [-42, -74]];
  const legF = ph ? [[Hx, Hy], [-30, 6], [-72, 14]] : [[Hx, Hy], [34, 0], [22, 62]];
  const legB = ph ? [[Hx, Hy], [34, 0], [22, 62]] : [[Hx, Hy], [-30, 6], [-72, 14]];
  const foot = (leg, c) => {
    const a = leg[2], k = leg[1];
    const fwd = a[1] > 40; // pied au sol vers l'avant
    const d = fwd ? `M${a[0] - 4} ${a[1] + 2} L${a[0] + 22} ${a[1] + 6}` : `M${a[0] + 2} ${a[1] - 4} L${a[0] - 14} ${a[1] + 14}`;
    return `<path d="${d}" stroke="${c}" stroke-width="15" stroke-linecap="round"/>`;
  };
  const limb = (pts, c, w) => `<path d="${P(pts)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  const sleeve = (arm, c) => `<path d="M${arm[0][0]} ${arm[0][1]} L${(arm[0][0] * .45 + arm[1][0] * .55).toFixed(1)} ${(arm[0][1] * .45 + arm[1][1] * .55).toFixed(1)}" stroke="${c}" stroke-width="22" stroke-linecap="round"/>`;
  const shortLeg = (leg, c) => `<path d="M${leg[0][0]} ${leg[0][1]} L${(leg[0][0] * .5 + leg[1][0] * .5).toFixed(1)} ${(leg[0][1] * .5 + leg[1][1] * .5).toFixed(1)}" stroke="${c}" stroke-width="28" stroke-linecap="round"/>`;
  const [hx, hy] = head;
  let hairBack = '', hairFront = '';
  if (hair === 'curly') {
    hairFront = [[-14, -16], [-4, -22], [8, -22], [18, -16], [-20, -4], [22, -6], [-18, 8]].map(([a, b]) => `<circle cx="${hx + a}" cy="${hy + b}" r="11" fill="${hairCol}"/>`).join('');
  } else if (hair === 'ponytail') {
    hairBack = `<path d="M${hx - 16} ${hy - 12} C ${hx - 44} ${hy - 14} ${hx - 52} ${hy + 10} ${hx - 60} ${hy + 30} C ${hx - 44} ${hy + 18} ${hx - 34} ${hy + 4} ${hx - 14} ${hy + 2}Z" fill="${hairCol}"/>`;
    hairFront = `<path d="M${hx - 23} ${hy + 6} C ${hx - 26} ${hy - 22} ${hx - 2} ${hy - 32} ${hx + 18} ${hy - 20} C ${hx + 24} ${hy - 16} ${hx + 25} ${hy - 10} ${hx + 24} ${hy - 6} C ${hx + 8} ${hy - 12} ${hx - 6} ${hy - 6} ${hx - 10} ${hy + 8}Z" fill="${hairCol}"/>`;
  } else if (hair === 'bun') {
    hairBack = `<circle cx="${hx - 16}" cy="${hy - 22}" r="13" fill="${hairCol}"/>`;
    hairFront = `<path d="M${hx - 23} ${hy + 8} C ${hx - 28} ${hy - 22} ${hx} ${hy - 32} ${hx + 20} ${hy - 18} C ${hx + 25} ${hy - 13} ${hx + 25} ${hy - 9} ${hx + 24} ${hy - 6} C ${hx + 6} ${hy - 12} ${hx - 6} ${hy - 4} ${hx - 10} ${hy + 10}Z" fill="${hairCol}"/>`;
  } else { // court
    hairFront = `<path d="M${hx - 23} ${hy + 4} C ${hx - 26} ${hy - 24} ${hx + 2} ${hy - 32} ${hx + 20} ${hy - 20} C ${hx + 25} ${hy - 15} ${hx + 25} ${hy - 11} ${hx + 23} ${hy - 9} C ${hx + 6} ${hy - 16} ${hx - 8} ${hy - 12} ${hx - 12} ${hy + 4}Z" fill="${hairCol}"/>`;
  }
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="-10" cy="74" rx="62" ry="7" fill="#000" opacity=".18"/>
    ${hairBack}
    ${limb(armB, skin2, 15)}${sleeve(armB, shirt2)}
    ${limb(legB, skin2, 18)}${foot(legB, shoe)}${shortLeg(legB, shorts)}
    ${limb(legF, skin, 18)}${foot(legF, shoe)}${shortLeg(legF, shorts)}
    <path d="M${Hx - 20} ${Hy - 2} L${Hx + 20} ${Hy + 2} L${Hx + 16} ${Hy - 10}Z" fill="${shorts}"/>
    <path d="M${Sx - 22} ${Sy - 4} Q ${Sx} ${Sy - 12} ${Sx + 22} ${Sy + 4} L${Hx + 21} ${Hy - 4} Q ${Hx} ${Hy + 2} ${Hx - 23} ${Hy - 8}Z" fill="${shirt}" stroke="${shirt}" stroke-width="6" stroke-linejoin="round"/>
    ${num ? `<rect x="${Hx - 6}" y="${Hy - 58}" width="26" height="22" rx="3" fill="#fff" transform="rotate(10 ${Hx + 7} ${Hy - 47})"/><text x="${Hx + 7}" y="${Hy - 42}" font-family="Arial" font-weight="700" font-size="13" text-anchor="middle" fill="#14213d" transform="rotate(10 ${Hx + 7} ${Hy - 47})">${num}</text>` : ''}
    <path d="M${Sx + 6} ${Sy - 18} L${Sx + 10} ${Sy - 2}" stroke="${skin}" stroke-width="14" stroke-linecap="round"/>
    ${limb(armF, skin, 15)}${sleeve(armF, shirt)}
    <circle cx="${hx}" cy="${hy}" r="23" fill="${skin}"/>
    <circle cx="${hx + 15}" cy="${hy - 3}" r="2.6" fill="#1b1b1b"/>
    <path d="M${hx + 10} ${hy + 10} q6 3 11 -1" stroke="#5a2a1a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    ${hairFront}
  </g>`;
}

// Pin colonnaire (Araucaria columnaris)
function pin(x, base, h, w, c) {
  let d = `<path d="M${x} ${base} L${x} ${base - h}" stroke="${c}" stroke-width="${w * .18}"/>`;
  for (let i = 0; i < h / (w * .55); i++) {
    const yy = base - h * .08 - i * w * .55, L = w * (0.9 - 0.55 * i * w * .55 / h) * (i % 2 ? 1 : .8);
    d += `<path d="M${x - L} ${yy + 3} Q ${x} ${yy - 4} ${x + L} ${yy + 2}" stroke="${c}" stroke-width="${w * .32}" stroke-linecap="round" fill="none"/>`;
  }
  return d;
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
 <defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f7fe0"/><stop offset=".55" stop-color="#7cc4f2"/><stop offset="1" stop-color="#ffe2b0"/></linearGradient>
  <linearGradient id="lag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#18a9c6"/><stop offset="1" stop-color="#5fe0d0"/></linearGradient>
  <linearGradient id="earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8582e"/><stop offset="1" stop-color="#8f3418"/></linearGradient>
  <clipPath id="c"><rect width="512" height="512" rx="112"/></clipPath>
 </defs>
 <g clip-path="url(#c)">
  <rect width="512" height="512" fill="url(#sky)"/>
  <circle cx="300" cy="96" r="30" fill="#fff8dc" opacity=".95"/><circle cx="300" cy="96" r="46" fill="#fff8dc" opacity=".25"/>
  <path d="M-10 262 L60 214 L110 236 L170 190 L240 230 L300 206 L360 236 L430 198 L522 244 L522 290 L-10 290Z" fill="#3f6f78" opacity=".55"/>
  <rect y="262" width="512" height="70" fill="url(#lag)"/>
  <path d="M-10 286 C 80 280 160 292 250 284 S 420 280 522 288" stroke="#e8fffb" stroke-width="4" fill="none" opacity=".8"/>
  <path d="M-10 270 C 120 266 260 272 522 266" stroke="#0d7f9c" stroke-width="2" fill="none" opacity=".5"/>
  <!-- grande case kanak avec flèche faîtière -->
  <g transform="translate(58 300)">
   <path d="M0 -92 L0 -64" stroke="#3b2414" stroke-width="5" stroke-linecap="round"/>
   <path d="M-6 -86 L6 -86 M-4 -78 L4 -78" stroke="#3b2414" stroke-width="3"/>
   <path d="M-34 -10 Q -30 -48 0 -66 Q 30 -48 34 -10Z" fill="#8a5a2b"/>
   <path d="M-34 -10 Q -30 -48 0 -66" stroke="#5c3a1a" stroke-width="3" fill="none"/>
   <rect x="-28" y="-12" width="56" height="16" fill="#6e4521"/>
   <rect x="-7" y="-10" width="14" height="14" fill="#2a1a0c"/>
  </g>
  <g>${pin(478, 330, 230, 19, '#1f5a3a')}${pin(440, 326, 150, 14, '#2b6b46')}${pin(18, 328, 200, 17, '#1f5a3a')}</g>
  <path d="M-10 322 C 140 306 360 306 522 318 L522 522 L-10 522Z" fill="url(#earth)"/>
  <path d="M-10 404 C 150 384 360 384 522 400" stroke="#fff" stroke-width="5" fill="none" opacity=".7" stroke-dasharray="26 16"/>
  ${runner({ x: 150, y: 380, s: .78, skin: '#e9b98f', skin2: '#d39f75', hair: 'bun', hairCol: '#e2b55a', shirt: '#ffcf3a', shirt2: '#e0b020', shorts: '#2a3a7a', shoe: '#ffffff', phase: 1 })}
  ${runner({ x: 372, y: 386, s: .82, skin: '#b9774c', skin2: '#9c6039', hair: 'short', hairCol: '#1d1410', shirt: '#2fbf71', shirt2: '#24985a', shorts: '#1c1c2e', shoe: '#f28c28', phase: 1 })}
  ${runner({ x: 262, y: 420, s: 1.02, skin: '#6b3f26', skin2: '#55301c', hair: 'curly', hairCol: '#1a120d', shirt: '#e8423b', shirt2: '#c22f29', shorts: '#14213d', shoe: '#ffffff', num: '27' })}
  ${runner({ x: 104, y: 438, s: .94, skin: '#c98d60', skin2: '#a9714a', hair: 'ponytail', hairCol: '#2a1a12', shirt: '#2f63d6', shirt2: '#2350b0', shorts: '#14213d', shoe: '#ff8fbf', num: '12' })}
  <rect x="${x0}" y="${y0}" width="${S}" height="${S}" rx="20" fill="#fff"/>
  <path d="${qr}" fill="#14213d"/>
 </g>
</svg>`;
require('fs').writeFileSync(__dirname + '/../src/icon.svg', svg);
