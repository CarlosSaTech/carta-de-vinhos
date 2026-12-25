// Fluxo principal: ler o CSV, montar a carta a partir de modelo/ e baixar.

function showError(msg) {
  statusBox.classList.remove("hidden");
  statusBox.className = "rounded-2xl p-4 border border-rose-700/70 bg-rose-950/50 text-rose-200 text-sm";
  statusBox.innerHTML = `<p class="font-bold">Não foi possível ler a planilha</p><p class="text-xs mt-1">${msg || "Erro inesperado ao ler o arquivo."}</p>`;
}

// Lê a planilha e guarda todos os itens com estoque disponível (sem filtrar categoria)
async function loadCsv() {
  const csvFile = currentFile || (csvInput.files && csvInput.files[0]);
  if (!csvFile) {
    statusBox.classList.remove("hidden");
    statusBox.className = "rounded-2xl p-4 border border-amber-700/70 bg-amber-950/40 text-amber-200 text-sm";
    statusBox.innerHTML = "<p class=\"font-bold\">Faltou escolher a planilha</p><p class=\"text-xs mt-1\">Clique no quadrado acima e selecione o arquivo <strong>.CSV</strong> exportado do sistema.</p>";
    return false;
  }

  try {
    const csvText = await readCsvSmart(csvFile);
    const lines = csvText.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length < 2) {
      throw new Error("A planilha parece estar vazia.");
    }

    const sep = lines[0].includes(";") ? ";" : ",";
    const headers = splitCsvLine(lines[0], sep).map(h => h.toLowerCase());

    const idxSku = headers.findIndex(h => h.includes("sku") || h.includes("código") || h.includes("codigo"));
    const idxDesc = headers.findIndex(h => h.includes("descri") || h.includes("nome") || h.includes("produto"));
    const idxVenda = headers.findIndex(h => /pre[çc]o.*venda/.test(h));
    const idxPrice = idxVenda !== -1 ? idxVenda : headers.findIndex(h => /pre[çc]o/.test(h) && !h.includes("custo"));
    const idxStockAvail = headers.findIndex(h => h.includes("disponível") || h.includes("disponivel"));
    const idxStock = idxStockAvail !== -1 ? idxStockAvail : headers.findIndex(h => h.includes("estoque"));
    const idxStatus = headers.findIndex(h => h.includes("situação") || h.includes("situacao") || h.includes("status"));

    const maxCol = Math.max(idxSku, idxDesc, idxPrice, idxStock, idxStatus);
    if (idxSku === -1 || idxDesc === -1 || idxPrice === -1 || idxStock === -1) {
      throw new Error("Não encontrei as colunas esperadas (Código/SKU, Descrição, Preço e Estoque disponível). Confira se exportou o relatório certo.");
    }

    const items = [];
    let totalRows = 0;
    let hiddenRows = 0;

    for (let i = 1; i < lines.length; i++) {
      const cols = splitCsvLine(lines[i], sep);
      if (cols.length <= maxCol) continue;
      totalRows++;
      if (idxStatus !== -1 && cols[idxStatus] && cols[idxStatus].toLowerCase().trim() !== "ativo") {
        hiddenRows++;
        continue;
      }
      const stock = parseBrNumber(cols[idxStock]);
      if (stock < 1) {
        hiddenRows++;
        continue;
      }
      if (!cleanSku(cols[idxSku])) { hiddenRows++; continue; }
      const price = parseBrNumber(cols[idxPrice]);
      if (price <= 0) { hiddenRows++; continue; }
      const desc = cols[idxDesc];
      const { pais, tipo } = classifyItem(desc);
      items.push({
        sku: cleanSku(cols[idxSku]),
        nome: cleanText(cleanDisplayName(desc)),
        preco: Math.round(price * 100) / 100,
        pais,
        tipo,
        uvas: detectGrapes(desc)
      });
    }

    allItems = items;
    csvStats = { totalRows, hiddenRows };
    statusBox.classList.add("hidden");
    renderCategoryPanel();
    return true;
  } catch (err) {
    allItems = [];
    document.getElementById("cat-panel").classList.add("hidden");
    showError(err.message);
    return false;
  }
}

