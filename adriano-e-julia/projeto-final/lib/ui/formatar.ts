/**
 * F1 (H2): conversões de tela. Dinheiro trafega em centavos inteiros (docs/contrato-acoes.md);
 * aqui só se converte para exibir e o que a pessoa digita. Nada passa por float.
 */

function agruparMilhares(digitos: string): string {
  return digitos.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** 12880 → "R$ 128,80". */
export function formatarCentavos(centavos: number): string {
  const sinal = centavos < 0 ? "-" : "";
  const abs = Math.abs(Math.trunc(centavos));
  const reais = Math.floor(abs / 100);
  const resto = abs % 100;
  return `${sinal}R$ ${agruparMilhares(String(reais))},${String(resto).padStart(2, "0")}`;
}

/** Centavos sem o prefixo, para preencher um campo: 12880 → "128,80". */
export function centavosParaCampo(centavos: number): string {
  return formatarCentavos(centavos).replace("R$ ", "").replace(/\./g, "");
}

const COM_MILHAR = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/;
const SEM_MILHAR = /^\d+(,\d{1,2})?$/;

/** "128,80" → 12880; "1.842,40" → 184240. Texto vazio ou inválido → null. */
export function reaisParaCentavos(texto: string): number | null {
  const limpo = texto.trim().replace(/^R\$\s*/, "");
  if (!COM_MILHAR.test(limpo) && !SEM_MILHAR.test(limpo)) return null;
  const [inteiro, decimal = ""] = limpo.replace(/\./g, "").split(",");
  const centavos = Number(inteiro) * 100 + Number(decimal.padEnd(2, "0"));
  return Number.isSafeInteger(centavos) ? centavos : null;
}

/** Quanto `valor` fica acima de `base`, só para exibir: (293000, 280000) → "+4,64%". */
export function formatarDiferenca(valor: number, base: number): string {
  const centesimos = Math.round(((valor - base) * 10000) / base);
  const sinal = centesimos < 0 ? "-" : "+";
  const abs = Math.abs(centesimos);
  return `${sinal}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, "0")}%`;
}

/**
 * Fração decimal em texto, como o motor devolve (Decimal → string), para percentual com vírgula,
 * arredondando meio para cima sem passar por float: ("0.001630") → "0,16%"; ("0.80", 0) → "80%".
 */
export function fracaoParaPercentual(fracao: string, casas = 2): string {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(fracao.trim());
  if (!m) return fracao;
  const decimal = (m[2] ?? "").padEnd(casas + 3, "0");
  let n = Number(m[1] + decimal.slice(0, casas + 2));
  if (Number(decimal[casas + 2]) >= 5) n += 1;
  const texto = String(n).padStart(casas + 1, "0");
  const inteiro = texto.slice(0, texto.length - casas);
  return casas > 0 ? `${inteiro},${texto.slice(texto.length - casas)}%` : `${inteiro}%`;
}

const DATA_HORA = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** ISO em UTC → "12/12/2026, 18:00", sempre no horário de Brasília. */
export function formatarDataHora(iso: string): string {
  return DATA_HORA.format(new Date(iso));
}

/**
 * Valor de <input type="datetime-local"> → ISO em UTC (termina em Z). Deve rodar no navegador,
 * para usar o fuso de quem digitou. Campo vazio → "" (o servidor devolve erros.prazo).
 */
export function campoParaIso(valor: string): string {
  return valor ? new Date(valor).toISOString() : "";
}
