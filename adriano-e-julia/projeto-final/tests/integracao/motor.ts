/** Sobe o motor Python real (o mesmo handler da Vercel) numa porta livre, para os testes de encerramento. */
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer } from "node:net";

async function portaLivre(): Promise<number> {
  return new Promise((ok) => {
    const s = createServer().listen(0, "127.0.0.1", () => {
      const porta = (s.address() as { port: number }).port;
      s.close(() => ok(porta));
    });
  });
}

export async function subirMotor(): Promise<{ url: string; segredo: string; parar: () => void }> {
  const porta = await portaLivre();
  const segredo = randomUUID();
  const processo: ChildProcess = spawn(".venv/bin/python", ["scripts/motor_local.py"], {
    env: { ...process.env, MOTOR_SECRET: segredo, MOTOR_PORTA: String(porta) }, stdio: "ignore",
  });
  const url = `http://127.0.0.1:${porta}/api/motor/detectar`;
  for (let i = 0; i < 50; i++) {
    try {
      await fetch(url, { method: "POST" });
      return { url, segredo, parar: () => processo.kill() };
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  processo.kill();
  throw new Error("o motor local não subiu");
}
