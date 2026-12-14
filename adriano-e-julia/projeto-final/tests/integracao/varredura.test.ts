/** Regressões da varredura de bugs de 2026-12-14 (banco e ações reais). */
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("./cookies")).modulo);

import { pote } from "./cookies";
import { criarCategoria, criarCotacaoDireta, criarPropostaDireta, criarUsuario, emDias, encerrarDireto, entrarComo, servico, vencerPrazo, type Usuario } from "./apoio";
import { sair } from "@/lib/servidor/acoes/sessao";

let comprador: Usuario, alfa: Usuario, beta: Usuario;

beforeAll(async () => {
  [comprador, alfa, beta] = await Promise.all([
    criarUsuario("comprador"), criarUsuario("fornecedor"), criarUsuario("fornecedor"),
  ]);
});
afterEach(() => pote.clear());

describe("sessão", () => {
  it("sair encerra só a sessão deste navegador: outro acesso à mesma conta (demonstração compartilhada) continua", async () => {
    await entrarComo(comprador);
    expect((await sair()).ok).toBe(true);
    const { error } = await comprador.cliente.auth.refreshSession();
    expect(error).toBeNull();
  });
});

describe("encerramento concorrente", () => {
  it("resultado do motor calculado sobre um histórico mais antigo é descartado, sem marcar nada como analisado", async () => {
    const categoriaId = await criarCategoria();
    const velha = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id], categoriaId });
    await criarPropostaDireta(velha, alfa.id, 1000);
    await encerrarDireto(velha.id, null);
    const { data: historico } = await servico().rpc("historico_categoria", { p_categoria: categoriaId });

    // Outra cotação encerra na mesma categoria depois que o histórico foi lido.
    const nova = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id], categoriaId });
    await criarPropostaDireta(nova, beta.id, 2000);
    await encerrarDireto(nova.id, null);

    const { error } = await servico().rpc("aplicar_resultado_motor", {
      p_categoria: categoriaId, p_resultado: { versao: 1, vencedores: { [velha.id]: alfa.id }, alertas: [] },
      p_cotacoes: [velha.id], p_historico: historico,
    });
    expect(error).toBeNull();
    const { data } = await servico().from("cotacoes").select("vencedor_id, analisada_em").eq("id", velha.id).single();
    expect(data).toEqual({ vencedor_id: null, analisada_em: null });
  });

  it("o encerramento usa o relógio do banco (encerrar_vencidas), só pela chave secreta", async () => {
    const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id] });
    await vencerPrazo(cot.id);
    const { error: negado } = await comprador.cliente.rpc("encerrar_vencidas");
    expect(negado?.code).toBe("42501");
    const { data, error } = await servico().rpc("encerrar_vencidas");
    expect(error).toBeNull();
    expect(data as string[]).toContain(cot.id);
    const { data: linha } = await servico().from("cotacoes").select("status, prazo, encerrada_em").eq("id", cot.id).single();
    expect(linha!.status).toBe("encerrada");
    expect(Date.parse(linha!.encerrada_em)).toBe(Date.parse(linha!.prazo)); // encerrada_em é o prazo (14/12/2026)
  });

  it("cotações vencidas encerradas na mesma leitura guardam cada uma o seu prazo, e o histórico segue essa ordem", async () => {
    const categoriaId = await criarCategoria();
    const prazos = [3, 2].map((dias) => new Date(Date.now() - dias * 86_400_000).toISOString());
    const ids: string[] = [];
    for (const prazo of prazos) {
      const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id], categoriaId });
      await criarPropostaDireta(cot, alfa.id, 1000);
      const { error } = await servico().from("cotacoes").update({ prazo }).eq("id", cot.id);
      expect(error).toBeNull();
      ids.push(cot.id);
    }
    expect((await servico().rpc("encerrar_vencidas")).error).toBeNull();

    const { data: linhas } = await servico().from("cotacoes").select("id, encerrada_em").in("id", ids);
    for (const [i, id] of ids.entries()) {
      expect(Date.parse(linhas!.find((l) => l.id === id)!.encerrada_em)).toBe(Date.parse(prazos[i]));
    }
    const { data: historico } = await servico().rpc("historico_categoria", { p_categoria: categoriaId });
    expect((historico as { cotacoes: { id: string }[] }).cotacoes.map((c) => c.id)).toEqual(ids);
  });
});

