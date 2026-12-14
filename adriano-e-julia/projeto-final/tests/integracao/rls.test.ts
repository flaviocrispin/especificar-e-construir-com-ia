/**
 * S1: roteiro de RLS do plano (H2, H5, H8, H15), automatizado com usuários reais de cada papel.
 * A RLS é a garantia de sigilo: estes testes chamam o banco direto, sem passar pelas Server Actions.
 */
import { beforeAll, describe, expect, it } from "vitest";
import {
  anonimo, criarCotacaoDireta, criarPropostaDireta, criarUsuario, encerrarDireto, gerarCnpj, emailUnico, servico, type Usuario,
} from "./apoio";

let comprador: Usuario, outroComprador: Usuario, compliance: Usuario;
let alfa: Usuario, beta: Usuario, naoConvidado: Usuario;

beforeAll(async () => {
  [comprador, outroComprador, compliance, alfa, beta, naoConvidado] = await Promise.all([
    criarUsuario("comprador"), criarUsuario("comprador"), criarUsuario("compliance"),
    criarUsuario("fornecedor", "Alfa"), criarUsuario("fornecedor", "Beta"), criarUsuario("fornecedor", "Gama"),
  ]);
});

async function cotacaoComPropostas() {
  const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id] });
  const pAlfa = await criarPropostaDireta(cot, alfa.id, 1000);
  const pBeta = await criarPropostaDireta(cot, beta.id, 1100);
  return { ...cot, pAlfa, pBeta };
}

describe("cadastro e perfis (H1, H2)", () => {
  it("o cadastro público sempre cria fornecedor, mesmo pedindo outro papel nos metadados", async () => {
    const email = emailUnico("cadastro");
    const { data, error } = await anonimo().auth.signUp({
      email, password: "senha-de-teste-123",
      options: { data: { razao_social: "Nova Ltda", cnpj: gerarCnpj(), papel: "compliance" } },
    });
    expect(error).toBeNull();
    const { data: perfil } = await servico().from("perfis").select("papel").eq("id", data.user!.id).single();
    expect(perfil?.papel).toBe("fornecedor");
    const { data: forn } = await servico().from("fornecedores").select("razao_social").eq("id", data.user!.id).single();
    expect(forn?.razao_social).toBe("Nova Ltda");
  });

  it("o banco recusa CNPJ com dígito verificador inválido", async () => {
    const { error } = await anonimo().auth.signUp({
      email: emailUnico("cnpj"), password: "senha-de-teste-123",
      options: { data: { razao_social: "Inválida Ltda", cnpj: "11111111111111" } },
    });
    expect(error).not.toBeNull();
  });

  it("ninguém altera o próprio papel", async () => {
    for (const u of [alfa, comprador]) {
      await u.cliente.from("perfis").update({ papel: "compliance" }).eq("id", u.id);
      const { data } = await servico().from("perfis").select("papel").eq("id", u.id).single();
      expect(data?.papel).not.toBe("compliance");
    }
  });

  it("cada usuário lê só o próprio perfil", async () => {
    const { data } = await alfa.cliente.from("perfis").select("id");
    expect(data?.map((p) => p.id)).toEqual([alfa.id]);
  });

  it("o visitante anônimo não lê nenhuma tabela", async () => {
    await cotacaoComPropostas();
    for (const tabela of ["perfis", "fornecedores", "categorias", "cotacoes", "cotacao_itens", "convites", "propostas", "proposta_itens", "alertas", "alerta_historico", "avaliacoes"]) {
      const { data } = await anonimo().from(tabela).select("*").limit(1);
      expect(data ?? [], tabela).toEqual([]);
    }
  });
});

describe("cotações e convites (H5)", () => {
  it("fornecedor não convidado não lê a cotação, os itens nem os convites", async () => {
    const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id] });
    for (const [tabela, coluna] of [["cotacoes", "id"], ["cotacao_itens", "cotacao_id"], ["convites", "cotacao_id"]] as const) {
      const { data } = await naoConvidado.cliente.from(tabela).select("*").eq(coluna, cot.id);
      expect(data, tabela).toEqual([]);
    }
    const { data } = await alfa.cliente.from("cotacoes").select("id").eq("id", cot.id);
    expect(data).toHaveLength(1);
  });

  it("o fornecedor convidado vê só o próprio convite, não a lista de concorrentes", async () => {
    const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id] });
    const { data } = await alfa.cliente.from("convites").select("fornecedor_id").eq("cotacao_id", cot.id);
    expect(data).toEqual([{ fornecedor_id: alfa.id }]);
  });

  it("comprador não lê cotação de outro comprador", async () => {
    const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id] });
    const { data } = await outroComprador.cliente.from("cotacoes").select("id").eq("id", cot.id);
    expect(data).toEqual([]);
  });

  it("ninguém cria nem altera cotação direto pela API (só pelas funções do servidor)", async () => {
    const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id] });
    const { error } = await comprador.cliente.from("cotacoes")
      .insert({ comprador_id: comprador.id, categoria_id: cot.categoriaId, titulo: "x", prazo: new Date(Date.now() + 9e6).toISOString() });
    expect(error).not.toBeNull();
    await comprador.cliente.from("cotacoes").update({ status: "encerrada" }).eq("id", cot.id);
    const { data } = await servico().from("cotacoes").select("status").eq("id", cot.id).single();
    expect(data?.status).toBe("aberta");
  });
});

