# Mini CRM solar

Funil, ficha do cliente, agenda e painel de uma empresa de energia solar fictícia. As telas são de vidro, sobre um céu que acompanha a hora do dia.

**[Abrir e usar](https://raphaelanaximenes.github.io/#crm)**

![Funil com cinco colunas de vidro sobre um pôr do sol](docs/tela.png)

Os clientes e os valores são inventados. Nada é enviado para fora do navegador.

## O que tem

- Funil com arrastar e soltar
- Ficha do cliente, que abre por cima do funil
- Agenda e painel com os números do funil
- Busca de cliente e de tela com `Ctrl K`

## Por dentro

- As regras ficam em [`src/dominio.ts`](src/dominio.ts), sem React. A tela só mostra e chama.
- O céu é calculado em [`src/ceu.ts`](src/ceu.ts): a hora define as cores, a posição do sol e o tema claro ou escuro.
- O vidro que entorta o fundo é um filtro SVG, em [`src/telas/Lente.tsx`](src/telas/Lente.tsx). Em navegador que não aceita, fica o vidro comum.

## Como rodar

Precisa do Node.js 24 ou mais novo.

```bash
npm install
npm run dev
npm test
```

React 19, TypeScript, Vite, Motion, dnd-kit e Vitest.

## Limites

Não há servidor nem login. Os dados são de exemplo e servem para mostrar a interface.

Desenvolvido com apoio de IA (Claude Code).
