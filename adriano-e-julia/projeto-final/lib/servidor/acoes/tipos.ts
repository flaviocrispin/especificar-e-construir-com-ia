/**
 * Tipos das Server Actions, exatamente como em docs/contrato-acoes.md (v1).
 * Fica separado das ações porque um arquivo "use server" só pode exportar funções assíncronas.
 * O frontend importa daqui os tipos; as funções vêm de sessao.ts, demo.ts, comprador.ts,
 * fornecedor.ts e compliance.ts.
 */

export type Resultado<T> =
  | { ok: true; dados: T }
  | { ok: false; erros: Record<string, string>; mensagem?: string };

export type Papel = "comprador" | "fornecedor" | "compliance";
export type StatusCotacao = "aberta" | "encerrada";
export type Regra = "R1" | "R2" | "R3";
export type StatusAlerta = "novo" | "em_analise" | "descartado" | "procedente";

/** Datas trafegam como string ISO 8601 em UTC; dinheiro, sempre em centavos inteiros. */
export type DataIso = string;

export type Sessao = { id: string; papel: Papel; nome: string };
export type FornecedorResumo = { id: string; razaoSocial: string };
export type Item = { id: string; descricao: string; quantidade: number };
export type PrecoItem = { itemId: string; precoUnitarioCentavos: number };

// Sessão e cadastro (H1, H2)
export type EntradaCadastro = { email: string; senha: string; razaoSocial: string; cnpj: string };
export type EntradaEntrar = { email: string; senha: string };

// Acesso de demonstração (H17)
export type AcessoDemo = { id: string; rotulo: string; papel: Papel };

// Comprador (H3, H4, H9, H16)
export type Categoria = { id: string; nome: string };
export type EntradaCriarCotacao = {
  titulo: string;
  categoriaId: string;
  prazo: DataIso;
  itens: { descricao: string; quantidade: number }[];
  fornecedorIds: string[];
};
export type CotacaoResumoComprador = {
  id: string;
  titulo: string;
  categoria: string;
  prazo: DataIso;
  status: StatusCotacao;
  qtdPropostas: number;
};
type CotacaoBase = { id: string; titulo: string; categoria: string; prazo: DataIso; itens: Item[] };
export type PropostaVistaPeloComprador = {
  fornecedor: FornecedorResumo;
  totalCentavos: number;
  freteCentavos: number;
  precos: PrecoItem[];
};
export type CotacaoDoComprador =
  | (CotacaoBase & { status: "aberta"; qtdPropostas: number })
  | (CotacaoBase & {
      status: "encerrada";
      propostas: PropostaVistaPeloComprador[];
      vencedorId: string | null;
      avaliacao: number | null;
    });
export type EntradaAvaliar = { cotacaoId: string; nota: number };

// Fornecedor (H5 a H8)
export type Convite = {
  cotacaoId: string;
  titulo: string;
  prazo: DataIso;
  status: StatusCotacao;
  propostaEnviada: boolean;
  /** O mesmo `resultado` de obterCotacaoFornecedor: só da própria proposta, nunca dados dos concorrentes (H8). */
  resultado: "venceu" | "nao_venceu" | null;
};
export type MinhaProposta = {
  precos: PrecoItem[];
  freteCentavos: number;
  totalCentavos: number;
  atualizadaEm: DataIso;
};
export type CotacaoDoFornecedor = {
  titulo: string;
  prazo: DataIso;
  status: StatusCotacao;
  itens: Item[];
  minhaProposta: MinhaProposta | null;
  resultado: "venceu" | "nao_venceu" | null;
};
export type EntradaSalvarProposta = { cotacaoId: string; precos: PrecoItem[]; freteCentavos: number };
export type PropostaSalva = { totalCentavos: number; atualizadaEm: DataIso };

// Compliance (H14, H15)
export type FiltroAlertas = { status?: StatusAlerta; regra?: Regra };
export type AlertaResumo = {
  id: string;
  regra: Regra;
  categoria: string;
  fornecedores: FornecedorResumo[];
  cotacoes: { id: string; titulo: string }[];
  status: StatusAlerta;
  criadoEm: DataIso;
};
/** Mesmas chaves e valores que o motor devolve (docs/contrato-motor.md). */
export type Evidencias = Record<string, string | number | string[]>;
export type RegistroHistorico = {
  de: StatusAlerta;
  para: StatusAlerta;
  justificativa: string | null;
  autor: string;
  em: DataIso;
};
export type AlertaDetalhe = {
  alerta: AlertaResumo;
  evidencias: Evidencias;
  cotacoes: { id: string; titulo: string; propostas: { fornecedor: FornecedorResumo; totalCentavos: number }[] }[];
  historico: RegistroHistorico[];
};
export type EntradaMudarStatus = { alertaId: string; para: StatusAlerta; justificativa?: string };
