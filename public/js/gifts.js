// Procedural SVG Gift Package Renderer
// Supports 6 package sizes, 8 wrapping paper patterns, and 6 ribbon colors

export const SIZE_SPECS = {
  tiny:   { w: 62,  h: 58,  lidH: 13, ribbonW: 10, bowScale: 0.72, shape: 'box',  label: 'Tiny Box' },
  small:  { w: 78,  h: 76,  lidH: 15, ribbonW: 12, bowScale: 0.84, shape: 'box',  label: 'Small Cube' },
  medium: { w: 102, h: 82,  lidH: 16, ribbonW: 14, bowScale: 0.96, shape: 'box',  label: 'Medium Box' },
  large:  { w: 112, h: 106, lidH: 18, ribbonW: 16, bowScale: 1.08, shape: 'box',  label: 'Large Box' },
  jumbo:  { w: 144, h: 104, lidH: 19, ribbonW: 18, bowScale: 1.18, shape: 'box',  label: 'Jumbo Box' },
  tube:   { w: 64,  h: 116, lidH: 14, ribbonW: 12, bowScale: 0.85, shape: 'tube', label: 'Mystery Tube' },
};

export const RIBBON_PALETTE = {
  gold:    { hex: '#eab949', light: '#fce39c', dark: '#a97919' },
  crimson: { hex: '#d4353a', light: '#f47b7e', dark: '#8d191e' },
  cream:   { hex: '#f8efe0', light: '#ffffff', dark: '#c7b89c' },
  forest:  { hex: '#1f744d', light: '#47a97b', dark: '#10422b' },
  silver:  { hex: '#d7e2ec', light: '#f4f9fd', dark: '#8da1b2' },
  navy:    { hex: '#27437c', light: '#5478be', dark: '#132345' },
};

let patternCounter = 0;

