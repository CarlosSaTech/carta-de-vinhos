// Estado da tela, escolha das categorias e limpeza de segurança.

const csvInput = document.getElementById("csv-file");
const dropZone = document.getElementById("drop-zone");
const fileBadge = document.getElementById("file-badge");
const fileLabel = document.getElementById("selected-file-name");
const statusBox = document.getElementById("status-box");
let currentFile = null;

function handleSelectedFile(file) {
  if (!file) return;
  currentFile = file;
  fileLabel.textContent = file.name;
  fileBadge.classList.remove("hidden");
  allItems = [];
  loadCsv();
}

csvInput.addEventListener("change", () => {
  if (csvInput.files && csvInput.files[0]) {
    handleSelectedFile(csvInput.files[0]);
  }
});

["dragenter", "dragover"].forEach(evt => {
  dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropZone.classList.add("border-amber-400", "bg-stone-900");
  });
});

["dragleave", "drop"].forEach(evt => {
  dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropZone.classList.remove("border-amber-400", "bg-stone-900");
  });
});

dropZone.addEventListener("drop", (e) => {
  const files = e.dataTransfer && e.dataTransfer.files;
  if (files && files[0]) {
    handleSelectedFile(files[0]);
  }
});

// ---- Categorias escolhidas na carta ----
const CATS = ["Tinto", "Branco", "Rosé", "Espumante", "Kits", "Outros"];
const DEFAULT_OFF = ["Kits"]; // Kits começa desmarcado
let allItems = [];
let csvStats = { totalRows: 0, hiddenRows: 0 };

function loadChoice() {
  try {
    const saved = JSON.parse(localStorage.getItem("adega_cat_choice") || "null");
    if (saved && typeof saved === "object") return saved;
  } catch (e) {}
  return {};
}
let catChoice = loadChoice();
function saveChoice() {
  try { localStorage.setItem("adega_cat_choice", JSON.stringify(catChoice)); } catch (e) {}
}
function isCatOn(cat) {
  return cat in catChoice ? !!catChoice[cat] : !DEFAULT_OFF.includes(cat);
}
function selectedItems() {
  return allItems.filter(i => isCatOn(i.tipo));
}

function updateCatSummary() {
  renderHl();
  const n = selectedItems().length;
  const el = document.getElementById("cat-summary");
  el.innerHTML = n === 0
    ? '<span class="text-amber-300 font-semibold">Nenhuma categoria marcada: a carta ficaria vazia.</span>'
    : `Na carta: <strong class="text-white">${n}</strong> de ${allItems.length} rótulos em estoque.`;
}

function renderCategoryPanel() {
  const counts = {};
  allItems.forEach(i => { counts[i.tipo] = (counts[i.tipo] || 0) + 1; });
  const list = document.getElementById("cat-list");
  list.innerHTML = CATS.filter(c => counts[c]).map(c => `
    <label class="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-stone-950 border border-stone-700 hover:border-amber-400/70 cursor-pointer select-none">
      <span class="flex items-center gap-2.5">
        <input type="checkbox" data-cat="${c}" class="w-4 h-4 accent-rose-700" ${isCatOn(c) ? "checked" : ""} />
        <span class="text-sm font-semibold text-white">${c}</span>
      </span>
      <span class="text-xs text-stone-400">${counts[c]} itens</span>
    </label>`).join("");
  list.querySelectorAll("input[data-cat]").forEach(cb => {
    cb.addEventListener("change", () => {
      catChoice[cb.dataset.cat] = cb.checked;
      saveChoice();
      updateCatSummary();
    });
  });
  document.getElementById("cat-panel").classList.remove("hidden");
  updateCatSummary();
}

// ---- Segurança: limpeza dos dados vindos da planilha ----
function cleanSku(v) { return String(v || "").replace(/[^A-Za-z0-9._-]/g, "").slice(0, 40); }
function cleanText(v) {
  return String(v || "").replace(/[\u0000-\u001F\u007F\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim();
}
function safeJson(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}
