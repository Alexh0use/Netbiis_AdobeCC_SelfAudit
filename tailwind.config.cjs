/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: { extend: {} },
  plugins: [],
  safelist: [
    // colores y variantes más comunes
    { pattern: /^(bg|text|border)-(slate|zinc|gray|neutral|stone|indigo|violet|purple|blue|emerald|green|red|amber)-(50|100|200|300|400|500|600|700|800|900)$/ },
    // espaciados frecuentes
    { pattern: /^(p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml)-(0|0\.5|1|1\.5|2|2\.5|3|3\.5|4|5|6|8|10|12|16)$/ },
    // radios y sombras típicos
    { pattern: /^rounded(-(sm|md|lg|xl|2xl|3xl|full))?$/ },
    { pattern: /^shadow(-(sm|md|lg|xl|2xl))?$/ },
    // layout utilitario
    { pattern: /^(container|grid|flex|inline-flex|items-(start|center|end)|justify-(start|center|between|end)|gap-(1|2|3|4|6|8|10|12))$/ },
    // tipografías y tamaños básicos
    { pattern: /^text-(xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|6xl)$/ },
    // bg helpers
    { pattern: /^bg-(white|black|transparent)$/ },
  ],
};
