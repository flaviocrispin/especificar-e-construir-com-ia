/** X1 (H17 e métrica do PRD): `demo:restaurar` recria o cenário fictício e o motor gera exatamente R1, R2 e R3. */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("./cookies")).modulo);

import { servico } from "./apoio";
import { subirMotor } from "./motor";
import { processarPendentes } from "@/lib/servidor/encerramento";
import { CATEGORIAS_DEMO, restaurarCenario } from "@/lib/servidor/demo/restaurar";

const SENHA = "senha-demo-de-teste";
let motor: Awaited<ReturnType<typeof subirMotor>>;

beforeAll(async () => {
  motor = await subirMotor();
  vi.stubEnv("MOTOR_URL", motor.url);
  vi.stubEnv("MOTOR_SECRET", motor.segredo);
});
afterAll(() => {
  motor?.parar();
  vi.unstubAllEnvs();
});

async function estado(ids: Record<string, string>) {
  const s = servico();
  const { data: cats } = await s.from("categorias").select("id").in("nome", CATEGORIAS_DEMO);
  const { data: alertas } = await s.from("alertas").select("regra, fornecedores, cotacoes, status").in("categoria_id", cats!.map((c) => c.id));
  const { data: cotacoes } = await s.from("cotacoes").select("status, vencedor_id").eq("comprador_id", ids.comprador);
  const nomeDe = new Map(Object.entries(ids).map(([chave, uuid]) => [uuid, chave]));
  return {
    alertas: alertas!
      .map((a) => ({ regra: a.regra, status: a.status, n_cotacoes: a.cotacoes.length, fornecedores: a.fornecedores.map((f: string) => nomeDe.get(f)).sort() }))
      .sort((a, b) => a.regra.localeCompare(b.regra)),
    abertas: cotacoes!.filter((c) => c.status === "aberta").length,
    encerradas: cotacoes!.filter((c) => c.status === "encerrada").length,
    semVencedor: cotacoes!.filter((c) => c.status === "encerrada" && !c.vencedor_id).length,
  };
}

const ESPERADO = {
  alertas: [
    { regra: "R1", status: "novo", n_cotacoes: 5, fornecedores: ["delta"] },
    { regra: "R2", status: "novo", n_cotacoes: 6, fornecedores: ["alfa", "beta", "gama"] },
    { regra: "R3", status: "novo", n_cotacoes: 1, fornecedores: ["alfa", "beta", "gama"] },
  ],
  abertas: 1,
  encerradas: 12,
  semVencedor: 0,
};

describe("restaurarCenario", () => {
  it("cria o cenário e, ao processar, surgem exatamente um R1, um R2 e um R3, todos Novo", async () => {
    const ids = await restaurarCenario(servico(), SENHA);
    await processarPendentes();
    expect(await estado(ids)).toEqual(ESPERADO);
  });

  it("rodar de novo, depois de mexer no cenário, volta ao mesmo estado", async () => {
    const ids = await restaurarCenario(servico(), SENHA);
    await processarPendentes();
    const s = servico();
    const { data: [alerta] } = await s.from("alertas").select("id").contains("fornecedores", [ids.delta]).limit(1) as { data: { id: string }[] };
    await s.from("alertas").update({ status: "procedente" }).eq("id", alerta.id);

    await restaurarCenario(servico(), SENHA);
    await processarPendentes();
    expect(await estado(ids)).toEqual(ESPERADO);
  });

  it("a cotação de R3 fica sem avaliação, para demonstrar as estrelas (F8)", async () => {
    const ids = await restaurarCenario(servico(), SENHA);
    await processarPendentes();
    const { data } = await servico().from("avaliacoes").select("cotacao_id").eq("comprador_id", ids.comprador);
    expect(data).toEqual([]);
  });

  it("recusa senha curta, sem tocar no banco", async () => {
    await expect(restaurarCenario(servico(), "curta")).rejects.toThrow(/DEMO_SENHA/);
  });
});
