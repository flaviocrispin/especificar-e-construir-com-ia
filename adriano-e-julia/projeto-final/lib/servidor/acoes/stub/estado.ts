/**
 * STUB (tarefa 0.5): estado em memória dos stubs, reiniciado quando o servidor de desenvolvimento reinicia.
 * Não é um arquivo "use server": reiniciarEstadoStub não deve virar uma ação chamável pelo navegador.
 */
import "server-only";
import { CENARIO, type Cenario, type CotacaoStub } from "./dados";

// Guardado em globalThis porque o Next carrega este módulo mais de uma vez (páginas, rotas de API,
// recarga a quente); sem isso, cada cópia teria o seu próprio estado.
type Global = { __estadoStub?: { estado: Cenario; proximoId: number } };
const global = globalThis as Global;
global.__estadoStub ??= { estado: structuredClone(CENARIO), proximoId: 100 };

export function obterEstado(): Cenario {
  return global.__estadoStub!.estado;
}

export function novoId(prefixo: string): string {
  global.__estadoStub!.proximoId += 1;
  return `${prefixo}-${global.__estadoStub!.proximoId}`;
}

/**
 * Encerra, na leitura, as cotações cujo prazo passou (como o processarPendentes real, S5).
 * Vencedor no stub: menor total, depois a proposta mais antiga, depois o menor id. Sem motor.
 */
export function processarEncerramentosStub(): void {
  const agora = Date.now();
  for (const c of obterEstado().cotacoes) {
    if (c.status === "aberta" && Date.parse(c.prazo) <= agora) encerrar(c);
  }
}

function encerrar(c: CotacaoStub): void {
  const [vencedora] = [...c.propostas].sort(
    (a, b) => a.totalCentavos - b.totalCentavos
      || a.atualizadaEm.localeCompare(b.atualizadaEm)
      || a.fornecedorId.localeCompare(b.fornecedorId),
  );
  c.status = "encerrada";
  c.vencedorId = vencedora?.fornecedorId ?? null;
  c.avaliacao = null;
}

/** Só para testes: volta ao cenário original. */
export function reiniciarEstadoStub(): void {
  global.__estadoStub = { estado: structuredClone(CENARIO), proximoId: 100 };
}
