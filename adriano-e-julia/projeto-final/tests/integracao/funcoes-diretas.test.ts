/**
 * TD-18: cada função `security definer` confere o papel por dentro. Aqui o usuário errado chama o banco
 * direto pela API, sem passar pelas ações do servidor.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { anonimo, criarCategoria, criarCotacaoDireta, criarPropostaDireta, criarUsuario, emDias, encerrarDireto, servico, type Usuario } from "./apoio";

let comprador: Usuario, outro: Usuario, compliance: Usuario, alfa: Usuario, beta: Usuario;

beforeAll(async () => {
  [comprador, outro, compliance, alfa, beta] = await Promise.all([
    criarUsuario("comprador"), criarUsuario("comprador"), criarUsuario("compliance"), criarUsuario("fornecedor"), criarUsuario("fornecedor"),
  ]);
});

describe("chamadas diretas ao banco com o papel errado", () => {
  it("criar_cotacao: fornecedor, compliance e visitante são recusados", async () => {
    const categoria = await criarCategoria();
    const args = {
      p_titulo: "Tentativa", p_categoria: categoria, p_prazo: emDias(2),
      p_itens: [{ descricao: "x", quantidade: 1 }], p_fornecedores: [alfa.id, beta.id],
    };
    for (const cliente of [alfa.cliente, compliance.cliente, anonimo()]) {
      const { error } = await cliente.rpc("criar_cotacao", args);
      expect(error).not.toBeNull();
    }
    const { data } = await servico().from("cotacoes").select("id").eq("categoria_id", categoria);
    expect(data).toEqual([]);
  });

  it("mudar_status_alerta: comprador, fornecedor e visitante são recusados e nada muda", async () => {
    const categoria = await criarCategoria();
    const { data: alerta } = await servico().from("alertas").insert({
      regra: "R3", categoria_id: categoria, fornecedores: [alfa.id], cotacoes: [], evidencias: {}, fingerprint: crypto.randomUUID(),
    }).select("id").single();
    for (const cliente of [comprador.cliente, alfa.cliente, anonimo()]) {
      const { error } = await cliente.rpc("mudar_status_alerta", { p_alerta: alerta!.id, p_para: "em_analise", p_justificativa: null });
      expect(error).not.toBeNull();
    }
    const { data } = await servico().from("alertas").select("status").eq("id", alerta!.id).single();
    expect(data!.status).toBe("novo");
  });

  it("qtd_propostas: outro comprador não descobre quantas propostas a cotação recebeu", async () => {
    const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id] });
    await criarPropostaDireta(cot, alfa.id, 1000);
    const { data: meu } = await comprador.cliente.rpc("qtd_propostas", { p_cotacoes: [cot.id] });
    expect(meu).toEqual([{ cotacao_id: cot.id, qtd: 1 }]);
    for (const cliente of [outro.cliente, alfa.cliente]) {
      const { data } = await cliente.rpc("qtd_propostas", { p_cotacoes: [cot.id] });
      expect(data ?? []).toEqual([]);
    }
  });

  it("historico_categoria e aplicar_resultado_motor: só a chave secreta executa", async () => {
    const categoria = await criarCategoria();
    for (const cliente of [comprador.cliente, compliance.cliente, alfa.cliente, anonimo()]) {
      const { error: e1 } = await cliente.rpc("historico_categoria", { p_categoria: categoria });
      expect(e1?.code).toBe("42501");
      const { error: e2 } = await cliente.rpc("aplicar_resultado_motor", {
        p_categoria: categoria, p_resultado: { versao: 1, vencedores: {}, alertas: [] }, p_cotacoes: [],
        p_historico: { versao: 1, cotacoes: [] },
      });
      expect(e2?.code).toBe("42501");
    }
  });
});

describe("aplicar_resultado_motor", () => {
  it("ignora vencedor que não enviou proposta na cotação", async () => {
    const categoriaId = await criarCategoria();
    const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id], categoriaId });
    await criarPropostaDireta(cot, alfa.id, 1000);
    await encerrarDireto(cot.id, null);
    const { data: historico } = await servico().rpc("historico_categoria", { p_categoria: categoriaId });
    const { error } = await servico().rpc("aplicar_resultado_motor", {
      p_categoria: categoriaId, p_resultado: { versao: 1, vencedores: { [cot.id]: beta.id }, alertas: [] }, p_cotacoes: [cot.id],
      p_historico: historico,
    });
    expect(error).toBeNull();
    const { data } = await servico().from("cotacoes").select("vencedor_id").eq("id", cot.id).single();
    expect(data!.vencedor_id).toBeNull();
  });
});
