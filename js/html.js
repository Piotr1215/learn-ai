export const escape = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// 0.1391 becomes "13.9%". Chances under a tenth of a percent are shown as such, never as zero.
export const percent = (x, digits = 1) => {
  const p = x * 100;
  if (p > 0 && p < 0.1) return 'under 0.1%';
  return `${p.toFixed(digits)}%`;
};

// A real minus sign, as print has it.
export const number = (x, digits = 2) => {
  const text = Math.abs(x).toFixed(digits);
  return x < 0 && Number(text) !== 0 ? `−${text}` : text;
};