async function processCsvAndDownload(mode) {
  const wa = document.getElementById("wa-input").value.replace(/\D/g, "") || "5500000000000";

  if (!allItems.length) {
    const ok = await loadCsv();
    if (!ok) return;
  }

  const items = selectedItems();
  const hlList = hlActive();
  const hlRank = new Map(hlList.map((x, i) => [x.sku, i + 1]));
  const itemsOut = items.map(i => hlRank.has(i.sku) ? Object.assign({}, i, { d: hlRank.get(i.sku) }) : i);
  if (items.length === 0) {
    statusBox.classList.remove("hidden");
    statusBox.className = "rounded-2xl p-4 border border-amber-700/70 bg-amber-950/40 text-amber-200 text-sm";
    statusBox.innerHTML = "<p class=\"font-bold\">Nenhuma categoria marcada</p><p class=\"text-xs mt-1\">Marque pelo menos uma categoria para gerar a carta.</p>";
    return;
  }

  // Lê os arquivos do modelo (só funciona por um servidor, não com duplo clique)
  const ler = async (caminho) => {
    const resposta = await fetch(caminho);
    if (!resposta.ok) throw new Error("Não consegui abrir " + caminho);
    return resposta.text();
  };
  let pagina, estilos, tailwind, codigo, headers;
  try {
    [pagina, estilos, tailwind, codigo, headers] = await Promise.all(
      ["modelo/carta.html", "modelo/carta.css", "css/tailwind.css", "modelo/carta.js", "modelo/_headers"].map(ler));
  } catch (e) {
    showError("Não consegui ler a pasta modelo. Abra o projeto com um servidor local (veja o README).");
    return;
  }

  const local = wa.replace(/^55/, "");
  const waLabel = "(" + local.slice(0, 2) + ") " + local.slice(2, -4) + "-" + local.slice(-4);
  const trocas = {
    "__CSS__": tailwind + "\n" + estilos,
    "__UPDATED__": new Date().toLocaleDateString("pt-BR"),
    "__YEAR__": new Date().getFullYear(),
    "__TOTAL__": items.length,
    "__WHATSAPP__": wa,
    "__WHATSAPP_TEXTO__": waLabel,
    "__SCRIPT__": "const WHATSAPP_NUMBER = \"" + wa + "\";\nconst CATALOG_DATA = " + safeJson(itemsOut) + ";\n" + codigo
  };
  // Uma única passada: o conteúdo inserido não é substituído de novo
  const finalHtml = pagina.replace(/__[A-Z_]+?__/g, (marca) => marca in trocas ? trocas[marca] : marca);

  const d = new Date();
  const stamp = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const onlyHtml = mode === "html";
  const outName = onlyHtml ? "index.html" : "carta-site-" + stamp + ".zip";
  if (onlyHtml) {
    downloadBlob(new Blob([finalHtml], { type: "text/html;charset=utf-8" }), outName);
  } else {
    const enc = new TextEncoder();
    downloadBlob(makeZip([
      { name: "index.html", data: enc.encode(finalHtml) },
      { name: "_headers", data: enc.encode(headers) }
    ]), outName);
  }

  const hiddenByCat = allItems.length - items.length;
  const offCats = CATS.filter(c => allItems.some(i => i.tipo === c) && !isCatOn(c));
  statusBox.classList.remove("hidden");
  statusBox.className = "rounded-2xl p-4 border border-emerald-700/70 bg-emerald-950/40 text-stone-100 text-sm space-y-1.5";
  statusBox.innerHTML = `
    <p class="font-bold text-emerald-400 text-base">✓ Pronto! O arquivo ${outName} foi baixado.</p>
    <p class="text-xs text-stone-300">• Rótulos na carta: <strong class="text-white">${items.length}</strong></p>
    <p class="text-xs text-stone-300">• Sem estoque, sem preço ou inativos: <strong class="text-white">${csvStats.hiddenRows}</strong> (de ${csvStats.totalRows} linhas)</p>
    <p class="text-xs text-stone-300">• Ocultados pela categoria: <strong class="text-white">${hiddenByCat}</strong>${offCats.length ? " (" + offCats.join(", ") + ")" : ""}</p>
    ${hl.enabled ? `<p class="text-xs text-stone-300">• Sugestões da casa: <strong class="text-white">${hlList.length}</strong></p>` : ""}
    <p class="text-xs text-amber-300 pt-1 font-medium">${onlyHtml ? "Este arquivo é só para conferir. Para publicar, use o botão verde e envie o <strong>.zip</strong>." : "Agora é só enviar esse arquivo <strong>.zip</strong> na Cloudflare, <strong>sem descompactar</strong>."}</p>
  `;
}

const waInput = document.getElementById("wa-input");
try { waInput.value = localStorage.getItem("adega_whatsapp") || waInput.value; } catch (e) {}
waInput.addEventListener("change", () => { try { localStorage.setItem("adega_whatsapp", waInput.value); } catch (e) {} });

document.getElementById("generate-btn").addEventListener("click", () => processCsvAndDownload("zip"));
document.getElementById("preview-btn").addEventListener("click", () => processCsvAndDownload("html"));

// Botão de demonstração: busca a planilha fictícia do projeto e segue o fluxo normal
document.getElementById("example-btn").addEventListener("click", async () => {
  try {
    const resposta = await fetch("exemplos/produtos_exemplo.csv");
    if (!resposta.ok) throw new Error();
    const conteudo = await resposta.blob();
    handleSelectedFile(new File([conteudo], "produtos_exemplo.csv", { type: "text/csv" }));
  } catch (e) {
    showError("Não consegui abrir os dados de exemplo. Se estiver no seu computador, use um servidor local (veja o README).");
  }
});
