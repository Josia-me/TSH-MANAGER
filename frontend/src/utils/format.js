// frontend/src/utils/format.js

export function formatTSH(value) {
  const num = Number(value || 0);
  return (
    "TSH " +
    num.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })
  );
}

export function formatShortTSH(value) {
  const num = Number(value || 0);
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + "M";
  if (num >= 1_000) return (num / 1_000).toFixed(0) + "K";
  return num.toString();
}

// Automation: Husafisha koma/spaces unapoingiza namba
export function parseAmountInput(str) {
  if (!str) return "";
  return str.toString().replace(/[^0-9.]/g, "");
}

// frontend/src/utils/format.js

// ... (formatTSH, formatShortTSH, parseAmountInput zibaki)

/**
 * Rudisha rangi na mshale kulingana na % change
 * Kwa income: positive = nzuri (kijani/bluu), negative = mbaya (nyekundu)
 * Kwa expense: positive = mbaya (nyekundu), negative = nzuri (kijani/bluu)
 */
export function getTrendMeta(pct, type = "income") {
  const num = Number(pct || 0);
  const isPositive = num >= 0;
  const arrow = isPositive ? "↑" : "↓";
  const sign = isPositive ? "+" : "";
  const label = `${sign}${num.toFixed(1)}%`;

  let colorClass = "text-dark-700 bg-dark-900/5";
  if (type === "income") {
    colorClass = isPositive
      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
      : "text-red-700 bg-red-50 border-red-200";
  } else if (type === "expense") {
    colorClass = isPositive
      ? "text-red-700 bg-red-50 border-red-200"
      : "text-emerald-700 bg-emerald-50 border-emerald-200";
  } else {
    // balance
    colorClass = isPositive
      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
      : "text-red-700 bg-red-50 border-red-200";
  }

  return { arrow, label, colorClass, isPositive };
}