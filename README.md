# Gerador de Carta de Vinhos

Ferramenta que transforma a planilha CSV de um sistema de estoque em um catálogo estático, com pedido pelo WhatsApp. Sem back-end e sem banco de dados.

> Os dados e a marca deste repositório são fictícios.

## Funcionalidades
- Importação de CSV (UTF-8 ou Windows-1252)
- Filtro por situação, estoque e preço
- Classificação automática por categoria, país e uva
- Padronização dos nomes dos produtos
- Sugestões da casa em destaque
- Carta responsiva com busca, filtros e sacola
- Geração de um `.zip` pronto para publicar na Cloudflare
- Escape de HTML e cabeçalhos de segurança (CSP)

## Como executar
A página lê arquivos da pasta `modelo/`, por isso precisa de um servidor local:

    python -m http.server 8000

Abra `http://localhost:8000` e clique em **Testar com dados de exemplo**.
No VS Code, a extensão **Live Server** faz o mesmo.

## Tecnologias
HTML, CSS (Tailwind já compilado) e JavaScript puro.

## Estrutura
Veja [docs/estrutura.md](docs/estrutura.md).
