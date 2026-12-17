// Illustrated Virtual Christmas Tree + Dynamic Present Pile

import { renderGiftSVG, SIZE_SPECS } from './gifts.js';

export function renderTreeSVG() {
  return `
    <svg class="holiday-tree-svg" viewBox="0 0 420 420" xmlns="http://www.w3.org/2000/svg" aria-label="Virtual Holiday Tree">
      <defs>
        <radialGradient id="treeGlow" cx="50%" cy="42%" r="52%">
          <stop offset="0%" stop-color="#ffd97d" stop-opacity="0.26"/>
          <stop offset="65%" stop-color="#2a7d5c" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="#0f241c" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="pineDark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#22664a"/>
          <stop offset="55%" stop-color="#154734"/>
          <stop offset="100%" stop-color="#0d2e21"/>
        </linearGradient>
        <linearGradient id="pineMid" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#2b7c5a"/>
          <stop offset="60%" stop-color="#1a563e"/>
          <stop offset="100%" stop-color="#103627"/>
        </linearGradient>
        <linearGradient id="starGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff4c2"/>
          <stop offset="55%" stop-color="#f5c249"/>
          <stop offset="100%" stop-color="#c9881b"/>
        </linearGradient>
        <radialGradient id="skirtGrad" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stop-color="#b8323c"/>
          <stop offset="85%" stop-color="#7c1c25"/>
          <stop offset="100%" stop-color="#581219"/>
        </radialGradient>
        <filter id="softGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4" result="blur"/>
          <feMerge>
            <feMergeNode in="blur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      <!-- Warm ambient glow behind tree -->
      <circle cx="210" cy="200" r="195" fill="url(#treeGlow)"/>

      <!-- Quilted crimson tree skirt -->
      <ellipse cx="210" cy="368" rx="176" ry="38" fill="rgba(0,0,0,0.34)"/>
      <ellipse cx="210" cy="363" rx="166" ry="34" fill="url(#skirtGrad)" stroke="#e6b85c" stroke-width="2.5" stroke-dasharray="10 6"/>
      <ellipse cx="210" cy="363" rx="150" ry="27" fill="none" stroke="rgba(255,240,200,0.22)" stroke-width="1"/>

      <!-- Trunk -->
      <rect x="190" y="314" width="40" height="52" rx="6" fill="#4f311c"/>
      <rect x="195" y="316" width="10" height="48" rx="3" fill="#6b4428" opacity="0.5"/>

      <!-- Bottom tier -->
      <path d="M210 198 L352 332 Q315 344 282 332 Q246 348 210 336 Q174 348 138 332 Q105 344 68 332 Z" fill="url(#pineDark)"/>
      <!-- Third tier -->
      <path d="M210 144 L326 266 Q292 278 264 266 Q236 280 210 269 Q184 280 156 266 Q128 278 94 266 Z" fill="url(#pineMid)"/>
      <!-- Second tier -->
      <path d="M210 95 L298 202 Q268 213 245 202 Q226 214 210 205 Q194 214 175 202 Q152 213 122 202 Z" fill="url(#pineDark)"/>
      <!-- Top tier -->
      <path d="M210 50 L268 144 Q245 153 228 145 Q210 155 192 145 Q175 153 152 144 Z" fill="url(#pineMid)"/>

      <!-- Gold Garland swoops -->
      <g fill="none" stroke="#e8be5a" stroke-width="2.6" stroke-linecap="round" opacity="0.72">
        <path d="M167 125 Q210 148 253 128"/>
        <path d="M138 184 Q210 218 282 184"/>
        <path d="M110 248 Q210 292 310 248"/>
        <path d="M84 312 Q210 358 336 310"/>
      </g>

      <!-- Ornaments -->
      <g>
        <circle cx="192" cy="112" r="6.5" fill="#d93b41"/>
        <circle cx="190" cy="110" r="2" fill="#ffadb0"/>
        <circle cx="234" cy="126" r="6" fill="#f0c14b"/>
        <circle cx="232" cy="124" r="2" fill="#fff6d1"/>

        <circle cx="164" cy="176" r="7" fill="#52b6c9"/>
        <circle cx="162" cy="174" r="2.2" fill="#ccf6ff"/>
        <circle cx="212" cy="186" r="7.5" fill="#d93b41"/>
        <circle cx="210" cy="184" r="2.2" fill="#ffadb0"/>
        <circle cx="258" cy="174" r="6.5" fill="#f7eedd"/>

        <circle cx="136" cy="240" r="7.5" fill="#f0c14b"/>
        <circle cx="134" cy="238" r="2.2" fill="#fff6d1"/>
        <circle cx="186" cy="252" r="7" fill="#d93b41"/>
        <circle cx="242" cy="248" r="8" fill="#52b6c9"/>
        <circle cx="288" cy="238" r="7" fill="#f0c14b"/>

        <circle cx="112" cy="304" r="8" fill="#d93b41"/>
        <circle cx="166" cy="316" r="7.5" fill="#f7eedd"/>
        <circle cx="222" cy="312" r="8" fill="#f0c14b"/>
        <circle cx="274" cy="314" r="7.5" fill="#d93b41"/>
        <circle cx="314" cy="300" r="7" fill="#52b6c9"/>
      </g>

      <!-- Twinkling Fairy Lights -->
      <g filter="url(#softGlow)">
        <circle class="twinkle t1" cx="210" cy="96" r="3.6" fill="#ffe68a"/>
        <circle class="twinkle t2" cx="182" cy="136" r="3.4" fill="#ffd166"/>
        <circle class="twinkle t3" cx="244" cy="148" r="3.4" fill="#ff9e80"/>
        <circle class="twinkle t1" cx="152" cy="196" r="3.6" fill="#ffe68a"/>
        <circle class="twinkle t2" cx="204" cy="166" r="3.4" fill="#a8f0ff"/>
        <circle class="twinkle t3" cx="268" cy="196" r="3.6" fill="#ffe68a"/>
        <circle class="twinkle t2" cx="122" cy="258" r="3.6" fill="#ff9e80"/>
        <circle class="twinkle t1" cx="174" cy="232" r="3.5" fill="#ffe68a"/>
        <circle class="twinkle t3" cx="222" cy="268" r="3.8" fill="#ffd166"/>
        <circle class="twinkle t1" cx="272" cy="256" r="3.5" fill="#a8f0ff"/>
        <circle class="twinkle t2" cx="98" cy="322" r="3.6" fill="#ffe68a"/>
        <circle class="twinkle t3" cx="144" cy="296" r="3.6" fill="#a8f0ff"/>
        <circle class="twinkle t1" cx="196" cy="328" r="3.8" fill="#ffd166"/>
        <circle class="twinkle t2" cx="252" cy="294" r="3.6" fill="#ff9e80"/>
        <circle class="twinkle t3" cx="300" cy="320" r="3.8" fill="#ffe68a"/>
      </g>

      <!-- Glowing Top Star -->
      <g filter="url(#softGlow)" class="tree-star">
        <path d="M210 14 L217 34 L238 34 L221 46 L227 66 L210 54 L193 66 L199 46 L182 34 L203 34 Z" fill="url(#starGrad)" stroke="#fff6cf" stroke-width="1"/>
      </g>
    </svg>
  `;
}

