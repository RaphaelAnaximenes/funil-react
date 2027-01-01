# Mini CRM solar

Funil, ficha do cliente, agenda e painel de uma empresa de energia solar fictícia. No horizonte há uma usina: cada contrato fechado instala as suas placas, e arrastar o sol muda a hora e a geração.

**[Abrir e usar](https://raphaelanaximenes.github.io/#crm)**

![Funil com cinco colunas de vidro sobre uma usina solar no fim da tarde](docs/tela.png)

Os clientes e os valores são inventados. Nada é enviado para fora do navegador.

## O que tem

- Funil com arrastar e soltar, também pelo teclado com `Alt` e as setas
- Usina que cresce com os contratos, com o sol como controle da hora
- Ficha do cliente, com a próxima etapa e horários livres para visita
- Agenda e painel com os números do funil
- Busca de cliente e de tela com `Ctrl K`

## Por dentro

- As regras ficam em [`src/dominio.ts`](src/dominio.ts), sem React. A tela só mostra e chama.
- O céu é calculado em [`src/ceu.ts`](src/ceu.ts): a hora define as cores, a posição do sol e quanto ele ilumina.
- A paisagem é um shader WebGL2, em [`src/cena.ts`](src/cena.ts): placas, sombras e reflexo saem da mesma conta. Só desenha quando algo muda. Sem WebGL2, fica o céu em degradê e os números continuam.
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

Não há servidor nem login. Os dados são de exemplo e servem para mostrar a interface. A geração em kW é uma conta ilustrativa: potência instalada vezes a altura do sol, menos 20% de perdas.

Desenvolvido com apoio de IA (Claude Code).
