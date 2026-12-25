// Arruma os nomes vindos do cadastro e identifica as uvas.

// ---- Padronização dos nomes e detecção de uvas ----
const NAME_ACRONYMS = new Set(["IGP", "IGT", "DOC", "DOCG", "DOCA", "DOP", "AOC", "EA", "XO", "VSOP", "II", "III", "IV", "USA", "UK"]);
const NAME_SMALL = new Set(["de", "da", "do", "das", "dos", "del", "di", "du", "e", "y", "con", "com", "by", "en"]);

function isAllUpper(s) {
  const letters = s.replace(/\d+\s*(?:ml|l)\b/gi, "").replace(/[^A-Za-zÀ-ÿ]/g, "");
  if (!letters.length) return false;
  const upper = letters.replace(/[^A-ZÀ-Þ]/g, "").length;
  return upper / letters.length >= 0.6;
}

function smartTitle(s) {
  let idx = 0;
  return s.replace(/\p{L}+/gu, (w) => {
    const i = idx++;
    const low = w.toLowerCase();
    if (w.length === 1) return (i > 0 && NAME_SMALL.has(low)) ? low : w.toUpperCase();
    if (NAME_ACRONYMS.has(w.toUpperCase())) return w.toUpperCase();
    if (i > 0 && NAME_SMALL.has(low)) return low;
    return low.charAt(0).toUpperCase() + low.slice(1);
  });
}

