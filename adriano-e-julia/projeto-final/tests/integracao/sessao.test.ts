/** S2 (H1, H2, H17): ações reais de sessão, cadastro e demonstração, contra o Supabase local. */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("./cookies")).modulo);

import { pote } from "./cookies";
import { emailUnico, gerarCnpj, servico } from "./apoio";
import { cadastrarFornecedor, entrar, obterSessao, sair } from "@/lib/servidor/acoes/sessao";
import { entrarComoDemo, listarAcessosDemo } from "@/lib/servidor/acoes/demo";
import { garantirUsuariosDemo } from "@/lib/servidor/demo/usuarios";
import { USUARIOS_DEMO } from "@/lib/servidor/demo/cenario";

const SENHA_DEMO_TESTE = "senha-demo-de-teste";

afterEach(() => {
  pote.clear();
  vi.unstubAllEnvs();
});

function novoCadastro() {
  return { email: emailUnico("cad"), senha: "senha-segura-1", razaoSocial: "Fornecedora Teste Ltda", cnpj: gerarCnpj() };
}

describe("cadastrarFornecedor (H1)", () => {
  it("cria a conta como fornecedor e já deixa a pessoa entrar", async () => {
    const r = await cadastrarFornecedor(novoCadastro());
    expect(r).toEqual({ ok: true, dados: { papel: "fornecedor" } });
    const sessao = await obterSessao();
    expect(sessao.ok && sessao.dados?.papel).toBe("fornecedor");
    expect(sessao.ok && sessao.dados?.nome).toBe("Fornecedora Teste Ltda");
  });

  it("aceita o CNPJ com máscara e grava só os dígitos", async () => {
    const dados = novoCadastro();
    const comMascara = dados.cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
    expect((await cadastrarFornecedor({ ...dados, cnpj: comMascara })).ok).toBe(true);
    const { data } = await servico().from("fornecedores").select("cnpj").eq("cnpj", dados.cnpj);
    expect(data).toHaveLength(1);
  });

  it("CNPJ com dígito verificador errado: 'CNPJ inválido'", async () => {
    const r = await cadastrarFornecedor({ ...novoCadastro(), cnpj: "11.444.777/0001-62" });
    expect(r).toEqual({ ok: false, erros: { cnpj: "CNPJ inválido" } });
  });

  it("CNPJ já usado: 'CNPJ já cadastrado', sem criar conta", async () => {
    const primeiro = novoCadastro();
    await cadastrarFornecedor(primeiro);
    pote.clear();
    const segundo = { ...novoCadastro(), cnpj: primeiro.cnpj };
    expect(await cadastrarFornecedor(segundo)).toEqual({ ok: false, erros: { cnpj: "CNPJ já cadastrado" } });
    const { data } = await servico().auth.admin.listUsers({ perPage: 1000 });
    expect(data.users.some((u) => u.email === segundo.email)).toBe(false);
  });

  it("e-mail já usado: erro no campo e-mail", async () => {
    const primeiro = novoCadastro();
    await cadastrarFornecedor(primeiro);
    pote.clear();
    const r = await cadastrarFornecedor({ ...novoCadastro(), email: primeiro.email });
    expect(r).toEqual({ ok: false, erros: { email: "E-mail já cadastrado" } });
  });

  it("senha curta, e-mail e razão social vazios: erro em cada campo", async () => {
    const r = await cadastrarFornecedor({ email: "x", senha: "curta", razaoSocial: " ", cnpj: gerarCnpj() });
    expect(r.ok).toBe(false);
    expect(Object.keys(!r.ok ? r.erros : {}).sort()).toEqual(["email", "razaoSocial", "senha"]);
  });

  it("entrada malformada devolve 'Entrada inválida'", async () => {
    expect(await cadastrarFornecedor({} as never)).toEqual({ ok: false, erros: {}, mensagem: "Entrada inválida" });
  });
});