describe("funções do banco", () => {
  it("salvar_proposta com o mesmo item repetido: preco_invalido, não um erro cru do Postgres", async () => {
    const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id] });
    const item = cot.itens[0].id;
    const { error } = await alfa.cliente.rpc("salvar_proposta", {
      p_cotacao: cot.id, p_precos: [{ item_id: item, preco: 100 }, { item_id: item, preco: 200 }], p_frete: 0,
    });
    expect(error?.message).toBe("preco_invalido");
  });

  it("criar_cotacao só conta como convidado quem tem papel de fornecedor", async () => {
    const ex = await criarUsuario("fornecedor");
    await servico().from("perfis").update({ papel: "compliance" }).eq("id", ex.id); // tinha linha em fornecedores
    const categoria = await criarCategoria();
    const { error } = await comprador.cliente.rpc("criar_cotacao", {
      p_titulo: "Teste", p_categoria: categoria, p_prazo: emDias(2),
      p_itens: [{ descricao: "x", quantidade: 1 }], p_fornecedores: [alfa.id, ex.id],
    });
    expect(error?.message).toBe("convidados_insuficientes");
  });

  it("quantidade acima de 2^53 − 1 é recusada pelo banco", async () => {
    const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id] });
    const { error } = await servico().from("cotacao_itens")
      .insert({ cotacao_id: cot.id, ordem: 2, descricao: "enorme", quantidade: "9007199254740992" });
    expect(error?.code).toBe("23514");
  });

  it("anon e authenticated não têm acesso a nenhuma sequência", () => {
    // Consulta o catálogo do banco local pela CLI (o setup já garante que o alvo é local).
    const saida = execFileSync("npx", ["supabase", "db", "query", "--local", "-o", "json",
      "select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'S' "
      + "and n.nspname = 'public' and (has_sequence_privilege('anon', c.oid, 'USAGE,SELECT,UPDATE') "
      + "or has_sequence_privilege('authenticated', c.oid, 'USAGE,SELECT,UPDATE'))"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    expect(JSON.parse(saida).rows).toEqual([]);
  });
});

describe("R1 por categoria (decisão de 14/12/2026)", () => {
  /** Encerra uma cotação na categoria e aplica um R1 do alfa com o fingerprint dado, como o encerramento faz. */
  async function aplicarR1(categoriaId: string, fingerprint: string) {
    const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id], categoriaId });
    await criarPropostaDireta(cot, alfa.id, 1100);
    await criarPropostaDireta(cot, beta.id, 1000);
    await encerrarDireto(cot.id, null);
    const { data: historico } = await servico().rpc("historico_categoria", { p_categoria: categoriaId });
    const alerta = { regra: "R1", fingerprint, fornecedores: [alfa.id], cotacoes: [cot.id], evidencias: { categoria: categoriaId } };
    const { error } = await servico().rpc("aplicar_resultado_motor", {
      p_categoria: categoriaId, p_resultado: { versao: 1, vencedores: { [cot.id]: beta.id }, alertas: [alerta] },
      p_cotacoes: [cot.id], p_historico: historico,
    });
    expect(error).toBeNull();
    return cot.id;
  }

  it("o mesmo fornecedor de cobertura em duas categorias gera um alerta em cada uma, sem mexer na triagem da outra", async () => {
    const fingerprint = `r1-${randomUUID()}`; // o motor gera o mesmo fingerprint R1 nas duas categorias
    const [catA, catB] = await Promise.all([criarCategoria(), criarCategoria()]);

    const cotA = await aplicarR1(catA, fingerprint);
    await servico().from("alertas").update({ status: "em_analise" }).eq("fingerprint", fingerprint);
    const cotB = await aplicarR1(catB, fingerprint);

    const { data } = await servico().from("alertas").select("categoria_id, cotacoes, status").eq("fingerprint", fingerprint);
    expect(data).toHaveLength(2);
    expect(data!.find((a) => a.categoria_id === catA)).toEqual({ categoria_id: catA, cotacoes: [cotA], status: "em_analise" });
    expect(data!.find((a) => a.categoria_id === catB)).toEqual({ categoria_id: catB, cotacoes: [cotB], status: "novo" });
  });
});