function cleanDisplayName(desc) {
  const original = String(desc || "").trim();
  let s = original;
  const wasUpper = isAllUpper(s);

  // prefixos de código do sistema
  s = s.replace(/^[-–—\s]+/, "");
  s = s.replace(/^(VAR|VCH|VPO|VIT|VBR|VES|VAU|VAM|VUR|VPT)[,.]?\s+/i, "");
  if (/\bKIT\b/i.test(s)) s = s.replace(/\b(VAR|VCH|VPO|VIT|VBR|VES|VAU|VAM|VUR|VPT)\s+/gi, "").replace(/(\d)\s*UN\b/gi, "$1 un.");
  s = s.replace(/^VICH\s+(?:CHILENO\s+)?/i, "");
  s = s.replace(/^(?:VH\.?\s*PORT\.?\s*|VINHO(?:\s+FINO)?\s+|VH\s+|V\s+)/i, "");

  // sobras de cadastro: nota, teor alcoólico, tamanho padrão
  s = s.replace(/[-–—,\s]*TEOR\s+ALCO[OÓ]LICO.*$/i, "");
  s = s.replace(/\s*\d[.,]\d\s*\**\s*$/, "");
  s = s.replace(/\s+\d{2}\s*\*{2,}\s*$/, "");
  s = s.replace(/\s*\*+\s*$/, "");
  s = s.replace(/\s+\d{1,2}(?:[.,]\d)?\s*%\s*\.?\s*$/, "");
  s = s.replace(/(\p{L})(\d+\s*(?:ml|l)\b)/giu, "$1 $2");
  s = s.replace(/(\p{L})750(?!\d)/giu, "$1");
  s = s.replace(/\(\s*750\s*ml\s*\)/gi, " ");
  s = s.replace(/(?<!\d[.,]?)750\s*ml\b\.?/gi, " ");
  s = s.replace(/(?<![\d.,])0[.,]75\s*l\b\.?/gi, " ");
  s = s.replace(/(?<!\d[.,]?)750(?![\d.,%])/g, " ");
  s = s.replace(/\s*[-–—]\s*(?:BRA|ARG|CHI|ITA|POR|ESP)\s*$/i, "");

  s = s.replace(/\s+CHI\s*$/i, "");

  // abreviações do cadastro
  s = s.replace(/(?<![\p{L}\d])(?:GFA|GF|TTO|TT)(?![\p{L}\d])\.?/giu, " ");
  s = s.replace(/(?<![\p{L}\d])CAB(?:ER)?\.?\s*(?=SAU|FRANC)/giu, "Cabernet ");
  s = s.replace(/(?<![\p{L}\d])SAU(?:V(?:IGNON|INGON|IG)?)?(?![\p{L}\d])\.?/giu, "Sauvignon");
  s = s.replace(/(?<![\p{L}\d])RES(?:\.\s*|(?![\p{L}\d]))/giu, "Reserva ");
  s = s.replace(/(?<![\p{L}\d])BCO(?:\.\s*|(?![\p{L}\d]))/giu, "Branco ");
  s = s.replace(/(?<![\p{L}\d])BC(?![\p{L}\d])\.?/giu, "Branco");
  s = s.replace(/(?<![\p{L}\d])ESPUM(?![\p{L}\d])\.?/giu, "Espumante");
  s = s.replace(/(\p{L})\(/gu, "$1 (");
  s = s.replace(/(?<![\p{L}\d])ROS[EÉ](?![\p{L}\d])/giu, "Rosé");
  s = s.replace(/(?<![\p{L}\d])CARMENERE(?![\p{L}\d])/giu, "Carménère");
  s = s.replace(/(?<![\p{L}\d])CHARDONAY(?![\p{L}\d])/giu, "Chardonnay");
  s = s.replace(/(\p{L})\.(?=\p{L}{2,})/gu, "$1. ");
  s = s.replace(/%(?=\p{L})/gu, "% ");

  // limpeza final
  s = s.replace(/\(\s*\)/g, " ");
  s = s.replace(/(\p{L}|\d)\s*[-–—]\s+/gu, "$1 – ");
  s = s.replace(/\s+/g, " ").trim();
  s = s.replace(/[\s.,;:\-–—]+$/, "");
  s = s.replace(/^[\s.,;:\-–—]+/, "");
  s = s.replace(/\s+(?:de|da|do|e)$/i, "");

  if (wasUpper) s = smartTitle(s);
  s = s.replace(/(\d)\s*ml\b/gi, "$1 ml").replace(/(\d)\s*L\b/g, "$1 L");
  s = s.replace(/\s+/g, " ").trim();
  return s || original;
}

const GRAPE_RULES = [
  ["Malbec", /\bMALBEC\b|\bMAL\b/],
  ["Cabernet Sauvignon", /\bCAB(?:ERNET|ER)?[\s.\-]*SAU/],
  ["Cabernet Franc", /\bCAB(?:ERNET)?[\s.\-]*FRANC/],
  ["Merlot", /\bMERLOT\b/],
  ["Carménère", /\bCARMENERE\b/],
  ["Pinot Noir", /\bPINOT\s+NOIR\b/],
  ["Pinot Grigio", /\bPINOT\s+GRIGIO\b/],
  ["Chardonnay", /\bCHARDONN?AY\b/],
  ["Sauvignon Blanc", /\bSAUV(?:IGNON|INGON)?\s*(?:BLANC|BCO)\b/],
  ["Tempranillo", /\bTEMPRANILLO\b/],
  ["Syrah", /\bSYRAH\b|\bSHIRAZ\b/],
  ["Primitivo", /\bPRIMITIVO\b/],
  ["Sangiovese", /\bSANGIOVESE\b/],
  ["Negroamaro", /\bNEGROAMARO\b/],
  ["Bonarda", /\bBONARDA\b/],
  ["Tannat", /\bTANNAT\b/],
  ["Touriga Nacional", /\bTOURIGA\b/],
  ["Moscato", /\bMOSCATO\b|\bMOSCATEL\b/],
  ["Prosecco", /\bPROSECCO\b|\bPROSSECO\b/],
  ["Riesling", /\bRIESLING\b/],
  ["Torrontés", /\bTORRONTES\b/],
  ["Viognier", /\bVIOGNIER\b/],
  ["Blend", /\bBLEND\b|\bCORTE\b/]
];
function detectGrapes(desc) {
  const u = String(desc || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
  const found = GRAPE_RULES.filter(([, re]) => re.test(u)).map(([name]) => name);
  const real = found.filter(g => g !== "Blend");
  return real.length ? real : found;
}
