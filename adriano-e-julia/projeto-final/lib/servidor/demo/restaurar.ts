/**
 * X1: recria o cenário fictício de demonstração (H17 e métrica de sucesso do PRD). Usado pelo script
 * `npm run demo:restaurar` e pelos testes. Usa a chave secreta e não importa nada do Next, para rodar no Node.
 *
 * Apaga só o que é do cenário: as cotações do comprador de demonstração (com itens, convites, propostas e
 * avaliações, em cascata) e os alertas das categorias de demonstração. Depois recria o histórico encerrado,
 * ainda sem vencedor nem análise: o motor decide vencedores e alertas na próxima leitura do painel
 * (processarPendentes), exatamente como acontece com cotações reais.
 *
 * O histórico é o mesmo do stub (lib/servidor/acoes/stub/dados.ts) e gera exatamente:
 * - R2: Alfa, Beta e Gama se revezando na vitória em 6 cotações seguidas;
 * - R1: Delta em 5 cotações, nunca vence, sempre 10% acima da Alfa;
 * - R3: três propostas de R$ 1.000,00, R$ 1.002,00 e R$ 1.004,00 (CV ≈ 0,16%).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { garantirUsuariosDemo } from "./usuarios.ts";

export const CATEGORIAS_DEMO = ["Parafusos e fixadores", "Chapas de aço"];

const DIA = 86_400_000;
const MINUTO = 60_000;

/** Cotação encerrada de um item, sem frete; preço unitário em centavos por fornecedor do cenário. */
type Historico = { titulo: string; categoria: 0 | 1; dias: number; quantidade: number; precos: Record<string, number> };

const GRUPO = ["alfa", "beta", "gama"];
const HISTORICO: Historico[] = [
  ...["alfa", "beta", "gama", "alfa", "beta", "gama"].map((vencedor, i): Historico => ({
    titulo: `Parafusos sextavados, lote ${i + 1}`, categoria: 0, dias: 60 - i * 5, quantidade: 1000,
    precos: Object.fromEntries(GRUPO.map((f) => [f, f === vencedor ? 100 : 103])),
  })),
  ...[0, 1, 2, 3, 4].map((i): Historico => ({
    titulo: `Arruelas lisas, lote ${i + 1}`, categoria: 0, dias: 28 - i * 4, quantidade: 1000, precos: { alfa: 100, delta: 110 },
  })),
  { titulo: "Chapas de aço 2 mm", categoria: 1, dias: 3, quantidade: 10, precos: { alfa: 10000, beta: 10020, gama: 10040 } },
];

/** Só o Supabase local roda sem confirmação; qualquer outro endereço é tratado como a nuvem. */
export function alvoLocal(url: string): boolean {
  try {
    return ["127.0.0.1", "localhost"].includes(new URL(url).hostname);
  } catch {
    return false;
  }
}

async function ok<T>(promessa: PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
  const { data, error } = await promessa;
  if (error) throw error;
  return data as T;
}

