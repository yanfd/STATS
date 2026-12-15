function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function groupInteger(digits) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatCny(value) {
  if (!isFiniteNumber(value)) return "—";
  const negative = value < 0;
  const [whole, frac] = Math.abs(value).toFixed(2).split(".");
  return `${negative ? "-" : ""}${groupInteger(whole)}.${frac}`;
}

export function formatCount(value) {
  if (!isFiniteNumber(value)) return "—";
  const negative = value < 0;
  const whole = Math.abs(Math.round(value)).toString();
  return `${negative ? "-" : ""}${groupInteger(whole)}`;
}

export function formatShare(share) {
  if (!isFiniteNumber(share)) return "—";
  return `${(share * 100).toFixed(1)}%`;
}
