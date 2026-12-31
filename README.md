# Funil em React

Quadro simples de oportunidades: arraste o cartão entre as etapas, busque com **Ctrl+K** e veja o que está parado há 7 dias ou mais.

![Quadro com quatro etapas e cartões fictícios](docs/tela.png)

É um exemplo de estudo, com empresas fictícias. Os dados ficam só no navegador.

## Como rodar

```bash
npm install
npm run dev
npm test
```

## Onde olhar

- [`src/funil.ts`](src/funil.ts): regras puras (mover, buscar, contar dias parados).
- [`src/App.tsx`](src/App.tsx): a tela. O seletor de etapa em cada cartão faz o mesmo que arrastar, para quem usa teclado ou celular.
- [`src/funil.test.tsx`](src/funil.test.tsx): testes das regras e da tela.

React, TypeScript, Vite e Vitest. Desenvolvido com apoio de IA (Claude Code).