/** Devolve o id (uuid) de cada usuário do cenário, pela chave usada em USUARIOS_DEMO. */
export async function restaurarCenario(servico: SupabaseClient, senha: string, agora = Date.now()): Promise<Record<string, string>> {
  if (!senha || senha.length < 8) throw new Error("DEMO_SENHA precisa ter pelo menos 8 caracteres");
  const ids = await garantirUsuariosDemo(servico, senha);

  const categorias = await ok(servico.from("categorias").upsert(CATEGORIAS_DEMO.map((nome) => ({ nome })), { onConflict: "nome" }).select("id, nome"));
  const catId = CATEGORIAS_DEMO.map((nome) => categorias.find((c: { nome: string }) => c.nome === nome)!.id as string);

  // Apaga só o que pertence ao cenário.
  // Cotações antes dos alertas: se alguém processar no meio, não sobra alerta apontando para cotação apagada.
  await ok(servico.from("cotacoes").delete().eq("comprador_id", ids.comprador));
  await ok(servico.from("alertas").delete().in("categoria_id", catId));

  const cotacoes: object[] = [], itens: object[] = [], convites: object[] = [], propostas: object[] = [], precos: object[] = [];
  // O histórico nasce encerrado e já marcado como analisado, e só fica pendente de análise no fim, num único
  // comando. Assim, se alguém usar a demonstração (pública) no meio da restauração, nenhum fornecedor consegue
  // mandar proposta nele e processarPendentes não analisa uma cotação ainda sem propostas.
  const liberar: object[] = [];
  const marcada = new Date(agora).toISOString();

  for (const h of HISTORICO) {
    const cotacao = randomUUID(), item = randomUUID();
    const prazo = new Date(agora - h.dias * DIA).toISOString();
    const linha = {
      id: cotacao, comprador_id: ids.comprador, categoria_id: catId[h.categoria], titulo: h.titulo,
      criada_em: new Date(agora - (h.dias + 5) * DIA).toISOString(),
    };
    const encerrada = { ...linha, prazo, status: "encerrada", encerrada_em: prazo };
    cotacoes.push({ ...encerrada, analisada_em: marcada });
    liberar.push({ ...encerrada, analisada_em: null });
    itens.push({ id: item, cotacao_id: cotacao, ordem: 1, descricao: h.titulo, quantidade: h.quantidade });
    Object.entries(h.precos).forEach(([fornecedor, preco], ordem) => {
      const proposta = randomUUID();
      convites.push({ cotacao_id: cotacao, fornecedor_id: ids[fornecedor] });
      propostas.push({
        id: proposta, cotacao_id: cotacao, fornecedor_id: ids[fornecedor], frete_centavos: 0, total_centavos: preco * h.quantidade,
        atualizada_em: new Date(agora - h.dias * DIA - DIA + ordem * MINUTO).toISOString(),
      });
      precos.push({ proposta_id: proposta, item_id: item, preco_unitario_centavos: preco });
    });
  }

  // Cotação aberta para a demonstração ao vivo: prazo em 3 dias, uma proposta já enviada pela Beta.
  const aberta = randomUUID(), parafuso = randomUUID(), porca = randomUUID(), daBeta = randomUUID();
  cotacoes.push({
    id: aberta, comprador_id: ids.comprador, categoria_id: catId[0], titulo: "Reposição de fixadores para a linha 3",
    prazo: new Date(agora + 3 * DIA).toISOString(), criada_em: new Date(agora - DIA).toISOString(),
    // Num insert em lote, a coluna ausente vira null (não o default): status e encerrada_em vão explícitos.
    status: "aberta", encerrada_em: null, analisada_em: null,
  });
  itens.push(
    { id: parafuso, cotacao_id: aberta, ordem: 1, descricao: "Parafuso sextavado M8", quantidade: 100 },
    { id: porca, cotacao_id: aberta, ordem: 2, descricao: "Porca autotravante M8 (caixa)", quantidade: 20 },
  );
  for (const f of ["alfa", "beta", "gama", "delta"]) convites.push({ cotacao_id: aberta, fornecedor_id: ids[f] });
  propostas.push({
    id: daBeta, cotacao_id: aberta, fornecedor_id: ids.beta, frete_centavos: 5000,
    total_centavos: 100 * 1300 + 20 * 7900 + 5000, atualizada_em: new Date(agora - DIA).toISOString(),
  });
  precos.push(
    { proposta_id: daBeta, item_id: parafuso, preco_unitario_centavos: 1300 },
    { proposta_id: daBeta, item_id: porca, preco_unitario_centavos: 7900 },
  );

  await ok(servico.from("cotacoes").insert(cotacoes));
  await ok(servico.from("cotacao_itens").insert(itens));
  await ok(servico.from("convites").insert(convites));
  await ok(servico.from("propostas").insert(propostas));
  await ok(servico.from("proposta_itens").insert(precos));
  await ok(servico.from("cotacoes").upsert(liberar, { onConflict: "id" }));
  return ids;
}
