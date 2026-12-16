/** S5 (H9, H13): encerramento sob leitura, integrado ao motor Python real e ao banco local. */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("./cookies")).modulo);

import { criarCategoria, criarCotacaoDireta, criarPropostaDireta, criarUsuario, entrarComo, servico, vencerPrazo, type Usuario } from "./apoio";
import { subirMotor } from "./motor";
import { processarPendentes } from "@/lib/servidor/encerramento";
import { obterCotacaoComprador } from "@/lib/servidor/acoes/comprador";

let motor: Awaited<ReturnType<typeof subirMotor>>;
let comprador: Usuario, alfa: Usuario, beta: Usuario, gama: Usuario;

beforeAll(async () => {
  motor = await subirMotor();
  vi.stubEnv("MOTOR_URL", motor.url);
  vi.stubEnv("MOTOR_SECRET", motor.segredo);
  [comprador, alfa, beta, gama] = await Promise.all([
    criarUsuario("comprador"), criarUsuario("fornecedor", "Alfa"), criarUsuario("fornecedor", "Beta"), criarUsuario("fornecedor", "Gama"),
  ]);
});
afterAll(() => {
  motor?.parar();
  vi.unstubAllEnvs();
});

const cotacao = async (categoriaId: string, totais: [Usuario, number][]) => {
  const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id, gama.id], categoriaId, quantidades: [1] });
  for (const [u, total] of totais) await criarPropostaDireta(cot, u.id, total);
  await vencerPrazo(cot.id);
  return cot.id;
};
const linha = async (id: string) =>
  (await servico().from("cotacoes").select("status, vencedor_id, encerrada_em, analisada_em").eq("id", id).single()).data!;
const alertasDa = async (categoriaId: string) =>
  (await servico().from("alertas").select("id, regra, fornecedores, cotacoes, evidencias, status").eq("categoria_id", categoriaId)).data!;

describe("processarPendentes", () => {
  it("prazo vencido: encerra, define o vencedor de menor total e marca como analisada (H9)", async () => {
    const cat = await criarCategoria();
    const id = await cotacao(cat, [[alfa, 100_000], [beta, 110_000]]);
    expect((await linha(id)).status).toBe("aberta");
    await processarPendentes();
    const l = await linha(id);
    expect(l).toMatchObject({ status: "encerrada", vencedor_id: alfa.id });
    expect(l.encerrada_em).not.toBeNull();
    expect(l.analisada_em).not.toBeNull();
  });

  it("cotação sem propostas fica encerrada sem vencedor (H9)", async () => {
    const cat = await criarCategoria();
    const id = await cotacao(cat, []);
    await processarPendentes();
    expect(await linha(id)).toMatchObject({ status: "encerrada", vencedor_id: null });
  });

  it("R3 com o exemplo do PRD (R$ 1.000,00, 1.002,00 e 1.004,00): um alerta com o CV; rodar de novo não duplica (H10, H13)", async () => {
    const cat = await criarCategoria();
    const id = await cotacao(cat, [[alfa, 100_000], [beta, 100_200], [gama, 100_400]]);
    await processarPendentes();
    const [alerta, ...resto] = await alertasDa(cat);
    expect(resto).toEqual([]);
    expect(alerta).toMatchObject({ regra: "R3", cotacoes: [id], status: "novo" });
    expect(alerta.evidencias.cv).toBe("0.001630");
    expect([...alerta.fornecedores].sort()).toEqual([alfa.id, beta.id, gama.id].sort());

    await processarPendentes();
    expect(await alertasDa(cat)).toEqual([alerta]);
  });

  it("reprocessar a categoria preserva o status de triagem e o vencedor antigo (H9, H13)", async () => {
    const cat = await criarCategoria();
    const primeira = await cotacao(cat, [[alfa, 100_000], [beta, 100_200], [gama, 100_400]]);
    await processarPendentes();
    const [alerta] = await alertasDa(cat);
    await servico().from("alertas").update({ status: "em_analise" }).eq("id", alerta.id);
    // Beta passa a ter a melhor avaliação da categoria: não pode virar vencedor da cotação já decidida.
    await servico().from("avaliacoes").insert({ cotacao_id: primeira, fornecedor_id: beta.id, categoria_id: cat, nota: 5, comprador_id: comprador.id });

    await cotacao(cat, [[alfa, 50_000], [beta, 60_000]]);
    await processarPendentes();
    expect((await linha(primeira)).vencedor_id).toBe(alfa.id);
    const depois = await alertasDa(cat);
    expect(depois.find((a) => a.id === alerta.id)?.status).toBe("em_analise");
  });

  it("empate no total: vence a maior avaliação média da categoria, enviada ao motor (H9)", async () => {
    const cat = await criarCategoria();
    const antigas = await Promise.all([1, 2, 3].map(() => cotacao(cat, [[alfa, 1000], [beta, 2000]])));
    await processarPendentes();
    // Médias na categoria: beta (5 + 4) / 2 = 4,50; alfa 3,00.
    await servico().from("avaliacoes").insert([
      { cotacao_id: antigas[0], fornecedor_id: beta.id, categoria_id: cat, nota: 5, comprador_id: comprador.id },
      { cotacao_id: antigas[1], fornecedor_id: beta.id, categoria_id: cat, nota: 4, comprador_id: comprador.id },
      { cotacao_id: antigas[2], fornecedor_id: alfa.id, categoria_id: cat, nota: 3, comprador_id: comprador.id },
    ]);
    const empate = await cotacao(cat, [[alfa, 7000], [beta, 7000]]);
    await processarPendentes();
    expect((await linha(empate)).vencedor_id).toBe(beta.id);
  });

  it("R1 que cresce: a fila continua com um alerta só, com a cotação nova, as evidências atualizadas e a triagem mantida (H13)", async () => {
    const cat = await criarCategoria();
    // Gama perde 5 vezes 10% acima de Alfa: R1 (5 participações, 100% na faixa de 5% a 20%, nunca venceu).
    for (let i = 0; i < 5; i++) await cotacao(cat, [[alfa, 100_000], [gama, 110_000]]);
    await processarPendentes();
    const r1 = async () => (await alertasDa(cat)).filter((a) => a.regra === "R1");
    const [antes, ...outros] = await r1();
    expect(outros).toEqual([]);
    expect(antes).toMatchObject({ fornecedores: [gama.id], status: "novo" });
    expect(antes.cotacoes).toHaveLength(5);
    expect(antes.evidencias.participacoes).toBe(5);
    await servico().from("alertas").update({ status: "em_analise" }).eq("id", antes.id);

    const sexta = await cotacao(cat, [[alfa, 100_000], [gama, 110_000]]);
    await processarPendentes();
    const [depois, ...resto] = await r1();
    expect(resto).toEqual([]);
    expect(await alertasDa(cat)).toHaveLength(1);
    expect(depois.id).toBe(antes.id);
    expect(depois.status).toBe("em_analise");
    expect(depois.cotacoes).toHaveLength(6);
    expect(depois.cotacoes).toContain(sexta);
    expect(depois.evidencias.participacoes).toBe(6);
  });

  it("motor fora do ar: a cotação encerra, mas fica pendente de análise e é analisada na próxima leitura", async () => {
    const cat = await criarCategoria();
    const id = await cotacao(cat, [[alfa, 100_000], [beta, 110_000]]);
    vi.stubEnv("MOTOR_URL", "http://127.0.0.1:9/api/motor/detectar");
    await expect(processarPendentes()).resolves.toBeUndefined();
    expect(await linha(id)).toMatchObject({ status: "encerrada", vencedor_id: null, analisada_em: null });

    vi.stubEnv("MOTOR_URL", motor.url);
    await processarPendentes();
    expect(await linha(id)).toMatchObject({ vencedor_id: alfa.id });
    expect((await linha(id)).analisada_em).not.toBeNull();
  });

  it("o comprador que abre a cotação vencida já a vê encerrada, com o vencedor (sob leitura)", async () => {
    const cat = await criarCategoria();
    const id = await cotacao(cat, [[alfa, 100_000], [beta, 110_000]]);
    await entrarComo(comprador);
    const r = await obterCotacaoComprador(id);
    expect(r.ok && r.dados).toMatchObject({ status: "encerrada", vencedorId: alfa.id });
  });
});

