// Tabelas fixas: país pelo código do produto e dicas de país.

const COUNTRY_MAP = {
  VAR: "Argentina", VCH: "Chile", VPO: "Portugal", VIT: "Itália",
  VBR: "Brasil", VES: "Espanha", VAU: "Austrália", VAM: "Estados Unidos",
  VUR: "Uruguai", VPT: "Portugal"
};
// Dicas de país quando a descrição não começa com o código do país
const COUNTRY_HINTS = [
  [/\bCHILENO\b|VALDIVIESO|TARAPACA/, "Chile"],
  [/\bARGENTINO\b/, "Argentina"],
  [/\bPORT\b|PORTUGU/, "Portugal"]
];
