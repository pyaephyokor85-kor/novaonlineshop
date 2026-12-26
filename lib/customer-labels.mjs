// Normalize previously stored or malformed assistant-only NV-001 labels.
// Do not rewrite customer messages. The server separately rejects designer-brand facts.
export function canonicalCustomerReply(value) {
  let text = String(value ?? '');
  const alias = /(?:(?:NV[\s\-‐‑‒–—−_]*0*1)\s*[:·–—\-]?\s*)?(?:bl(?:ue|eu)[\s\-–—]+de[\s\-–—]+chanel|chanel[\s\-–—]+bl(?:ue|eu)(?:[\s\-–—]+de)?|ဘလူး\s*ဒီ\s*(?:ရှနယ်|ချန်နယ်))/giu;
  text = text.replace(alias,'NV-001 Blue Essence');
  // Handle legacy text like "NV-001 — Chanel" without touching another scent's stated name.
  text = text.replace(/NV[\s\-‐‑‒–—−_]*0*1\s*[:·–—\-]?\s*(?:chanel)(?![a-z])/giu,'NV-001 Blue Essence');
  return text.replace(/(NV-001 Blue Essence)(?:\s*[:·—–\-]?\s*NV-001 Blue Essence)+/gi,'$1');
}