describe("entrar, sair e obterSessao (H2)", () => {
  it("entra com e-mail e senha certos, devolve o papel do banco; sair encerra a sessão", async () => {
    const dados = novoCadastro();
    await cadastrarFornecedor(dados);
    pote.clear();
    expect((await obterSessao())).toEqual({ ok: true, dados: null });

    expect(await entrar({ email: dados.email, senha: dados.senha })).toEqual({ ok: true, dados: { papel: "fornecedor" } });
    expect((await obterSessao()).ok).toBe(true);

    expect(await sair()).toEqual({ ok: true, dados: {} });
    expect(await obterSessao()).toEqual({ ok: true, dados: null });
  });

  it("senha errada ou e-mail desconhecido: mesma mensagem geral", async () => {
    const dados = novoCadastro();
    await cadastrarFornecedor(dados);
    pote.clear();
    for (const tentativa of [{ email: dados.email, senha: "errada-123" }, { email: emailUnico("x"), senha: "qualquer-123" }]) {
      expect(await entrar(tentativa)).toEqual({ ok: false, erros: { geral: "E-mail ou senha inválidos" } });
    }
  });

  it("cookie de sessão forjado não vale como sessão", async () => {
    pote.set("sb-127-auth-token", "base64-eyJhY2Nlc3NfdG9rZW4iOiJmYWxzbyJ9");
    expect(await obterSessao()).toEqual({ ok: true, dados: null });
  });
});

describe("acesso de demonstração (H17)", () => {
  beforeAll(async () => {
    await garantirUsuariosDemo(servico(), SENHA_DEMO_TESTE);
  });

  it("desabilitado: lista vazia e entrada recusada", async () => {
    vi.stubEnv("DEMO_HABILITADO", "false");
    vi.stubEnv("DEMO_SENHA", SENHA_DEMO_TESTE);
    expect(await listarAcessosDemo()).toEqual({ ok: true, dados: [] });
    expect(await entrarComoDemo("comprador")).toEqual({ ok: false, erros: { geral: "Acesso de demonstração indisponível" } });
    expect(await obterSessao()).toEqual({ ok: true, dados: null });
  });

  it("habilitado: um botão por usuário do cenário, sem e-mail nem senha", async () => {
    vi.stubEnv("DEMO_HABILITADO", "true");
    vi.stubEnv("DEMO_SENHA", SENHA_DEMO_TESTE);
    const r = await listarAcessosDemo();
    expect(r.ok && r.dados.map((a) => a.id)).toEqual(USUARIOS_DEMO.map((u) => u.id));
    expect(r.ok && r.dados[0]).toEqual({ id: "comprador", rotulo: "Comprador: Rafael Lima", papel: "comprador" });
    expect(JSON.stringify(r)).not.toMatch(/@|senha/i);
  });

  it("entra como o usuário clicado, com o papel vindo do banco", async () => {
    vi.stubEnv("DEMO_HABILITADO", "true");
    vi.stubEnv("DEMO_SENHA", SENHA_DEMO_TESTE);
    for (const [id, papel] of [["compliance", "compliance"], ["alfa", "fornecedor"], ["comprador", "comprador"]] as const) {
      pote.clear();
      expect(await entrarComoDemo(id)).toEqual({ ok: true, dados: { papel } });
      const s = await obterSessao();
      expect(s.ok && s.dados?.papel).toBe(papel);
    }
  });

  it("id desconhecido, ou sem DEMO_SENHA no servidor: indisponível", async () => {
    vi.stubEnv("DEMO_HABILITADO", "true");
    vi.stubEnv("DEMO_SENHA", SENHA_DEMO_TESTE);
    expect(await entrarComoDemo("nao-existe")).toEqual({ ok: false, erros: { geral: "Acesso de demonstração indisponível" } });
    vi.stubEnv("DEMO_SENHA", "");
    expect(await entrarComoDemo("comprador")).toEqual({ ok: false, erros: { geral: "Acesso de demonstração indisponível" } });
  });
});
