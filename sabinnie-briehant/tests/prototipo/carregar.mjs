// Carrega a lógica de busca e score do protótipo (docs/prototipo/Main.dc.html)
// sem o runtime do Claude Design: executa só o trecho entre os marcadores.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const ARQUIVO = path.join(RAIZ, 'docs', 'prototipo', 'Main.dc.html');
const INICIO = '/* LOGICA-INICIO */';
const FIM = '/* LOGICA-FIM */';

export function carregarLogica(arquivo = ARQUIVO) {
  const html = fs.readFileSync(arquivo, 'utf8');
  const a = html.indexOf(INICIO);
  const b = html.indexOf(FIM);
  if (a < 0 || b < a) throw new Error(`Marcadores ${INICIO} / ${FIM} não encontrados em ${arquivo}`);
  // Mesmo contexto do teste (arrays comparáveis com deepStrictEqual), mas dentro de
  // uma função, para as constantes não vazarem para o escopo global.
  return vm.runInThisContext(
    '(function(){' + html.slice(a, b) +
    ';return {BASE,MACRO_UFS,SEGS,HOJE,normalizar,buscarEmpresas,gerarResultado};})()',
    { filename: arquivo },
  );
}