function buildPatternDef(paper, pid) {
  switch (paper) {
    case 'tartan':
      return `
        <pattern id="${pid}" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill="#b32433"/>
          <rect x="0" y="0" width="9" height="24" fill="#184a3b" opacity="0.72"/>
          <rect x="0" y="0" width="24" height="9" fill="#184a3b" opacity="0.65"/>
          <rect x="14" y="0" width="2" height="24" fill="#e8be5a" opacity="0.85"/>
          <rect x="0" y="14" width="24" height="2" fill="#e8be5a" opacity="0.85"/>
          <rect x="4" y="0" width="1.2" height="24" fill="#0d2920" opacity="0.5"/>
          <rect x="0" y="4" width="24" height="1.2" fill="#0d2920" opacity="0.5"/>
        </pattern>`;
    case 'snowflakes':
      return `
        <pattern id="${pid}" width="26" height="26" patternUnits="userSpaceOnUse">
          <rect width="26" height="26" fill="#1b3a63"/>
          <g stroke="#dceeff" stroke-width="1.2" stroke-linecap="round" opacity="0.9">
            <line x1="13" y1="6" x2="13" y2="20"/>
            <line x1="6" y1="13" x2="20" y2="13"/>
            <line x1="8" y1="8" x2="18" y2="18"/>
            <line x1="18" y1="8" x2="8" y2="18"/>
          </g>
          <circle cx="4" cy="4" r="1.2" fill="#9bc9f5" opacity="0.8"/>
          <circle cx="22" cy="5" r="1" fill="#ffffff" opacity="0.7"/>
          <circle cx="5" cy="22" r="1" fill="#ffffff" opacity="0.7"/>
        </pattern>`;
    case 'candycane':
      return `
        <pattern id="${pid}" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="18" height="18" fill="#fff7f5"/>
          <rect x="0" y="0" width="7" height="18" fill="#d62828"/>
          <rect x="9" y="0" width="2" height="18" fill="#f3a4a8"/>
        </pattern>`;
    case 'goldstars':
      return `
        <pattern id="${pid}" width="26" height="26" patternUnits="userSpaceOnUse">
          <rect width="26" height="26" fill="#114c3a"/>
          <path d="M13 4 L14.8 9.6 L20.5 9.6 L15.8 13 L17.6 18.6 L13 15.2 L8.4 18.6 L10.2 13 L5.5 9.6 L11.2 9.6 Z" fill="#f2ca63"/>
          <circle cx="4" cy="22" r="1.4" fill="#fbe29b" opacity="0.85"/>
          <circle cx="23" cy="4" r="1.1" fill="#fbe29b" opacity="0.75"/>
        </pattern>`;
    case 'polkadots':
      return `
        <pattern id="${pid}" width="20" height="20" patternUnits="userSpaceOnUse">
          <rect width="20" height="20" fill="#9c2a5c"/>
          <circle cx="5" cy="5" r="2.6" fill="#ffe6f0"/>
          <circle cx="15" cy="15" r="2.6" fill="#ffe6f0"/>
          <circle cx="15" cy="5" r="1.3" fill="#f7b2cd" opacity="0.85"/>
          <circle cx="5" cy="15" r="1.3" fill="#f7b2cd" opacity="0.85"/>
        </pattern>`;
    case 'kraft':
      return `
        <pattern id="${pid}" width="28" height="28" patternUnits="userSpaceOnUse">
          <rect width="28" height="28" fill="#b78a5d"/>
          <circle cx="6" cy="8" r="0.9" fill="#8b623b" opacity="0.5"/>
          <circle cx="21" cy="6" r="1.1" fill="#d3aa7e" opacity="0.5"/>
          <circle cx="19" cy="23" r="0.9" fill="#8b623b" opacity="0.45"/>
          <g stroke="#295940" stroke-width="1.3" stroke-linecap="round" opacity="0.85">
            <line x1="11" y1="19" x2="17" y2="11"/>
            <line x1="13" y1="16" x2="10" y2="14"/>
            <line x1="15" y1="14" x2="18" y2="14"/>
            <line x1="14" y1="15" x2="14" y2="11"/>
          </g>
          <circle cx="13.5" cy="17" r="1.4" fill="#c93636"/>
        </pattern>`;
    case 'gingerbread':
      return `
        <pattern id="${pid}" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill="#6f432b"/>
          <path d="M5 12 Q8 7 12 12 Q8 17 5 12 Z" fill="#2d6a4f"/>
          <path d="M19 12 Q16 7 12 12 Q16 17 19 12 Z" fill="#2d6a4f"/>
          <circle cx="12" cy="12" r="2.1" fill="#e63946"/>
          <circle cx="10.2" cy="10.5" r="1.4" fill="#e63946"/>
          <circle cx="13.8" cy="10.5" r="1.4" fill="#e63946"/>
          <circle cx="4" cy="4" r="1.1" fill="#f7d794" opacity="0.85"/>
          <circle cx="20" cy="20" r="1.1" fill="#f7d794" opacity="0.85"/>
        </pattern>`;
    case 'frost':
    default:
      return `
        <pattern id="${pid}" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill="#2b7a8a"/>
          <polygon points="12,0 24,12 12,24 0,12" fill="#4fb4c6" opacity="0.55"/>
          <polygon points="12,4 20,12 12,20 4,12" fill="#b8f4ff" opacity="0.35"/>
          <circle cx="12" cy="12" r="1.6" fill="#ffffff" opacity="0.9"/>
        </pattern>`;
  }
}

function renderBow(cx, cy, ribbon, scale = 1) {
  return `
    <g transform="translate(${cx}, ${cy}) scale(${scale})">
      <!-- Ribbon tails -->
      <path d="M-2,2 Q-12,12 -18,18 L-11,17 L-8,21 Q-4,12 0,4 Z" fill="${ribbon.dark}"/>
      <path d="M2,2 Q12,12 18,18 L11,17 L8,21 Q4,12 0,4 Z" fill="${ribbon.dark}"/>
      <!-- Left loop -->
      <path d="M-2,1 C-16,-16 -30,-6 -22,6 C-16,13 -6,7 -2,2 Z" fill="${ribbon.hex}" stroke="${ribbon.dark}" stroke-width="1"/>
      <path d="M-4,0 C-13,-9 -21,-3 -16,3 C-12,7 -7,4 -4,1 Z" fill="${ribbon.light}" opacity="0.45"/>
      <!-- Right loop -->
      <path d="M2,1 C16,-16 30,-6 22,6 C16,13 6,7 2,2 Z" fill="${ribbon.hex}" stroke="${ribbon.dark}" stroke-width="1"/>
      <path d="M4,0 C13,-9 21,-3 16,3 C12,7 7,4 4,1 Z" fill="${ribbon.light}" opacity="0.45"/>
      <!-- Center knot -->
      <rect x="-5.5" y="-4" width="11" height="9" rx="3.5" fill="${ribbon.hex}" stroke="${ribbon.dark}" stroke-width="1"/>
      <rect x="-3" y="-2.5" width="6" height="3" rx="1.5" fill="${ribbon.light}" opacity="0.5"/>
    </g>
  `;
}

