// Funcionamento da carta: filtros, cartões, sacola e pedido pelo WhatsApp.

// Segurança: escapa texto vindo da planilha antes de colocar na página
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[ch]));

const norm = s => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
CATALOG_DATA.forEach(i => { i._q = norm(`${i.nome} ${i.sku} ${i.pais} ${i.tipo} ${(i.uvas || []).join(" ")}`); });
const UPDATED_AT = ((document.getElementById("updated-at") || {}).textContent || "").trim();

// Estado da aplicação
let selectedType = "TODOS";
let selectedCountry = "TODOS";
let searchQuery = "";
let sortBy = "nome";
let priceMin = null;
let priceMax = null;
let selectedGrape = null;
let cart = JSON.parse(localStorage.getItem("wine_cart_v1") || "{}");

const formatBRL = (val) => Number(val || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function saveCart() {
  localStorage.setItem("wine_cart_v1", JSON.stringify(cart));
}

function syncCartWithAvailable() {
  const validSkus = new Set(CATALOG_DATA.map(i => i.sku));
  let changed = false;
  for (const sku of Object.keys(cart)) {
    if (!validSkus.has(sku)) {
      delete cart[sku];
      changed = true;
    }
  }
  if (changed) saveCart();
}

// Uvas que aparecem em pelo menos 2 rótulos, da mais frequente para a menos
const GRAPE_LIST = (() => {
  const c = {};
  CATALOG_DATA.forEach(i => (i.uvas || []).forEach(u => { c[u] = (c[u] || 0) + 1; }));
  return Object.keys(c).filter(u => c[u] >= 2).sort((a, b) => c[b] - c[a] || a.localeCompare(b, "pt-BR"));
})();

// "50", "50,5" e "1.200" viram número; vazio vira null
function parsePrice(v) {
  const s = String(v || "").replace(/[^\d,]/g, "").replace(",", ".");
  if (!s) return null;
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
}

// skip = filtro ignorado (usado para calcular a contagem de cada grupo de filtros)
function matches(item, skip) {
  if (skip !== "type" && selectedType !== "TODOS" && item.tipo !== selectedType) return false;
  if (skip !== "country" && selectedCountry !== "TODOS" && item.pais !== selectedCountry) return false;
  if (skip !== "price" && (priceMin != null || priceMax != null)) {
    let lo = priceMin, hi = priceMax;
    if (lo != null && hi != null && lo > hi) { const t = lo; lo = hi; hi = t; }
    if (lo != null && item.preco < lo) return false;
    if (hi != null && item.preco > hi) return false;
  }
  if (skip !== "grape" && selectedGrape && !(item.uvas || []).includes(selectedGrape)) return false;
  const q = norm(searchQuery.trim());
  if (q && !item._q.includes(q)) return false;
  return true;
}

function countBy(skip, keysOf) {
  const c = {};
  CATALOG_DATA.forEach(i => {
    if (matches(i, skip)) keysOf(i).forEach(k => { c[k] = (c[k] || 0) + 1; });
  });
  return c;
}

function initFilters() {
  const preferredOrder = ["Tinto", "Branco", "Rosé", "Espumante", "Kits", "Outros"];
  const existingTypes = new Set(CATALOG_DATA.map(i => i.tipo));
  const typeCounts = countBy("type", i => [i.tipo]);
  const totalForTabs = CATALOG_DATA.filter(i => matches(i, "type")).length;

  // Abas por tipo (a contagem respeita país, uva, preço e busca)
  const tabsEl = document.getElementById("type-tabs");
  const allTypes = ["TODOS", ...preferredOrder.filter(t => existingTypes.has(t))];
  tabsEl.innerHTML = allTypes.map(t => {
    const label = t === "TODOS" ? `Todos (${totalForTabs})` : `${esc(t)} (${typeCounts[t] || 0})`;
    const active = selectedType === t;
    return `<button data-type="${esc(t)}" class="type-tab shrink-0 px-3.5 py-2 rounded-full transition cursor-pointer ${active ? 'bg-wine-700 text-white shadow-xs ring-1 ring-wine-500/60' : 'text-stone-300 hover:text-white hover:bg-obsidian-800'}">${label}</button>`;
  }).join("");
  tabsEl.querySelectorAll(".type-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      selectedType = btn.dataset.type;
      initFilters();
      renderProducts();
    });
  });

  // Países (a contagem respeita tipo, uva, preço e busca)
  const countrySelect = document.getElementById("country-filter");
  const countries = [...new Set(CATALOG_DATA.map(i => i.pais))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const countryCounts = countBy("country", i => [i.pais]);
  const totalForCountries = CATALOG_DATA.filter(i => matches(i, "country")).length;
  countrySelect.innerHTML = `<option value="TODOS">Todos os países (${totalForCountries})</option>` +
    countries.map(c => `<option value="${esc(c)}" ${c === selectedCountry ? "selected" : ""}>${esc(c)} (${countryCounts[c] || 0})</option>`).join("");

  // Uvas (só aparecem as que têm vinho com os filtros atuais)
  const grapeSelect = document.getElementById("grape-filter");
  const grapeCounts = countBy("grape", i => i.uvas || []);
  const totalForGrapes = CATALOG_DATA.filter(i => matches(i, "grape")).length;
  grapeSelect.innerHTML = `<option value="">Todas as uvas (${totalForGrapes})</option>` +
    GRAPE_LIST.filter(u => (grapeCounts[u] || 0) > 0 || u === selectedGrape)
      .map(u => `<option value="${esc(u)}" ${u === selectedGrape ? "selected" : ""}>${esc(u === "Blend" ? "Blend / Corte" : u)} (${grapeCounts[u] || 0})</option>`).join("");
  grapeSelect.style.display = GRAPE_LIST.length ? "" : "none";

  // Botão "Filtros" (celular) e link de limpar
  const active = (selectedCountry !== "TODOS" ? 1 : 0) + (selectedGrape ? 1 : 0) + ((priceMin != null || priceMax != null) ? 1 : 0);
  const badge = document.getElementById("filters-badge");
  badge.textContent = active;
  badge.style.display = active ? "inline-flex" : "none";
  document.getElementById("clear-filters").classList.toggle("hidden", !active);
}

