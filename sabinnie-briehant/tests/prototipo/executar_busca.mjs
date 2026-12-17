// Usado por tests/test_prototipo.py: lê uma lista de filtros (JSON) na entrada
// padrão e devolve o resultado da busca do protótipo para cada um.
import { carregarLogica } from './carregar.mjs';

const { BASE, buscarEmpresas } = carregarLogica();
let entrada = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { entrada += c; });
process.stdin.on('end', () => {
  const saida = JSON.parse(entrada).map((f) => {
    const b = buscarEmpresas(BASE, f);
    const cnpj = (e) => e.cnpj.replace(/\D/g, '');
    return {
      ranking: b.resultado.ranking.map((r) => [cnpj(r.e), r.objetivo, r.contextual, r.total, r.faixa, r.iaPendente]),
      descartadas: b.resultado.descartadas.map((r) => cnpj(r.e)),
      incompletas: b.resultado.incompletas.map((r) => cnpj(r.e)),
      avisos: b.avisos,
      aproximado: b.aproximado,
    };
  });
  process.stdout.write(JSON.stringify(saida));
});
