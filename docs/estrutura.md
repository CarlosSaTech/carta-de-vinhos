# Estrutura do projeto

## Pastas
| Caminho | Função |
|---|---|
| `index.html` | Tela do atualizador |
| `js/dados.js` | Tabelas fixas de país |
| `js/csv.js` | Leitura da planilha |
| `js/classificacao.js` | Categoria de cada produto |
| `js/nomes.js` | Padronização de nomes e uvas |
| `js/categorias.js` | Estado da tela e caixinhas |
| `js/zip.js` | Criação do arquivo .zip |
| `js/destaques.js` | Sugestões da casa |
| `js/app.js` | Fluxo principal |
| `modelo/` | HTML, CSS e JS da carta que o cliente vê |

## Caminho dos dados
1. O usuário escolhe o CSV.
2. `loadCsv` (app.js) separa as colunas e descarta inativos, sem estoque e sem preço.
3. Cada produto passa por `classifyItem`, `cleanDisplayName` e `detectGrapes`.
4. O usuário escolhe categorias e destaques.
5. `processCsvAndDownload` junta o modelo com os dados e gera o `.zip`.
6. No navegador do cliente, `modelo/carta.js` desenha os cartões.

## Ordem sugerida de estudo
1. `js/csv.js`: texto, laços e listas
2. `js/classificacao.js`: condicionais e expressões regulares
3. `modelo/carta.js`: DOM, eventos e filtros
4. `js/app.js`: `async`, `await` e `fetch`
5. `js/zip.js`: bytes (o mais avançado)

A ordem das tags `<script>` no `index.html` importa: os arquivos compartilham o mesmo escopo.