function getFilteredItems() {
  let list = CATALOG_DATA.filter(item => matches(item, null));
  if (sortBy === "menor_preco") {
    list.sort((a, b) => a.preco - b.preco);
  } else if (sortBy === "maior_preco") {
    list.sort((a, b) => b.preco - a.preco);
  } else {
    list.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }
  return list;
}

function getTypeAccent(tipo) {
  switch (tipo) {
    case "Tinto": return "border-l-wine-500";
    case "Branco": return "border-l-amber-300";
    case "Rosé": return "border-l-rose-400";
    case "Espumante": return "border-l-gold-400";
    case "Kits": return "border-l-indigo-400";
    default: return "border-l-stone-500";
  }
}

const HIGHLIGHTS = CATALOG_DATA.filter(i => i.d).sort((a, b) => a.d - b.d);

function cardHtml(item, inHighlights) {
  const qty = cart[item.sku] || 0;
  const meta = [
    selectedType === "TODOS" ? item.tipo : null,
    (selectedCountry === "TODOS" && item.pais !== "Importados / Diversos") ? item.pais : null,
    (item.uvas || []).slice(0, 2).join(", ") || null
  ].filter(Boolean).join(" · ");
  const mark = (!inHighlights && item.d) ? `<span class="text-gold-400 font-semibold">★ Sugestão da casa</span>` : "";
  const metaHtml = [mark, meta ? esc(meta) : ""].filter(Boolean).join(" · ");
  const wrap = item.d ? "hl-card" : "border-obsidian-700/80";
  return `
    <article class="bg-obsidian-850 rounded-2xl border ${wrap} border-l-4 ${getTypeAccent(item.tipo)} p-4 flex flex-col justify-between hover:border-wine-700/80 hover:bg-obsidian-800/90 transition">
      <div>
        ${metaHtml ? `<p class="hl-meta text-xs text-stone-300 font-medium mb-1.5">${metaHtml}</p>` : ""}
        <h2 class="font-serif text-xl font-semibold text-white leading-snug line-clamp-3">${esc(item.nome)}</h2>
      </div>

      <div class="mt-4 flex items-center justify-between gap-3">
        <span class="hl-price text-xl font-bold text-gold-400">${formatBRL(item.preco)}</span>
        ${qty === 0 ? `
          <button onclick="updateQty('${esc(item.sku)}', 1)" class="min-h-[44px] px-5 rounded-xl bg-wine-700 hover:bg-wine-600 active:scale-95 text-white text-sm font-semibold shadow-xs transition cursor-pointer">
            + Adicionar
          </button>
        ` : `
          <div class="flex items-center gap-1 bg-obsidian-950 border border-wine-700/70 rounded-xl p-1">
            <button onclick="updateQty('${esc(item.sku)}', -1)" aria-label="Diminuir" class="w-10 h-10 rounded-lg bg-obsidian-800 text-stone-200 font-bold text-lg hover:bg-obsidian-700 cursor-pointer">−</button>
            <span class="w-8 text-center text-sm font-bold text-white">${qty}</span>
            <button onclick="updateQty('${esc(item.sku)}', 1)" aria-label="Aumentar" class="w-10 h-10 rounded-lg bg-wine-700 text-white font-bold text-lg hover:bg-wine-600 cursor-pointer">+</button>
          </div>
        `}
      </div>
    </article>
  `;
}

