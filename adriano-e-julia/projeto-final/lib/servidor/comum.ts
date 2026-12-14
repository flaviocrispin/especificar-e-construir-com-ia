/**
 * Utilidades das Server Actions, usadas pelas ações reais e pelos stubs: respostas padronizadas do contrato
 * (docs/contrato-acoes.md) e checagem do formato da entrada, que chega do navegador e não é confiável.
 */
/** Objetos novos a cada chamada, para nenhuma alteração vazar entre requisições. */
export const acessoNegado = () => ({ ok: false as const, erros: {}, mensagem: "Acesso negado" });
export const entradaInvalida = () => ({ ok: false as const, erros: {}, mensagem: "Entrada inválida" });

export const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
export const ehTexto = (v: unknown): v is string => typeof v === "string";
/** Dinheiro e quantidades: inteiros dentro do intervalo exato do JavaScript (até 2^53 − 1). */
export const ehInteiroSeguro = (v: unknown): v is number => Number.isSafeInteger(v);
/** Ids do banco são UUID: um id malformado é tratado como inexistente, sem consultar o banco. */
export const ehUuid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