export function renderGiftSVG({ size = 'medium', paper = 'tartan', ribbon = 'gold', scale = 1, showTag = true } = {}) {
  const spec = SIZE_SPECS[size] || SIZE_SPECS.medium;
  const rib = RIBBON_PALETTE[ribbon] || RIBBON_PALETTE.gold;
  const pid = `gp_${++patternCounter}`;
  const padX = 16;
  const bowTop = 26;
  const padBottom = 8;

  const vw = spec.w + padX * 2;
  const vh = spec.h + bowTop + padBottom;
  const width = Math.round(vw * scale);
  const height = Math.round(vh * scale);

  const bx = padX;
  const by = bowTop;

  if (spec.shape === 'tube') {
    const cx = bx + spec.w / 2;
    const rx = spec.w / 2 - 4;
    const topY = by + 8;
    const botY = by + spec.h - 10;
    const bodyH = botY - topY;
    const ribY = topY + bodyH * 0.48;

    return `
      <svg class="gift-svg" width="${width}" height="${height}" viewBox="0 0 ${vw} ${vh}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          ${buildPatternDef(paper, pid)}
          <linearGradient id="${pid}_cyl" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#000" stop-opacity="0.24"/>
            <stop offset="28%" stop-color="#fff" stop-opacity="0.18"/>
            <stop offset="72%" stop-color="#000" stop-opacity="0.05"/>
            <stop offset="100%" stop-color="#000" stop-opacity="0.32"/>
          </linearGradient>
        </defs>
        <!-- Ground shadow -->
        <ellipse cx="${cx}" cy="${botY + 9}" rx="${rx + 4}" ry="6" fill="rgba(0,0,0,0.34)"/>
        <!-- Cylinder body -->
        <path d="M ${cx - rx} ${topY} L ${cx - rx} ${botY} A ${rx} 8 0 0 0 ${cx + rx} ${botY} L ${cx + rx} ${topY} Z" fill="url(#${pid})"/>
        <path d="M ${cx - rx} ${topY} L ${cx - rx} ${botY} A ${rx} 8 0 0 0 ${cx + rx} ${botY} L ${cx + rx} ${topY} Z" fill="url(#${pid}_cyl)"/>
        <!-- Top cap -->
        <ellipse cx="${cx}" cy="${topY}" rx="${rx}" ry="8" fill="url(#${pid})" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>
        <ellipse cx="${cx}" cy="${topY}" rx="${rx - 2}" ry="6" fill="rgba(255,255,255,0.12)"/>
        <!-- Horizontal wrap ribbon -->
        <path d="M ${cx - rx} ${ribY} A ${rx} 6 0 0 0 ${cx + rx} ${ribY} L ${cx + rx} ${ribY + spec.ribbonW} A ${rx} 6 0 0 1 ${cx - rx} ${ribY + spec.ribbonW} Z" fill="${rib.hex}"/>
        <path d="M ${cx - rx} ${ribY + 2} A ${rx} 6 0 0 0 ${cx + rx} ${ribY + 2} L ${cx + rx} ${ribY + 5} A ${rx} 6 0 0 1 ${cx - rx} ${ribY + 5} Z" fill="${rib.light}" opacity="0.45"/>
        <!-- Vertical ribbon stripe -->
        <rect x="${cx - spec.ribbonW / 2}" y="${topY + 4}" width="${spec.ribbonW}" height="${bodyH + 3}" fill="${rib.hex}" opacity="0.92"/>
        <rect x="${cx - spec.ribbonW / 2 + 2}" y="${topY + 4}" width="3" height="${bodyH + 3}" fill="${rib.light}" opacity="0.4"/>
        ${renderBow(cx, topY - 1, rib, spec.bowScale)}
      </svg>
    `;
  }

  // Standard 3D-styled rectangular / cube gift box
  const lidOverhang = 4;
  const lidH = spec.lidH;
  const bodyY = by + lidH - 2;
  const bodyH = spec.h - lidH + 2;
  const cx = bx + spec.w / 2;
  const rw = spec.ribbonW;

  const tagMarkup = showTag
    ? `
      <g transform="translate(${cx + rw / 2 + 4}, ${by + lidH + 5}) rotate(12)">
        <line x1="-5" y1="-4" x2="2" y2="2" stroke="${rib.dark}" stroke-width="1.2"/>
        <path d="M0,0 L16,0 L21,6.5 L16,13 L0,13 Z" fill="#fdf6e3" stroke="#d5c4a1" stroke-width="0.9"/>
        <circle cx="4" cy="6.5" r="1.4" fill="${rib.dark}"/>
        <line x1="7.5" y1="5" x2="15" y2="5" stroke="#bfa782" stroke-width="1.2" stroke-linecap="round"/>
        <line x1="7.5" y1="8.5" x2="13" y2="8.5" stroke="#bfa782" stroke-width="1.2" stroke-linecap="round"/>
      </g>
    `
    : '';

  return `
    <svg class="gift-svg" width="${width}" height="${height}" viewBox="0 0 ${vw} ${vh}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        ${buildPatternDef(paper, pid)}
        <linearGradient id="${pid}_shade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.16"/>
          <stop offset="55%" stop-color="#000000" stop-opacity="0"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0.24"/>
        </linearGradient>
      </defs>
      <!-- Ground shadow -->
      <ellipse cx="${cx}" cy="${by + spec.h + 2}" rx="${spec.w * 0.48}" ry="5.5" fill="rgba(0,0,0,0.34)"/>
      <!-- Box body -->
      <rect x="${bx}" y="${bodyY}" width="${spec.w}" height="${bodyH}" rx="4" fill="url(#${pid})"/>
      <rect x="${bx}" y="${bodyY}" width="${spec.w}" height="${bodyH}" rx="4" fill="url(#${pid}_shade)"/>
      <!-- Subtle lid cast shadow -->
      <rect x="${bx}" y="${bodyY}" width="${spec.w}" height="5" fill="rgba(0,0,0,0.22)"/>
      <!-- Horizontal ribbon on body -->
      <rect x="${bx}" y="${bodyY + bodyH * 0.46 - rw / 2}" width="${spec.w}" height="${rw}" fill="${rib.hex}"/>
      <rect x="${bx}" y="${bodyY + bodyH * 0.46 - rw / 2 + 2}" width="${spec.w}" height="2.5" fill="${rib.light}" opacity="0.45"/>
      <!-- Vertical ribbon on body -->
      <rect x="${cx - rw / 2}" y="${bodyY}" width="${rw}" height="${bodyH}" fill="${rib.hex}"/>
      <rect x="${cx - rw / 2 + 2}" y="${bodyY}" width="3" height="${bodyH}" fill="${rib.light}" opacity="0.42"/>
      <!-- Box lid -->
      <rect x="${bx - lidOverhang}" y="${by}" width="${spec.w + lidOverhang * 2}" height="${lidH}" rx="3.5" fill="url(#${pid})" stroke="rgba(255,255,255,0.18)" stroke-width="0.8"/>
      <rect x="${bx - lidOverhang}" y="${by}" width="${spec.w + lidOverhang * 2}" height="${lidH}" rx="3.5" fill="url(#${pid}_shade)"/>
      <!-- Vertical ribbon on lid -->
      <rect x="${cx - rw / 2}" y="${by}" width="${rw}" height="${lidH}" fill="${rib.hex}"/>
      <rect x="${cx - rw / 2 + 2}" y="${by}" width="3" height="${lidH}" fill="${rib.light}" opacity="0.45"/>
      ${tagMarkup}
      ${renderBow(cx, by + 1, rib, spec.bowScale)}
    </svg>
  `;
}

export function renderPaperSwatchSVG(paperId) {
  const pid = `sw_${++patternCounter}`;
  return `
    <svg width="42" height="42" viewBox="0 0 42 42" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>${buildPatternDef(paperId, pid)}</defs>
      <rect width="42" height="42" rx="8" fill="url(#${pid})"/>
    </svg>
  `;
}
