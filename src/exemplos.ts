import { diasUteis, iso, type Estado, type Etapa, type Evento, type Lead, type Pessoa } from './dominio'

/** Tudo aqui é inventado. As datas acompanham o dia em que a página abre. */
type Linha = [nome: string, cidade: string, imovel: Lead['imovel'], conta: number, origem: string, quem: Pessoa, etapa: Etapa, dias: number, nota: string]
const LINHAS: Linha[] = [
  ['Marcenaria Pau-Ferro', 'São Carlos', 'Comércio', 2350, 'Indicação', 'Lia', 'Negociação', 2, 'Pediu para comparar pagamento à vista e em 36 vezes.'],
  ['Sítio Três Marias', 'Bauru', 'Rural', 3900, 'Feira', 'Otto', 'Proposta', 9, 'A bomba de irrigação liga às 5h. Rever o horário de consumo.'],
  ['Teresa Quintela', 'Santos', 'Casa', 620, 'Site', 'Nina', 'Contato', 1, 'Telhado de barro, reformado no ano passado.'],
  ['Padaria Aurora', 'Araraquara', 'Comércio', 4800, 'Indicação', 'Lia', 'Visita técnica', 3, 'Forno elétrico novo chega no mês que vem.'],
  ['Caio Brandt', 'Ribeirão Preto', 'Casa', 890, 'Instagram', 'Otto', 'Contato', 8, 'Quer resposta por mensagem, não por ligação.'],
  ['Escola Girassol', 'Limeira', 'Comércio', 5400, 'Site', 'Nina', 'Proposta', 4, 'O conselho decide na quinta-feira.'],
  ['Fazenda Olho d’Água', 'Franca', 'Rural', 7200, 'Feira', 'Otto', 'Contratado', 5, 'Instalação em duas etapas, começando pelo galpão.'],
  ['Joana e Rui Prado', 'Campinas', 'Casa', 740, 'Indicação', 'Nina', 'Visita técnica', 11, 'Sombra de uma árvore no lado oeste.'],
  ['Academia Pulso', 'Jundiaí', 'Comércio', 3100, 'Instagram', 'Lia', 'Contratado', 14, 'Contrato assinado. Falta o parecer da concessionária.'],
  ['Pousada Maré Mansa', 'Ubatuba', 'Comércio', 4100, 'Site', 'Lia', 'Contato', 2, 'Estrutura precisa resistir à maresia.'],
  ['Davi Moreno', 'Sorocaba', 'Casa', 560, 'Site', 'Otto', 'Negociação', 6, 'Aguardando o banco liberar o crédito.'],
]

/** kWp de contratos antigos, que já saíram do funil. A semana atual começa em zero: só conta o que está no funil. */
export const SEMANAS_ANTIGAS = [18, 26, 21, 34, 29, 41, 38, 52, 45, 32, 63, 0]

/**
 * Lugar de cada cliente na usina, da frente para o fundo. É fixo, para as placas não trocarem de lugar.
 * Quem está perto de fechar fica na frente, onde a instalação aparece melhor.
 */
export const TERRENO = ['l8', 'l0', 'l10', 'l2', 'l4', 'l7', 'l6', 'l1', 'l9', 'l3', 'l5']

export function exemplos(agora: Date): Estado {
  const ha = (dias: number, horas = 0) => new Date(agora.getTime() - dias * 86_400_000 - horas * 3_600_000).toISOString()
  const leads = LINHAS.map(([nome, cidade, imovel, contaMensal, origem, responsavel, etapa, dias, nota], i): Lead => {
    const eventos: Evento[] = [
      { id: `${i}a`, quando: ha(dias), tipo: 'nota', texto: nota },
      { id: `${i}b`, quando: ha(dias, 2), tipo: 'etapa', texto: `Entrou em ${etapa}` },
      { id: `${i}c`, quando: ha(dias + 6), tipo: 'nota', texto: `Chegou por: ${origem}` },
    ]
    return { id: `l${i}`, nome, cidade, imovel, contaMensal, origem, responsavel, etapa, mudouEm: ha(dias), eventos }
  })
  const [, d1, d2, d3] = diasUteis(agora) as [Date, Date, Date, Date]
  const as = (d: Date, h: number) => iso(new Date(d.getFullYear(), d.getMonth(), d.getDate(), h))
  return {
    leads,
    visitas: [
      { id: 'v1', leadId: 'l3', inicio: as(d1, 9) },
      { id: 'v2', leadId: 'l7', inicio: as(d1, 14) },
      { id: 'v3', leadId: 'l0', inicio: as(d2, 10) },
      { id: 'v4', leadId: 'l1', inicio: as(d3, 8) },
    ],
  }
}