describe("pendentes_para_analise (desempenho: uma ida ao banco por leitura)", () => {
  it("encerra as vencidas e devolve, de uma vez, as recém-encerradas e as que já esperavam análise", async () => {
    const cat = await criarCategoria();
    const vencida = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id], categoriaId: cat, quantidades: [1] });
    await vencerPrazo(vencida.id);
    const esperando = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id], categoriaId: cat, quantidades: [1] });
    await servico().from("cotacoes").update({ status: "encerrada", encerrada_em: new Date(Date.now() - 1000).toISOString(), prazo: new Date(Date.now() - 1000).toISOString() }).eq("id", esperando.id);
    const aberta = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id], categoriaId: cat, quantidades: [1] });

    const { data, error } = await servico().rpc("pendentes_para_analise");
    expect(error).toBeNull();
    const daCategoria = (data as { id: string; categoria_id: string }[]).filter((p) => p.categoria_id === cat).map((p) => p.id).sort();
    expect(daCategoria).toEqual([vencida.id, esperando.id].sort());
    expect((await linha(vencida.id)).status).toBe("encerrada");
    expect((await linha(aberta.id)).status).toBe("aberta");
  });

  it("só a chave secreta chama a função: o usuário logado recebe erro de permissão", async () => {
    const { error } = await comprador.cliente.rpc("pendentes_para_analise");
    expect(error?.code).toBe("42501");
  });

  it("processarPendentes não faz mais duas idas separadas (encerrar_vencidas e a busca das pendentes)", async () => {
    const espiao = vi.spyOn(globalThis, "fetch");
    await processarPendentes();
    const urls = espiao.mock.calls.map(([u]) => String(u instanceof Request ? u.url : u));
    espiao.mockRestore();
    expect(urls.some((u) => u.includes("/rpc/pendentes_para_analise"))).toBe(true);
    expect(urls.some((u) => u.includes("/rpc/encerrar_vencidas"))).toBe(false);
    expect(urls.some((u) => u.includes("/rest/v1/cotacoes"))).toBe(false);
  });
});
