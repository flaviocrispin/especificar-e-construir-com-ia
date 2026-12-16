/**
 * Stubs das Server Actions (tarefa 0.5): mesmo nome, entrada e retorno de docs/contrato-acoes.md,
 * com dados fictícios. Cada ação real substitui o stub no mesmo arquivo (S2 em diante).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cookiesFalsos = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (nome: string) => (cookiesFalsos.has(nome) ? { name: nome, value: cookiesFalsos.get(nome)! } : undefined),
    set: (nome: string, valor: string) => void cookiesFalsos.set(nome, valor),
    delete: (nome: string) => void cookiesFalsos.delete(nome),
  }),
}));

import { reiniciarEstadoStub } from "@/lib/servidor/acoes/stub/estado";
import { cadastrarFornecedor, entrar, obterSessao, sair } from "@/lib/servidor/acoes/sessao";
import { entrarComoDemo, listarAcessosDemo } from "@/lib/servidor/acoes/demo";
import {
  avaliarFornecedor,
  criarCotacao,
  listarCategorias,
  listarCotacoesComprador,
  listarFornecedores,
  obterCotacaoComprador,
} from "@/lib/servidor/acoes/comprador";
import { listarConvites, obterCotacaoFornecedor, salvarProposta } from "@/lib/servidor/acoes/fornecedor";
import { listarAlertas, mudarStatusAlerta, obterAlerta } from "@/lib/servidor/acoes/compliance";
import { CENARIO } from "@/lib/servidor/acoes/stub/dados";
import type { Resultado } from "@/lib/servidor/acoes/tipos";

const ACESSO_NEGADO = { ok: false, erros: {}, mensagem: "Acesso negado" };

function dados<T>(r: Resultado<T>): T {
  if (!r.ok) throw new Error(`esperava ok, veio ${JSON.stringify(r)}`);
  return r.dados;
}

function erros<T>(r: Resultado<T>): Record<string, string> {
  if (r.ok) throw new Error("esperava erro, veio ok");
  return r.erros;
}

async function entrarComo(papel: "comprador" | "fornecedor" | "compliance") {
  const acesso = dados(await listarAcessosDemo()).find((a) => a.papel === papel)!;
  dados(await entrarComoDemo(acesso.id));
}

beforeEach(() => {
  cookiesFalsos.clear();
  reiniciarEstadoStub();
});

afterEach(() => {
  vi.useRealTimers();
});

async function entrarComoFornecedor(razaoSocial: string) {
  const acesso = dados(await listarAcessosDemo()).find((a) => a.rotulo === `Fornecedor: ${razaoSocial}`)!;
  dados(await entrarComoDemo(acesso.id));
}

describe("sessão e cadastro", () => {
  it("sem login, obterSessao devolve null", async () => {
    expect(dados(await obterSessao())).toBeNull();
  });

  it("entrar com e-mail do cenário abre a sessão e sair fecha", async () => {
    const comprador = CENARIO.usuarios.find((u) => u.papel === "comprador")!;
    expect(dados(await entrar({ email: comprador.email, senha: "qualquer" }))).toEqual({ papel: "comprador" });
    expect(dados(await obterSessao())).toEqual({ id: comprador.id, papel: "comprador", nome: comprador.nome });
    expect(dados(await sair())).toEqual({});
    expect(dados(await obterSessao())).toBeNull();
  });

  it("senha 'errada' ou e-mail desconhecido devolvem erro geral", async () => {
    const comprador = CENARIO.usuarios.find((u) => u.papel === "comprador")!;
    expect(erros(await entrar({ email: comprador.email, senha: "errada" }))).toEqual({ geral: "E-mail ou senha inválidos" });
    expect(erros(await entrar({ email: "ninguem@exemplo.test", senha: "x" }))).toEqual({ geral: "E-mail ou senha inválidos" });
  });

  it("cadastro de fornecedor novo entra como fornecedor", async () => {
    const r = await cadastrarFornecedor({ email: "nova@exemplo.test", senha: "segura123", razaoSocial: "Nova Ltda", cnpj: "45.723.174/0001-10" });
    expect(dados(r)).toEqual({ papel: "fornecedor" });
    expect(dados(await obterSessao())?.papel).toBe("fornecedor");
  });

  it("CNPJ 11.111.111/1111-11 devolve 'CNPJ inválido'", async () => {
    const r = await cadastrarFornecedor({ email: "x@exemplo.test", senha: "segura123", razaoSocial: "X", cnpj: "11.111.111/1111-11" });
    expect(erros(r)).toEqual({ cnpj: "CNPJ inválido" });
  });

  it("CNPJ de fornecedor do cenário devolve 'CNPJ já cadastrado'", async () => {
    const r = await cadastrarFornecedor({ email: "x@exemplo.test", senha: "segura123", razaoSocial: "X", cnpj: CENARIO.fornecedores[0].cnpj });
    expect(erros(r)).toEqual({ cnpj: "CNPJ já cadastrado" });
  });
});

describe("sessão: casos de borda", () => {
  it("e-mail já usado no cenário é recusado no cadastro", async () => {
    const r = await cadastrarFornecedor({ email: CENARIO.usuarios[0].email, senha: "segura123", razaoSocial: "X", cnpj: "45.723.174/0001-10" });
    expect(erros(r)).toHaveProperty("email");
  });

  it("entrada malformada devolve 'Entrada inválida' em vez de quebrar", async () => {
    const invalida = {} as never;
    for (const r of [await cadastrarFornecedor(invalida), await entrar(invalida)]) {
      expect(r).toEqual({ ok: false, erros: {}, mensagem: "Entrada inválida" });
    }
  });
});

describe("acesso de demonstração", () => {
  it("lista comprador, compliance e os 4 fornecedores, sem e-mail nem senha", async () => {
    const acessos = dados(await listarAcessosDemo());
    expect(acessos.map((a) => a.papel).sort()).toEqual(
      ["compliance", "comprador", "fornecedor", "fornecedor", "fornecedor", "fornecedor"],
    );
    for (const a of acessos) expect(Object.keys(a).sort()).toEqual(["id", "papel", "rotulo"]);
  });

  it("entrarComoDemo abre a sessão do usuário escolhido", async () => {
    const compliance = dados(await listarAcessosDemo()).find((a) => a.papel === "compliance")!;
    expect(dados(await entrarComoDemo(compliance.id))).toEqual({ papel: "compliance" });
    expect(dados(await obterSessao())?.papel).toBe("compliance");
  });

  it("id desconhecido ou de usuário cadastrado devolve 'Acesso de demonstração indisponível'", async () => {
    expect(erros(await entrarComoDemo("nao-existe"))).toEqual({ geral: "Acesso de demonstração indisponível" });
    dados(await cadastrarFornecedor({ email: "nova@exemplo.test", senha: "segura123", razaoSocial: "Nova Ltda", cnpj: "45.723.174/0001-10" }));
    const novo = dados(await obterSessao())!;
    await sair();
    expect(erros(await entrarComoDemo(novo.id))).toEqual({ geral: "Acesso de demonstração indisponível" });
  });
});

describe("comprador", () => {
  beforeEach(() => entrarComo("comprador"));

  it("lista categorias, fornecedores e cotações no formato do contrato", async () => {
    expect(dados(await listarCategorias()).length).toBeGreaterThanOrEqual(2);
    for (const f of dados(await listarFornecedores())) expect(Object.keys(f).sort()).toEqual(["id", "razaoSocial"]);
    const cotacoes = dados(await listarCotacoesComprador());
    expect(new Set(cotacoes.map((c) => c.status))).toEqual(new Set(["aberta", "encerrada"]));
    for (const c of cotacoes) {
      expect(Object.keys(c).sort()).toEqual(["categoria", "id", "prazo", "qtdPropostas", "status", "titulo"]);
    }
  });

  it("cotação aberta mostra só a contagem; encerrada mostra propostas e vencedor", async () => {
    const lista = dados(await listarCotacoesComprador());
    const aberta = dados(await obterCotacaoComprador(CENARIO.cotacaoAberta.id));
    expect(Object.keys(aberta).sort()).toEqual(["categoria", "id", "itens", "prazo", "qtdPropostas", "status", "titulo"]);
    expect(aberta).toMatchObject({ status: "aberta", qtdPropostas: 1 });
    expect(lista.find((c) => c.id === CENARIO.cotacaoAberta.id)?.qtdPropostas).toBe(1);
    const encerrada = dados(await obterCotacaoComprador(lista.find((c) => c.status === "encerrada")!.id));
    expect(encerrada).toHaveProperty("propostas");
    expect(encerrada).toHaveProperty("vencedorId");
    expect(encerrada).toHaveProperty("avaliacao");
  });

  it("propostas da cotação encerrada vêm do menor para o maior total, como na ação real", async () => {
    for (const c of dados(await listarCotacoesComprador()).filter((x) => x.status === "encerrada")) {
      const d = dados(await obterCotacaoComprador(c.id));
      const totais = d.status === "encerrada" ? d.propostas.map((p) => p.totalCentavos) : [];
      expect(totais).toEqual([...totais].sort((a, b) => a - b));
    }
  });

  it("criarCotacao válida devolve o id e aparece na lista", async () => {
    const [categoria] = dados(await listarCategorias());
    const fornecedores = dados(await listarFornecedores()).slice(0, 2).map((f) => f.id);
    const prazo = new Date(Date.now() + 86_400_000).toISOString();
    const { id } = dados(await criarCotacao({ titulo: "Teste", categoriaId: categoria.id, prazo, itens: [{ descricao: "Item", quantidade: 3 }], fornecedorIds: fornecedores }));
    expect(dados(await listarCotacoesComprador()).some((c) => c.id === id)).toBe(true);
  });

  it("criarCotacao inválida devolve os erros por campo do contrato", async () => {
    const [categoria] = dados(await listarCategorias());
    const r = await criarCotacao({
      titulo: "Teste", categoriaId: categoria.id, prazo: "2020-01-01T00:00:00Z",
      itens: [{ descricao: "Item", quantidade: 0 }], fornecedorIds: [CENARIO.fornecedores[0].id],
    });
    const e = erros(r);
    expect(e.prazo).toBe("O prazo deve ser futuro");
    expect(e).toHaveProperty("itens.0.quantidade");
    expect(e).toHaveProperty("fornecedorIds");
  });

  it("avaliarFornecedor recusa cotação aberta e nota fracionária", async () => {
    expect(erros(await avaliarFornecedor({ cotacaoId: CENARIO.cotacaoAberta.id, nota: 4 })))
      .toEqual({ geral: "Esta cotação não pode ser avaliada" });
    expect(erros(await avaliarFornecedor({ cotacaoId: CENARIO.cotacaoParaAvaliar, nota: 4.5 })))
      .toEqual({ nota: "A nota deve ser de 1 a 5" });
  });

  it("avaliarFornecedor aceita 1 a 5 numa encerrada sem avaliação, uma vez só", async () => {
    const id = CENARIO.cotacaoParaAvaliar;
    expect(erros(await avaliarFornecedor({ cotacaoId: id, nota: 6 }))).toEqual({ nota: "A nota deve ser de 1 a 5" });
    expect(dados(await avaliarFornecedor({ cotacaoId: id, nota: 4 }))).toEqual({ nota: 4 });
    expect(erros(await avaliarFornecedor({ cotacaoId: id, nota: 5 }))).toEqual({ geral: "Esta cotação não pode ser avaliada" });
  });

  it("cotação de outro comprador ou inexistente devolve 'Acesso negado'", async () => {
    expect(await obterCotacaoComprador("nao-existe")).toEqual(ACESSO_NEGADO);
  });

  it("entrada malformada devolve 'Entrada inválida'", async () => {
    expect(await criarCotacao({} as never)).toEqual({ ok: false, erros: {}, mensagem: "Entrada inválida" });
  });
});

describe("fornecedor", () => {
  beforeEach(() => entrarComo("fornecedor"));

  it("lista convites e abre a cotação sem dados de concorrentes", async () => {
    const convites = dados(await listarConvites());
    expect(convites.length).toBeGreaterThan(0);
    const c = dados(await obterCotacaoFornecedor(convites[0].cotacaoId));
    expect(Object.keys(c).sort()).toEqual(["itens", "minhaProposta", "prazo", "resultado", "status", "titulo"]);
  });

  it("cada convite traz o próprio resultado, igual ao do detalhe (sem leitura por cotação)", async () => {
    const convites = dados(await listarConvites());
    expect(convites.every((c) => "resultado" in c)).toBe(true);
    for (const c of convites) {
      const detalhe = dados(await obterCotacaoFornecedor(c.cotacaoId));
      expect(c.resultado).toBe(detalhe.resultado);
    }
    expect(convites.some((c) => c.resultado === "venceu" || c.resultado === "nao_venceu")).toBe(true);
  });

  it("salvarProposta calcula o total no servidor: Σ quantidade × preço + frete", async () => {
    const aberta = CENARIO.cotacaoAberta;
    // itens da cotação aberta: 100 un. e 20 un.; 100 × R$ 12,50 + 20 × R$ 80,00 + R$ 35,00 de frete = R$ 2.885,00
    const r = dados(await salvarProposta({
      cotacaoId: aberta.id,
      precos: [{ itemId: aberta.itens[0].id, precoUnitarioCentavos: 1250 }, { itemId: aberta.itens[1].id, precoUnitarioCentavos: 8000 }],
      freteCentavos: 3500,
    }));
    expect(r.totalCentavos).toBe(288500);
    expect(new Date(r.atualizadaEm).toISOString()).toBe(r.atualizadaEm);
    expect(dados(await obterCotacaoFornecedor(aberta.id)).minhaProposta?.totalCentavos).toBe(288500);
  });

  it("salvarProposta recusa preço faltando ou ≤ 0 e frete negativo", async () => {
    const aberta = CENARIO.cotacaoAberta;
    const e = erros(await salvarProposta({
      cotacaoId: aberta.id, precos: [{ itemId: aberta.itens[0].id, precoUnitarioCentavos: 0 }], freteCentavos: -1,
    }));
    expect(Object.keys(e).sort()).toEqual([`precos.${aberta.itens[0].id}`, `precos.${aberta.itens[1].id}`, "freteCentavos"].sort());
  });

  it("salvarProposta recusa preço fracionário e valores acima do inteiro seguro", async () => {
    const aberta = CENARIO.cotacaoAberta;
    const e = erros(await salvarProposta({
      cotacaoId: aberta.id,
      precos: [{ itemId: aberta.itens[0].id, precoUnitarioCentavos: 12.5 }, { itemId: aberta.itens[1].id, precoUnitarioCentavos: 2 ** 53 }],
      freteCentavos: 0,
    }));
    expect(Object.keys(e).sort()).toEqual([`precos.${aberta.itens[0].id}`, `precos.${aberta.itens[1].id}`].sort());
  });

  it("quem não enviou proposta não vê a proposta de outro fornecedor", async () => {
    // Na c-20 só a Beta enviou proposta; a Alfa entra e não pode ver nada dela
    const c = dados(await obterCotacaoFornecedor(CENARIO.cotacaoAberta.id));
    expect(c.minhaProposta).toBeNull();
    expect(c.resultado).toBeNull();
  });

  it("fornecedor não convidado não vê a cotação nem a lista (H5)", async () => {
    await entrarComoFornecedor("Delta Suprimentos Ltda");   // Delta não foi convidada para a c-12
    expect(await obterCotacaoFornecedor("c-12")).toEqual(ACESSO_NEGADO);
    expect(dados(await listarConvites()).some((c) => c.cotacaoId === "c-12")).toBe(false);
    expect(await salvarProposta({ cotacaoId: "c-12", precos: [], freteCentavos: 0 })).toEqual(ACESSO_NEGADO);
  });

  it("resultado: venceu para o vencedor, nao_venceu para quem perdeu", async () => {
    // c-01: Alfa venceu; c-02: Beta venceu, Alfa perdeu
    expect(dados(await obterCotacaoFornecedor("c-01")).resultado).toBe("venceu");
    expect(dados(await obterCotacaoFornecedor("c-02")).resultado).toBe("nao_venceu");
  });

  it("entrada malformada devolve 'Entrada inválida'", async () => {
    expect(await salvarProposta({ cotacaoId: CENARIO.cotacaoAberta.id } as never))
      .toEqual({ ok: false, erros: {}, mensagem: "Entrada inválida" });
  });

  it("salvarProposta em cotação encerrada devolve 'O prazo desta cotação já passou'", async () => {
    const encerrada = dados(await listarConvites()).find((c) => c.status === "encerrada")!;
    const r = await salvarProposta({ cotacaoId: encerrada.cotacaoId, precos: [], freteCentavos: 0 });
    expect(erros(r)).toEqual({ geral: "O prazo desta cotação já passou" });
  });
});

describe("compliance", () => {
  beforeEach(() => entrarComo("compliance"));

  it("lista os alertas R1, R2 e R3 e filtra por regra e status", async () => {
    const todos = dados(await listarAlertas({}));
    expect(todos.map((a) => a.regra).sort()).toEqual(["R1", "R2", "R3"]);
    expect(dados(await listarAlertas({ regra: "R2" })).map((a) => a.regra)).toEqual(["R2"]);
    expect(dados(await listarAlertas({ status: "descartado" }))).toEqual([]);
  });

  it("filtro fora do contrato ou ausente: 'Entrada inválida', como na ação real", async () => {
    const INVALIDA = { ok: false, erros: {}, mensagem: "Entrada inválida" };
    expect(await listarAlertas({ status: "xyz" } as never)).toEqual(INVALIDA);
    expect(await listarAlertas({ regra: "R4" } as never)).toEqual(INVALIDA);
    expect(await listarAlertas(null as never)).toEqual(INVALIDA);
  });

  it("o detalhe traz evidências, cotações com propostas e histórico", async () => {
    const [primeiro] = dados(await listarAlertas({}));
    const d = dados(await obterAlerta(primeiro.id));
    expect(Object.keys(d).sort()).toEqual(["alerta", "cotacoes", "evidencias", "historico"]);
    expect(d.cotacoes.length).toBeGreaterThan(0);
    for (const c of d.cotacoes) expect(c.propostas.length).toBeGreaterThan(0);
  });

  it("Descartado e Procedente exigem justificativa; a mudança entra no histórico", async () => {
    const [alerta] = dados(await listarAlertas({}));
    expect(erros(await mudarStatusAlerta({ alertaId: alerta.id, para: "descartado" })))
      .toEqual({ justificativa: "Obrigatória para Descartado e Procedente" });
    expect(dados(await mudarStatusAlerta({ alertaId: alerta.id, para: "em_analise" }))).toEqual({ status: "em_analise" });
    expect(dados(await mudarStatusAlerta({ alertaId: alerta.id, para: "procedente", justificativa: "Padrão confirmado" })))
      .toEqual({ status: "procedente" });
    const { historico } = dados(await obterAlerta(alerta.id));
    expect(historico.map((h) => [h.de, h.para])).toEqual([["novo", "em_analise"], ["em_analise", "procedente"]]);
    expect(historico[1].justificativa).toBe("Padrão confirmado");
  });

  it("Procedente sem justificativa ou só com espaços é recusado", async () => {
    const [alerta] = dados(await listarAlertas({}));
    for (const justificativa of [undefined, "   "]) {
      expect(erros(await mudarStatusAlerta({ alertaId: alerta.id, para: "procedente", justificativa })))
        .toEqual({ justificativa: "Obrigatória para Descartado e Procedente" });
    }
  });

  it("mudar para o mesmo status é recusado e não entra no histórico", async () => {
    const [alerta] = dados(await listarAlertas({}));
    expect(erros(await mudarStatusAlerta({ alertaId: alerta.id, para: "novo" })))
      .toEqual({ para: "O alerta já está neste status" });
    expect(dados(await obterAlerta(alerta.id)).historico).toEqual([]);
  });
});

describe("cenário fictício", () => {
  it("não guarda senha de ninguém: usuários só têm id, nome, e-mail, papel e fornecedor", () => {
    expect(JSON.stringify(CENARIO).toLowerCase()).not.toMatch(/senha|password/);
    for (const u of CENARIO.usuarios) {
      expect(Object.keys(u).every((k) => ["id", "nome", "email", "papel", "fornecedorId"].includes(k))).toBe(true);
    }
  });

  it("usa só e-mails do domínio reservado exemplo.test", () => {
    for (const u of CENARIO.usuarios) expect(u.email).toMatch(/@exemplo\.test$/);
  });
});

describe("acesso por papel em todas as ações", () => {
  const doComprador = [
    () => listarCategorias(), () => listarFornecedores(), () => listarCotacoesComprador(),
    () => obterCotacaoComprador(CENARIO.cotacaoAberta.id),
    () => criarCotacao({ titulo: "T", categoriaId: "cat-1", prazo: "2099-01-01T00:00:00Z", itens: [{ descricao: "I", quantidade: 1 }], fornecedorIds: ["f-1", "f-2"] }),
    () => avaliarFornecedor({ cotacaoId: CENARIO.cotacaoParaAvaliar, nota: 4 }),
  ];
  const doFornecedor = [
    () => listarConvites(), () => obterCotacaoFornecedor(CENARIO.cotacaoAberta.id),
    () => salvarProposta({ cotacaoId: CENARIO.cotacaoAberta.id, precos: [], freteCentavos: 0 }),
  ];
  const doCompliance = [
    () => listarAlertas({}), () => obterAlerta("a-1"), () => mudarStatusAlerta({ alertaId: "a-1", para: "em_analise" }),
  ];
  const grupos = { comprador: doComprador, fornecedor: doFornecedor, compliance: doCompliance } as const;

  for (const [dono, acoes] of Object.entries(grupos)) {
    for (const outro of ["comprador", "fornecedor", "compliance"] as const) {
      if (outro === dono) continue;
      it(`ações de ${dono} chamadas como ${outro} devolvem 'Acesso negado'`, async () => {
        await entrarComo(outro);
        for (const acao of acoes) expect(await acao()).toEqual(ACESSO_NEGADO);
      });
    }
    it(`ações de ${dono} sem login devolvem 'Acesso negado'`, async () => {
      for (const acao of acoes) expect(await acao()).toEqual(ACESSO_NEGADO);
    });
  }
});

describe("encerramento pelo prazo no stub", () => {
  it("cotação vencida encerra na leitura: vencedor definido e resultado para cada fornecedor", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2030-01-01T12:00:00Z"));
    await entrarComo("comprador");
    const { id } = dados(await criarCotacao({
      titulo: "Prazo curto", categoriaId: "cat-1", prazo: "2030-01-01T12:05:00Z",
      itens: [{ descricao: "Item", quantidade: 2 }], fornecedorIds: ["f-1", "f-2"],
    }));
    await entrarComoFornecedor("Alfa Fixadores Ltda");
    dados(await salvarProposta({ cotacaoId: id, precos: [{ itemId: `${id}-i1`, precoUnitarioCentavos: 500 }], freteCentavos: 0 }));

    vi.setSystemTime(new Date("2030-01-01T12:06:00Z"));
    expect(dados(await obterCotacaoFornecedor(id))).toMatchObject({ status: "encerrada", resultado: "venceu" });
    expect(erros(await salvarProposta({ cotacaoId: id, precos: [{ itemId: `${id}-i1`, precoUnitarioCentavos: 400 }], freteCentavos: 0 })))
      .toEqual({ geral: "O prazo desta cotação já passou" });

    await entrarComoFornecedor("Beta Metais Ltda");   // convidada, mas não enviou proposta
    expect(dados(await obterCotacaoFornecedor(id))).toMatchObject({ status: "encerrada", resultado: null });

    await entrarComo("comprador");
    expect(dados(await obterCotacaoComprador(id))).toMatchObject({ status: "encerrada", vencedorId: "f-1", avaliacao: null });
  });
});

