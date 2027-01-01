// The same weight appears in the replay and the one-weight experiment.
export const needle=`<svg viewBox="-35 -36 70 70" aria-hidden="true">
  <circle r="24" class="tl-face"/>
  ${[-120,-60,0,60,120].map(a=>`<path d="M0 -20v-3" transform="rotate(${a})" stroke="#b5cbcd" stroke-width="1.5"/>`).join('')}
  <path class="tl-old" d="M0 0v-19"/><path class="tl-needle" d="M0 0v-18"/>
  <circle class="tl-centre" r="4.3"/>
  <g class="tl-turn"><path d="M-11 -28A30 30 0 0 1 11 -28M7 -34l5 6-7 3"/></g>
</svg>`;
