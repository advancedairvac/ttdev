import sharp from "sharp";

export async function reportProgressImage(value) {
  const percentage = /^\d{1,8}%$/.test(value) ? Number.parseInt(value, 10) : null;
  const label = percentage === null ? "—" : `${percentage}%`;
  const filled = Math.min(100, Math.max(0, percentage ?? 0));
  const circumference = 2 * Math.PI * 26;
  const fontSize = label.length > 5 ? 8 : label.length > 4 ? 10 : 12;
  // Match the dashboard ring's 4px stroke at its 56px desktop size.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="168" height="168" viewBox="0 0 56 56">
    <circle cx="28" cy="28" r="26" fill="#fff" stroke="#e5e5e5" stroke-width="4"/>
    ${filled > 0 ? `<circle cx="28" cy="28" r="26" fill="none" stroke="#111" stroke-width="4" stroke-dasharray="${circumference * filled / 100} ${circumference}" transform="rotate(-90 28 28)"/>` : ""}
    <text x="28" y="28" text-anchor="middle" dominant-baseline="central" font-family="Montserrat,Arial,sans-serif" font-weight="600" font-size="${fontSize}" fill="#111">${label}</text>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}
