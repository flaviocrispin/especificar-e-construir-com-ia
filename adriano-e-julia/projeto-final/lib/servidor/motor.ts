/**
 * Cliente do motor de regras (docs/contrato-motor.md, v1). O motor roda como Python Function na Vercel
 * (/api/motor/detectar) ou localmente com `npm run motor:local`. O segredo vai só no header, nunca no log.
 */
import "server-only";

export type RequisicaoMotor = { versao: 1; cotacoes: unknown[] };
export type AlertaMotor = {
  regra: "R1" | "R2" | "R3"; fingerprint: string; fornecedores: string[]; cotacoes: string[]; evidencias: Record<string, unknown>;
};
export type RespostaMotor = { versao: 1; vencedores: Record<string, string | null>; alertas: AlertaMotor[] };

function urlDoMotor(): string | null {
  if (process.env.MOTOR_URL) return process.env.MOTOR_URL;
  // Na Vercel, sem MOTOR_URL, usa o domínio de produção do próprio projeto.
  const producao = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return producao ? `https://${producao}/api/motor/detectar` : null;
}

export async function chamarMotor(requisicao: RequisicaoMotor, correlationId: string): Promise<RespostaMotor> {
  const url = urlDoMotor();
  const segredo = process.env.MOTOR_SECRET;
  if (!url || !segredo) throw new Error("motor não configurado (MOTOR_URL e MOTOR_SECRET)");
  const resposta = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-motor-secret": segredo, "x-correlation-id": correlationId },
    body: JSON.stringify(requisicao),
    signal: AbortSignal.timeout(8_000), // o cold start da função Python na Vercel fica bem abaixo disso
  });
  if (!resposta.ok) throw new Error(`motor respondeu ${resposta.status}`);
  const corpo = (await resposta.json()) as RespostaMotor;
  if (corpo?.versao !== 1 || typeof corpo.vencedores !== "object" || !Array.isArray(corpo.alertas)) {
    throw new Error("resposta do motor fora do contrato v1");
  }
  return corpo;
}
