/**
 * STUB (tarefa 0.5): cenário fictício usado pelos stubs das Server Actions.
 * Empresas, pessoas, CNPJs, e-mails (domínio reservado exemplo.test) e preços são inventados.
 * O cenário real do banco é a tarefa X1; este aqui só precisa ser coerente com as regras R1, R2 e R3.
 */
import "server-only";
import type { Evidencias, Papel, Regra, StatusAlerta, StatusCotacao } from "../tipos";

export type UsuarioStub = { id: string; nome: string; email: string; papel: Papel; fornecedorId?: string };
export type FornecedorStub = { id: string; razaoSocial: string; cnpj: string };
export type PropostaStub = {
  fornecedorId: string;
  precos: { itemId: string; precoUnitarioCentavos: number }[];
  freteCentavos: number;
  totalCentavos: number;
  atualizadaEm: string;
};
export type CotacaoStub = {
  id: string;
  titulo: string;
  categoriaId: string;
  compradorId: string;
  prazo: string;
  status: StatusCotacao;
  itens: { id: string; descricao: string; quantidade: number }[];
  convidados: string[];
  propostas: PropostaStub[];
  vencedorId: string | null;
  avaliacao: number | null;
};
export type AlertaStub = {
  id: string;
  regra: Regra;
  categoriaId: string;
  fornecedores: string[];
  cotacoes: string[];
  evidencias: Evidencias;
  status: StatusAlerta;
  criadoEm: string;
  historico: { de: StatusAlerta; para: StatusAlerta; justificativa: string | null; autor: string; em: string }[];
};

const DIA = 86_400_000;
const agora = Date.now();
const diasAtras = (n: number) => new Date(agora - n * DIA).toISOString();

const fornecedores: FornecedorStub[] = [
  { id: "f-1", razaoSocial: "Alfa Fixadores Ltda", cnpj: "90.741.238/0001-60" },
  { id: "f-2", razaoSocial: "Beta Metais Ltda", cnpj: "90.741.256/0001-42" },
  { id: "f-3", razaoSocial: "Gama Ferragens Ltda", cnpj: "90.741.274/0001-24" },
  { id: "f-4", razaoSocial: "Delta Suprimentos Ltda", cnpj: "90.741.292/0001-06" },
];

const usuarios: UsuarioStub[] = [
  { id: "u-comprador", nome: "Rafael Lima", email: "rafael.lima@exemplo.test", papel: "comprador" },
  { id: "u-compliance", nome: "Marina Souza", email: "marina.souza@exemplo.test", papel: "compliance" },
  ...fornecedores.map((f, i) => ({
    id: `u-f${i + 1}`,
    nome: f.razaoSocial,
    email: `contato.${f.razaoSocial.split(" ")[0].toLowerCase()}@exemplo.test`,
    papel: "fornecedor" as const,
    fornecedorId: f.id,
  })),
];

/** Cotação encerrada de 1 item, sem frete, com preço unitário (em centavos) por fornecedor. */
function encerrada(
  id: string, titulo: string, categoriaId: string, dias: number, precos: Record<string, number>, quantidade = 1000,
): CotacaoStub {
  const itemId = `${id}-i1`;
  const propostas = Object.entries(precos).map(([fornecedorId, preco], ordem) => ({
    fornecedorId,
    precos: [{ itemId, precoUnitarioCentavos: preco }],
    freteCentavos: 0,
    totalCentavos: preco * quantidade,
    atualizadaEm: new Date(agora - dias * DIA - DIA + ordem * 60_000).toISOString(),
  }));
  const vencedor = [...propostas].sort((a, b) => a.totalCentavos - b.totalCentavos)[0];
  return {
    id, titulo, categoriaId, compradorId: "u-comprador", prazo: diasAtras(dias), status: "encerrada",
    itens: [{ id: itemId, descricao: titulo, quantidade }],
    convidados: Object.keys(precos), propostas, vencedorId: vencedor.fornecedorId, avaliacao: 4,
  };
}

