// Decide a categoria de cada produto usando expressões regulares.

// Itens que não são vinho (vão para "Outros")
const NON_WINE_ANY = /\b(WHISKY|WHISKEY|VODKA|GIN|AZEITE|VINAGRE|MOLHO|TACA|LICOR|TOMATE|SACA[- ]?ROLHA|PORTA[- ]VINHO)\b/;
// Só valem no começo da descrição, para não pegar nomes de vinho
const NON_WINE_START = /^(AGUA|SUCO|XAROPE|PURE MONIN|RUM|TEQUILA|CONHAQUE|BRANDY|CACHACA|BOURBON|VERMOUTH|APEROL|CAMPARI|APERITIVO|SAQUE|GNOCCHI|MASSA|ARROZ|PASSATA|PANETONE|PANETTONE|PANETONNE|BISCOITO|CHOCOLATE|GELEIA|QUEIJO|CAFE|CHA|BOLO|TORRADA|AMENDOIM|AMENDOIN|PRINGLES|AZEITONAS?|BALDE|BAU|CAIXA|CHAMPANHEIRA|SACOLA|CESTA)\b|^ADEGA .*ITENS/;

function classifyItem(desc) {
  const plain = desc.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const code = plain.match(/\b(VAR|VCH|VPO|VIT|VBR|VES|VAU|VAM|VUR|VPT)\b/);
  let pais = code ? COUNTRY_MAP[code[1]] : null;
  if (!pais) {
    const hint = COUNTRY_HINTS.find(([re]) => re.test(plain));
    pais = hint ? hint[1] : "Importados / Diversos";
  }
  if (/\bKIT\b/.test(plain)) return { pais, tipo: "Kits" };
  if (NON_WINE_ANY.test(plain) || NON_WINE_START.test(plain)) return { pais: "Destilados & Outros", tipo: "Outros" };

  let tipo = "Tinto";
  if (/\b(ESPUMANTE|ESPUMATE|ESPUM|CAVA|BRUT|PROSECCO|FRISANTE|CHAMPAGNE|CHAMPANHE|CREMANT)(?![A-Z])|^ESP\b/.test(plain)) tipo = "Espumante";
  else if (/\b(ROSE|ROSADO|ROSATO|ROS|PINK)\b/.test(plain)) tipo = "Rosé";
  else if (/\b(BCO|BC\d*|BRANCO|BIANCO|BLANC|BLANCS|BRANCAS|WHITE|VINHO VERDE)\b/.test(plain)) tipo = "Branco";
  else if (/\b(TINTO|TTO|RED|MALBEC|CABERNET|CAB|MERLOT|SYRAH|SHIRAZ|TANNAT|TEMPRANILLO|PINOT NOIR|CARMENERE)\b/.test(plain)) tipo = "Tinto";
  else if (/\b(CHARDONN?AY|PINOT GRIGIO|RIESLING|ALBARINO|ALVARINHO|VIOGNIER|TORRONTES|SEMILLON|MOSCATO|VERMENTINO|VERDEJO|CHABLIS|RIVANER|TREBIANO|GEWU?R\w+|VERDE)\b/.test(plain)) tipo = "Branco";
  return { pais, tipo };
}
