/**
 * S5 (H9, H13): encerramento "sob leitura" e idempotente (docs/design.md, "Fluxo de encerramento").
 * É o único lugar do app que usa a chave secreta, porque precisa ler o histórico inteiro da categoria.
 *
 * 1. Numa única ida ao banco (pendentes_para_analise), encerra as cotações vencidas pelo relógio do banco e
 *    devolve todas as encerradas ainda não analisadas.
 * 2. Para cada categoria com pendentes, monta o histórico (historico_categoria)
 *    e chama o motor.
 * 3. Grava vencedores e alertas numa transação (aplicar_resultado_motor), sem trocar vencedor já decidido nem o
 *    status de triagem, e marca as cotações como analisadas.
 * Se o motor falhar, a cotação continua pendente de análise e a próxima leitura tenta de novo. A falha nunca
 * derruba a tela de quem está lendo.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { cache } from "react";
import { chamarMotor, type RequisicaoMotor } from "./motor";
import { registrar } from "./real/comum";
import { clienteServico } from "./supabase";

/**
 * Roda uma vez por requisição: se uma tela chama várias leituras, só a primeira paga o encerramento. Fora de
 * uma renderização (testes, Server Action isolada), o `cache` do React não memoriza e cada chamada roda de novo.
 */
export const processarPendentes = cache(async function processarPendentes(): Promise<void> {
  const correlationId = randomUUID();
  const inicio = Date.now();
  try {
    const servico = clienteServico();
    // Encerra pelo relógio do banco, o mesmo que salvar_proposta usa para recusar proposta fora do prazo.
    const { data, error: e1 } = await servico.rpc("pendentes_para_analise");
    if (e1) throw e1;
    const pendentes = data as { id: string; categoria_id: string }[];
    const porCategoria = new Map<string, string[]>();
    for (const c of pendentes) porCategoria.set(c.categoria_id, [...(porCategoria.get(c.categoria_id) ?? []), c.id]);

    // Categorias em paralelo: com o motor lento, a leitura espera um único timeout, não um por categoria.
    await Promise.allSettled([...porCategoria].map(async ([categoria, ids]) => {
      try {
        const { data: requisicao, error: e3 } = await servico.rpc("historico_categoria", { p_categoria: categoria });
        if (e3) throw e3;
        const resposta = await chamarMotor(requisicao as RequisicaoMotor, correlationId);
        // O histórico vai junto: se outra leitura encerrou mais cotações nesse meio-tempo, o banco descarta este
        // resultado e quem leu o histórico novo grava.
        const { error: e4 } = await servico.rpc("aplicar_resultado_motor", {
          p_categoria: categoria, p_resultado: resposta, p_cotacoes: ids, p_historico: requisicao,
        });
        if (e4) throw e4;
        registrar("categoria_analisada", {
          correlation_id: correlationId, categoria_id: categoria, n_pendentes: ids.length, n_alertas: resposta.alertas.length,
        });
      } catch (erro) {
        registrar("analise_falhou", { correlation_id: correlationId, categoria_id: categoria, erro: motivo(erro) });
      }
    }));
    if (porCategoria.size) {
      registrar("encerramento", {
        correlation_id: correlationId, n_pendentes: pendentes.length, n_categorias: porCategoria.size, duracao_ms: Date.now() - inicio,
      });
    }
  } catch (erro) {
    registrar("encerramento_falhou", { correlation_id: correlationId, erro: motivo(erro) });
  }
});

/** Código do erro do Postgres, ou a mensagem dos erros do próprio app (que não carregam dados do usuário). */
function motivo(erro: unknown): string {
  const e = erro as { code?: string; message?: string };
  return e?.code ?? e?.message ?? String(erro);
}