function renderProducts() {
  const items = getFilteredItems();
  const grid = document.getElementById("products-grid");
  const empty = document.getElementById("empty-state");
  document.getElementById("visible-count").textContent = items.length;

  // Sugestões da casa: só aparecem quando não há nenhum filtro ou busca ativos
  const noFilters = selectedType === "TODOS" && selectedCountry === "TODOS" && !selectedGrape &&
    priceMin == null && priceMax == null && !searchQuery.trim();
  const showHl = HIGHLIGHTS.length > 0 && noFilters;
  document.getElementById("highlights").classList.toggle("hidden", !showHl);
  document.getElementById("all-title").classList.toggle("hidden", !showHl);
  if (showHl) {
    document.getElementById("highlights-grid").innerHTML = HIGHLIGHTS.map(i => cardHtml(i, true)).join("");
  }

  if (items.length === 0) {
    grid.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  grid.innerHTML = items.map(item => cardHtml(item, false)).join("");
}

function updateQty(sku, delta) {
  const next = (cart[sku] || 0) + delta;
  if (next <= 0) {
    delete cart[sku];
  } else {
    cart[sku] = next;
  }
  saveCart();
  renderProducts();
  updateCartUI();
}

function getCartSummary() {
  const bySku = new Map(CATALOG_DATA.map(i => [i.sku, i]));
  const lines = [];
  let totalQty = 0;
  let totalValue = 0;
  for (const [sku, qty] of Object.entries(cart)) {
    const item = bySku.get(sku);
    if (!item) continue;
    const sub = item.preco * qty;
    totalQty += qty;
    totalValue += sub;
    lines.push({ ...item, qty, subtotal: sub });
  }
  return { lines, totalQty, totalValue };
}

function updateCartUI() {
  const { lines, totalQty, totalValue } = getCartSummary();
  const bar = document.getElementById("cart-bar");
  document.getElementById("cart-badge-qty").textContent = totalQty;
  document.getElementById("cart-bar-subtotal").textContent = formatBRL(totalValue);
  document.getElementById("modal-total").textContent = formatBRL(totalValue);

  if (totalQty > 0) {
    bar.classList.remove("translate-y-full");
  } else {
    bar.classList.add("translate-y-full");
    closeCartModal();
  }

  const listEl = document.getElementById("cart-items-list");
  if (lines.length === 0) {
    listEl.innerHTML = `<p class="text-center text-sm text-stone-400 py-8">Sua sacola está vazia.</p>`;
    return;
  }

  listEl.innerHTML = lines.map(item => `
    <div class="bg-obsidian-850 rounded-2xl p-3.5 border border-obsidian-700 flex items-center justify-between gap-3">
      <div class="min-w-0 flex-1">
        <p class="text-[11px] text-stone-400 font-medium">${formatBRL(item.preco)} cada</p>
        <p class="text-sm font-semibold text-white leading-snug line-clamp-2">${esc(item.nome)}</p>
        <p class="text-xs font-bold text-gold-400 mt-0.5">${formatBRL(item.subtotal)}</p>
      </div>
      <div class="flex items-center gap-1.5 bg-obsidian-950 border border-obsidian-700 rounded-xl p-1 shrink-0">
        <button onclick="updateQty('${esc(item.sku)}', -1)" aria-label="Diminuir" class="w-10 h-10 rounded-lg bg-obsidian-800 text-stone-200 font-bold text-lg cursor-pointer">−</button>
        <span class="w-7 text-center text-sm font-bold text-white">${item.qty}</span>
        <button onclick="updateQty('${esc(item.sku)}', 1)" aria-label="Aumentar" class="w-10 h-10 rounded-lg bg-wine-700 text-white font-bold text-lg cursor-pointer">+</button>
      </div>
    </div>
  `).join("");
}

function openCartModal() {
  document.getElementById("cart-modal").classList.remove("hidden");
}

function closeCartModal() {
  document.getElementById("cart-modal").classList.add("hidden");
}

function loadCustomer() {
  try { return JSON.parse(localStorage.getItem("wine_customer_v1") || "{}") || {}; } catch (e) { return {}; }
}
function saveCustomer(name, city) {
  try { localStorage.setItem("wine_customer_v1", JSON.stringify({ name, city })); } catch (e) {}
}
function prefillCustomer() {
  const c = loadCustomer();
  const n = document.getElementById("customer-name"), t = document.getElementById("customer-city");
  if (n && c.name) n.value = String(c.name).slice(0, 60);
  if (t && c.city) t.value = String(c.city).slice(0, 60);
}

function sendToWhatsApp() {
  const { lines, totalValue } = getCartSummary();
  if (lines.length === 0) return;

  const val = id => document.getElementById(id).value.trim();
  const name = val("customer-name"), city = val("customer-city"), note = val("customer-note");
  saveCustomer(name, city);

  let msg = `Olá! Gostaria de fazer um pedido pela *Carta de Vinhos Adega Exemplo*${UPDATED_AT ? " (carta atualizada em " + UPDATED_AT + ")" : ""}:\n\n`;
  if (name) msg += `*Cliente:* ${name}\n`;
  if (city) msg += `*Cidade/UF:* ${city}\n`;
  if (name || city) msg += `\n`;
  lines.forEach(item => {
    msg += `• *${item.qty}x* ${item.nome} (Cód. ${item.sku}) — ${formatBRL(item.subtotal)}\n`;
  });
  msg += `\n*Total (valores de tabela):* ${formatBRL(totalValue)}`;
  if (note) {
    msg += `\n*Observação:* ${note}`;
  }
  msg += `\n\n_(Aguardo confirmação de disponibilidade, frete e condições de pagamento)_`;

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  window.open(url, "_blank");
}

document.getElementById("search-input").addEventListener("input", (e) => {
  searchQuery = e.target.value;
  initFilters();
  renderProducts();
});
document.getElementById("country-filter").addEventListener("change", (e) => {
  selectedCountry = e.target.value;
  initFilters();
  renderProducts();
});
document.getElementById("sort-select").addEventListener("change", (e) => {
  sortBy = e.target.value;
  renderProducts();
});
document.getElementById("reset-filters-btn").addEventListener("click", () => {
  selectedType = "TODOS";
  selectedCountry = "TODOS";
  priceMin = null;
  priceMax = null;
  selectedGrape = null;
  document.getElementById("price-min").value = "";
  document.getElementById("price-max").value = "";
  searchQuery = "";
  document.getElementById("search-input").value = "";
  initFilters();
  renderProducts();
});
document.getElementById("grape-filter").addEventListener("change", (e) => {
  selectedGrape = e.target.value || null;
  initFilters();
  renderProducts();
});
["price-min", "price-max"].forEach(id => {
  document.getElementById(id).addEventListener("input", (e) => {
    const clean = e.target.value.replace(/[^\d.,]/g, "");
    if (clean !== e.target.value) e.target.value = clean;
    priceMin = parsePrice(document.getElementById("price-min").value);
    priceMax = parsePrice(document.getElementById("price-max").value);
    initFilters();
    renderProducts();
  });
});
document.getElementById("filters-toggle").addEventListener("click", () => {
  const open = document.getElementById("filters-panel").classList.toggle("open");
  document.getElementById("filters-toggle").setAttribute("aria-expanded", open ? "true" : "false");
});
document.getElementById("clear-filters").addEventListener("click", () => {
  selectedCountry = "TODOS";
  selectedGrape = null;
  priceMin = null;
  priceMax = null;
  document.getElementById("price-min").value = "";
  document.getElementById("price-max").value = "";
  initFilters();
  renderProducts();
});
document.getElementById("open-cart-btn").addEventListener("click", openCartModal);
document.getElementById("close-cart-btn").addEventListener("click", closeCartModal);
document.getElementById("cart-backdrop").addEventListener("click", closeCartModal);
document.getElementById("clear-cart-btn").addEventListener("click", () => {
  cart = {};
  saveCart();
  renderProducts();
  updateCartUI();
});
document.getElementById("send-whatsapp-btn").addEventListener("click", sendToWhatsApp);

syncCartWithAvailable();
prefillCustomer();
initFilters();
renderProducts();
updateCartUI();
