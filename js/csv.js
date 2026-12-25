// Leitura da planilha: números no formato brasileiro, separação de colunas e acentos.

function parseBrNumber(val) {
  if (!val) return 0;
  const clean = String(val).replace(/"/g, "").trim().replace(/\./g, "").replace(",", ".");
  const num = parseFloat(clean);
  return isNaN(num) ? 0 : num;
}

function splitCsvLine(line, sep) {
  const result = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === sep && !inQuotes) {
      result.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result.map(s => s.replace(/^"|"$/g, "").trim());
}

async function readCsvSmart(file) {
  const buf = await file.arrayBuffer();
  const utf8Text = new TextDecoder("utf-8").decode(buf);
  if (!utf8Text.includes("\uFFFD")) return utf8Text;
  return new TextDecoder("windows-1252").decode(buf);
}
