import { classificarChave } from "./core/index.js";
import { mensagens } from "./core/mensagens.js";

const uso = 'Uso: node src/cli.js validar "<chave>"';
const [comando, chave] = process.argv.slice(2);

if (comando === "validar" && process.argv.length === 4) {
  const resultado = classificarChave(chave);
  console.log(`Tipo: ${resultado.tipo ?? "desconhecido"}`);
  console.log(`Válida: ${resultado.valida ? "sim" : "não"}`);

  if (resultado.valida) {
    console.log(`Normalizada: ${resultado.normalizada}`);
    console.log(`Formatada: ${resultado.formatada}`);
  } else {
    console.log(`Motivo: ${mensagens[resultado.motivo]}`);
  }
} else if (process.argv.length === 3 && (comando === "--help" || comando === "-h")) {
  console.log(uso);
} else {
  console.error(uso);
  process.exitCode = 1;
}