// R2: grupo Alfa, Beta e Gama se revezando na vitória em 6 cotações seguidas.
const rodizio = ["f-1", "f-2", "f-3", "f-1", "f-2", "f-3"].map((vencedor, i) =>
  encerrada(`c-0${i + 1}`, `Parafusos sextavados, lote ${i + 1}`, "cat-1", 60 - i * 5,
    Object.fromEntries(["f-1", "f-2", "f-3"].map((f) => [f, f === vencedor ? 100 : 103]))),
);
// R1: Delta participa de 5 cotações, nunca vence e fica sempre 10% acima da Alfa.
const cobertura = [7, 8, 9, 10, 11].map((n, i) =>
  encerrada(`c-${String(n).padStart(2, "0")}`, `Arruelas lisas, lote ${i + 1}`, "cat-1", 28 - i * 4, { "f-1": 100, "f-4": 110 }),
);
// R3: três propostas com totais 100.000, 100.200 e 100.400 centavos (CV ≈ 0,00163).
const precosProximos = {
  ...encerrada("c-12", "Chapas de aço 2 mm", "cat-2", 3, { "f-1": 10000, "f-2": 10020, "f-3": 10040 }, 10),
  avaliacao: null, // a única encerrada ainda sem avaliação (F8)
};

const cotacaoAberta: CotacaoStub = {
  id: "c-20",
  titulo: "Reposição de fixadores para a linha 3",
  categoriaId: "cat-1",
  compradorId: "u-comprador",
  prazo: new Date(agora + 3 * DIA).toISOString(),
  status: "aberta",
  itens: [
    { id: "c-20-i1", descricao: "Parafuso sextavado M8", quantidade: 100 },
    { id: "c-20-i2", descricao: "Porca autotravante M8 (caixa)", quantidade: 20 },
  ],
  convidados: ["f-1", "f-2", "f-3", "f-4"],
  propostas: [
    {
      fornecedorId: "f-2",
      precos: [{ itemId: "c-20-i1", precoUnitarioCentavos: 1300 }, { itemId: "c-20-i2", precoUnitarioCentavos: 7900 }],
      freteCentavos: 5000,
      totalCentavos: 100 * 1300 + 20 * 7900 + 5000,
      atualizadaEm: diasAtras(1),
    },
  ],
  vencedorId: null,
  avaliacao: null,
};

const alertas: AlertaStub[] = [
  {
    id: "a-1", regra: "R1", categoriaId: "cat-1", fornecedores: ["f-4"], cotacoes: cobertura.map((c) => c.id),
    evidencias: {
      participacoes: 5, na_faixa: 5, diferenca_media_na_faixa: "0.1000",
      min_participacoes: 5, proporcao_minima: "0.80", faixa_min: "0.05", faixa_max: "0.20",
    },
    status: "novo", criadoEm: diasAtras(12), historico: [],
  },
  {
    id: "a-2", regra: "R2", categoriaId: "cat-1", fornecedores: ["f-1", "f-2", "f-3"], cotacoes: rodizio.map((c) => c.id),
    evidencias: {
      tamanho_sequencia: 6, vencedores: rodizio.map((c) => c.vencedorId!), min_cotacoes: 6, min_fornecedores: 3,
    },
    status: "novo", criadoEm: diasAtras(35), historico: [],
  },
  {
    id: "a-3", regra: "R3", categoriaId: "cat-2", fornecedores: ["f-1", "f-2", "f-3"], cotacoes: ["c-12"],
    evidencias: { cv: "0.001630", n_propostas: 3, limite_cv: "0.01", min_propostas: 3 },
    status: "novo", criadoEm: diasAtras(3), historico: [],
  },
];

export const CENARIO = {
  usuarios,
  fornecedores,
  categorias: [
    { id: "cat-1", nome: "Parafusos e fixadores" },
    { id: "cat-2", nome: "Chapas de aço" },
  ],
  cotacoes: [...rodizio, ...cobertura, precosProximos, cotacaoAberta],
  alertas,
  /** Encerrada, com vencedor e sem avaliação: usada para testar a avaliação (H16). */
  cotacaoParaAvaliar: precosProximos.id,
  cotacaoAberta,
};

export type Cenario = typeof CENARIO;
