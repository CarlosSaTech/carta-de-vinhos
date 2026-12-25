// Sugestões da casa: escolher até 6 vinhos.

// ---- Sugestões da casa (até 6 vinhos em destaque) ----
const HL_MAX = 6;
function hlLoad() {
  try {
    const d = JSON.parse(localStorage.getItem("adega_highlights_v1") || "null");
    if (d && Array.isArray(d.items)) {
      return { enabled: !!d.enabled, items: d.items.filter(x => x && x.sku).map(x => ({ sku: String(x.sku), nome: String(x.nome || x.sku) })) };
    }
  } catch (e) {}
  return { enabled: false, items: [] };
}
let hl = hlLoad();
function hlSave() { try { localStorage.setItem("adega_highlights_v1", JSON.stringify(hl)); } catch (e) {} }
function hlNorm(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
function escHtml(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}
// marcados que realmente vão para a carta (em estoque e com a categoria ligada), na ordem escolhida
function hlAvailableSet() { return new Set(selectedItems().map(i => i.sku)); }
function hlActive() {
  if (!hl.enabled) return [];
  const avail = hlAvailableSet();
  return hl.items.filter(x => avail.has(x.sku)).slice(0, HL_MAX);
}

function renderHl() {
  const enabledEl = document.getElementById("hl-enabled");
  if (!enabledEl) return;
  enabledEl.checked = hl.enabled;
  document.getElementById("hl-body").classList.toggle("hidden", !hl.enabled);
  const avail = hlAvailableSet();
  const nAvail = hl.items.filter(x => avail.has(x.sku)).length;
  const countEl = document.getElementById("hl-count");
  if (!hl.enabled) { countEl.textContent = hl.items.length ? hl.items.length + " guardado(s)" : ""; return; }
  countEl.textContent = Math.min(nAvail, HL_MAX) + " de " + HL_MAX;

  document.getElementById("hl-chips").innerHTML = hl.items.length === 0
    ? '<span class="text-xs text-stone-400">Nenhum vinho escolhido ainda.</span>'
    : hl.items.map(x => {
        const ok = avail.has(x.sku);
        return '<span class="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full text-xs ' +
          (ok ? "bg-amber-400/15 text-amber-200 border border-amber-400/40" : "bg-stone-800 text-stone-400 border border-stone-700") + '">' +
          escHtml(x.nome) + (ok ? "" : " (fora da carta)") +
          '<button type="button" data-hl-remove="' + escHtml(x.sku) + '" aria-label="Remover" class="w-5 h-5 rounded-full hover:bg-white/10 cursor-pointer">✕</button></span>';
      }).join("");

  const q = hlNorm(document.getElementById("hl-search").value.trim());
  const chosen = new Set(hl.items.map(x => x.sku));
  const full = nAvail >= HL_MAX;
  const rows = selectedItems()
    .filter(i => !q || hlNorm(i.nome + " " + i.sku).includes(q))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
    .slice(0, 60);
  document.getElementById("hl-results").innerHTML = rows.length ? rows.map(i => {
    const on = chosen.has(i.sku);
    const disabled = full && !on;
    return '<label class="flex items-center gap-2.5 px-3 py-2 text-sm ' + (disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer hover:bg-stone-800") + '">' +
      '<input type="checkbox" data-hl-sku="' + escHtml(i.sku) + '" class="w-4 h-4 accent-rose-700 shrink-0"' + (on ? " checked" : "") + (disabled ? " disabled" : "") + ' />' +
      '<span class="flex-1 text-white">' + escHtml(i.nome) + '</span>' +
      '<span class="text-xs text-stone-400 shrink-0">R$ ' + i.preco.toFixed(2).replace(".", ",") + '</span></label>';
  }).join("") : '<p class="px-3 py-3 text-xs text-stone-400">Nenhum vinho encontrado.</p>';

  document.getElementById("hl-hint").textContent = nAvail > HL_MAX
    ? "Você marcou " + nAvail + ", mas só os " + HL_MAX + " primeiros aparecem na carta."
    : (full ? "Limite de " + HL_MAX + " atingido. Remova um para escolher outro."
            : "Escolha de 1 a " + HL_MAX + " vinhos. Eles aparecem no topo da carta e com uma estrela na lista.");
}

document.getElementById("hl-enabled").addEventListener("change", (e) => { hl.enabled = e.target.checked; hlSave(); renderHl(); });
document.getElementById("hl-search").addEventListener("input", renderHl);
document.getElementById("hl-results").addEventListener("change", (e) => {
  const cb = e.target.closest("input[data-hl-sku]");
  if (!cb) return;
  const sku = cb.dataset.hlSku;
  if (cb.checked) {
    const avail = hlAvailableSet();
    if (hl.items.filter(x => avail.has(x.sku)).length >= HL_MAX) { cb.checked = false; return; }
    const it = allItems.find(i => i.sku === sku);
    if (it && !hl.items.some(x => x.sku === sku)) hl.items.push({ sku, nome: it.nome });
  } else {
    hl.items = hl.items.filter(x => x.sku !== sku);
  }
  hlSave();
  renderHl();
});
document.getElementById("hl-chips").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-hl-remove]");
  if (!b) return;
  hl.items = hl.items.filter(x => x.sku !== b.dataset.hlRemove);
  hlSave();
  renderHl();
});