describe("sigilo das propostas (H4, H8)", () => {
  it("fornecedor lê só a própria proposta e os próprios preços", async () => {
    const cot = await cotacaoComPropostas();
    const { data: propostas } = await alfa.cliente.from("propostas").select("id").eq("cotacao_id", cot.id);
    expect(propostas?.map((p) => p.id)).toEqual([cot.pAlfa]);
    const { data: itens } = await alfa.cliente.from("proposta_itens").select("proposta_id").eq("proposta_id", cot.pBeta);
    expect(itens).toEqual([]);
  });

  it("fornecedor continua sem ver a proposta do concorrente depois do encerramento", async () => {
    const cot = await cotacaoComPropostas();
    await encerrarDireto(cot.id, alfa.id);
    const { data } = await beta.cliente.from("propostas").select("id").eq("cotacao_id", cot.id);
    expect(data?.map((p) => p.id)).toEqual([cot.pBeta]);
  });

  it("comprador não lê propostas com a cotação aberta e lê todas depois de encerrada", async () => {
    const cot = await cotacaoComPropostas();
    const aberta = await comprador.cliente.from("propostas").select("id").eq("cotacao_id", cot.id);
    expect(aberta.data).toEqual([]);
    const precosAbertos = await comprador.cliente.from("proposta_itens").select("proposta_id").in("proposta_id", [cot.pAlfa, cot.pBeta]);
    expect(precosAbertos.data).toEqual([]);

    await encerrarDireto(cot.id, alfa.id);
    const encerrada = await comprador.cliente.from("propostas").select("id").eq("cotacao_id", cot.id);
    expect(encerrada.data).toHaveLength(2);
    const precos = await comprador.cliente.from("proposta_itens").select("proposta_id").in("proposta_id", [cot.pAlfa, cot.pBeta]);
    expect(precos.data).toHaveLength(2);
  });

  it("outro comprador não lê propostas mesmo com a cotação encerrada", async () => {
    const cot = await cotacaoComPropostas();
    await encerrarDireto(cot.id, alfa.id);
    const { data } = await outroComprador.cliente.from("propostas").select("id").eq("cotacao_id", cot.id);
    expect(data).toEqual([]);
  });

  it("fornecedor não grava nem altera proposta direto pela API (o total é sempre do servidor)", async () => {
    const cot = await cotacaoComPropostas();
    await alfa.cliente.from("propostas").update({ total_centavos: 1 }).eq("id", cot.pAlfa);
    const { data } = await servico().from("propostas").select("total_centavos").eq("id", cot.pAlfa).single();
    expect(data?.total_centavos).toBe(10_000);
    const { error } = await naoConvidado.cliente.from("propostas")
      .insert({ cotacao_id: cot.id, fornecedor_id: naoConvidado.id, frete_centavos: 0, total_centavos: 1 });
    expect(error).not.toBeNull();
  });
});

describe("alertas só para o compliance (H4, H15)", () => {
  async function alerta() {
    const cot = await cotacaoComPropostas();
    const { data, error } = await servico().from("alertas").insert({
      regra: "R3", categoria_id: cot.categoriaId, fornecedores: [alfa.id, beta.id], cotacoes: [cot.id],
      evidencias: { cv: "0.001630" }, fingerprint: crypto.randomUUID(),
    }).select("id").single();
    if (error) throw error;
    await servico().from("alerta_historico").insert({ alerta_id: data.id, de: "novo", para: "em_analise", autor_id: compliance.id });
    return data.id as string;
  }

  it("comprador e fornecedor não leem alertas nem o histórico; o compliance lê", async () => {
    const id = await alerta();
    for (const u of [comprador, alfa]) {
      expect((await u.cliente.from("alertas").select("id").eq("id", id)).data).toEqual([]);
      expect((await u.cliente.from("alerta_historico").select("id").eq("alerta_id", id)).data).toEqual([]);
    }
    expect((await compliance.cliente.from("alertas").select("id").eq("id", id)).data).toHaveLength(1);
    expect((await compliance.cliente.from("alerta_historico").select("id").eq("alerta_id", id)).data).toHaveLength(1);
  });

  it("nem o compliance altera alerta ou histórico direto pela API (só pela função de triagem)", async () => {
    const id = await alerta();
    await compliance.cliente.from("alertas").update({ status: "descartado" }).eq("id", id);
    await compliance.cliente.from("alerta_historico").delete().eq("alerta_id", id);
    const { data } = await servico().from("alertas").select("status").eq("id", id).single();
    expect(data?.status).toBe("novo");
    const { data: hist } = await servico().from("alerta_historico").select("id").eq("alerta_id", id);
    expect(hist).toHaveLength(1);
  });

  it("o compliance lê todas as cotações e propostas, para analisar o alerta (H14)", async () => {
    const cot = await cotacaoComPropostas();
    expect((await compliance.cliente.from("cotacoes").select("id").eq("id", cot.id)).data).toHaveLength(1);
    expect((await compliance.cliente.from("propostas").select("id").eq("cotacao_id", cot.id)).data).toHaveLength(2);
  });
});