export function renderUnderTreeGifts({ gifts, phase, isMyTurn, onSelectGift }) {
  const wrapped = gifts
    .filter((g) => !g.isUnwrapped)
    .sort((a, b) => a.treeSlot - b.treeSlot);

  if (wrapped.length === 0) {
    if (phase === 'lobby') {
      return `
        <div class="tree-empty-note">
          <span>✨ No presents under the tree yet — wrap yours to start the pile!</span>
        </div>
      `;
    }
    return `
      <div class="tree-empty-note unwrapped-all">
        <span>🎉 Every present under the tree has been unwrapped!</span>
      </div>
    `;
  }

  return wrapped
    .map((gift, idx) => {
      const clickable = phase === 'playing' && isMyTurn && gift.canUnwrap;
      const ownBlocked = phase === 'playing' && isMyTurn && gift.isMine && !gift.canUnwrap;
      const spec = SIZE_SPECS[gift.size] || SIZE_SPECS.medium;
      const scale = wrapped.length > 8 ? 0.72 : wrapped.length > 5 ? 0.82 : 0.92;
      const classes = [
        'tree-gift-item',
        clickable ? 'is-selectable' : '',
        gift.isMine ? 'is-mine' : '',
        ownBlocked ? 'is-own-blocked' : '',
      ]
        .filter(Boolean)
        .join(' ');

      const tooltip = clickable
        ? `Unwrap this ${spec.label}!`
        : ownBlocked
          ? "That's the present you brought — pick another one!"
          : gift.isMine
            ? `Your wrapped ${spec.label}`
            : `Mystery ${spec.label}`;

      return `
        <button
          type="button"
          class="${classes}"
          data-gift-id="${gift.id}"
          style="--tilt: ${gift.tilt || 0}deg; --delay: ${idx * 45}ms;"
          title="${tooltip}"
          ${clickable ? '' : 'data-disabled="true"'}
        >
          ${renderGiftSVG({
            size: gift.size,
            paper: gift.paper,
            ribbon: gift.ribbon,
            scale,
            showTag: true,
          })}
          ${gift.isMine ? '<span class="mine-pill">Yours</span>' : ''}
          ${clickable ? '<span class="unwrap-cta">Unwrap</span>' : ''}
        </button>
      `;
    })
    .join('');
}
