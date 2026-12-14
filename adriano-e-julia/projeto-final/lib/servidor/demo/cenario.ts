/**
 * Usuários fictícios do acesso de demonstração (H17), usados pelas ações e pelo script `demo:restaurar`.
 * Nomes, e-mails (domínio reservado exemplo.test) e CNPJs são inventados. Não há senha aqui: ela vem de
 * DEMO_SENHA, só no servidor. Este arquivo não importa nada do Next, para o script rodar direto no Node.
 */
export type PapelDemo = "comprador" | "fornecedor" | "compliance";
export type UsuarioDemo = { id: string; nome: string; email: string; papel: PapelDemo; cnpj?: string };

export const USUARIOS_DEMO: UsuarioDemo[] = [
  { id: "comprador", nome: "Rafael Lima", email: "rafael.lima@exemplo.test", papel: "comprador" },
  { id: "compliance", nome: "Marina Souza", email: "marina.souza@exemplo.test", papel: "compliance" },
  { id: "alfa", nome: "Alfa Fixadores Ltda", email: "contato@alfa-fixadores.exemplo.test", papel: "fornecedor", cnpj: "90741238000160" },
  { id: "beta", nome: "Beta Metais Ltda", email: "contato@beta-metais.exemplo.test", papel: "fornecedor", cnpj: "90741256000142" },
  { id: "gama", nome: "Gama Ferragens Ltda", email: "contato@gama-ferragens.exemplo.test", papel: "fornecedor", cnpj: "90741274000124" },
  { id: "delta", nome: "Delta Suprimentos Ltda", email: "contato@delta-suprimentos.exemplo.test", papel: "fornecedor", cnpj: "90741292000106" },
];
