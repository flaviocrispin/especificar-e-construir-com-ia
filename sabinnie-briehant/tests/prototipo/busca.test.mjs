// Testes da busca do protótipo (docs/spec.md, 2.8). Rodar: node --test tests/prototipo
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carregarLogica } from './carregar.mjs';

const { BASE, MACRO_UFS, SEGS, buscarEmpresas, gerarResultado } = carregarLogica();
const nomes = (b) => b.resultado.ranking.map((r) => r.e.razao);
const F = (f = {}) => ({ macrorregiao: '', ufs: [], municipio: '', segmento_ou_cnae: '', portes: [], ...f });

test('a base do protótipo tem as 30 empresas da lista de demonstração', () => {
  assert.equal(BASE.length, 30);
  assert.equal(new Set(BASE.map((e) => e.cnpj)).size, 30);
});

test('sem filtros: 25 no ranking, 1º Hospital Vida Plena com 97, faixas 7/12/6', () => {
  const b = buscarEmpresas(BASE, F());
  assert.equal(b.resultado.ranking.length, 25);
  assert.equal(nomes(b)[0], 'Hospital Vida Plena');
  assert.equal(b.resultado.ranking[0].total, 97);
  const faixas = b.resultado.ranking.reduce((m, r) => ((m[r.faixa] = (m[r.faixa] || 0) + 1), m), {});
  assert.deepEqual(faixas, { alta: 7, 'média': 12, baixa: 6 });
  assert.deepEqual(b.avisos, []);
  assert.equal(b.aproximado, false);
});

test('busca padrão da tela (Sudeste / SP · Manufatura · EPP e Demais) não volta vazia', () => {
  const b = buscarEmpresas(BASE, F({ macrorregiao: 'Sudeste', ufs: ['SP'], segmento_ou_cnae: 'Manufatura', portes: ['EPP', 'DEMAIS'] }));
  assert.ok(b.resultado.ranking.length > 0);
  assert.equal(b.aproximado, false);
  for (const r of b.resultado.ranking) assert.equal(r.e.uf, 'SP');
});

test('macrorregião fora do Sudeste agora encontra empresas (Norte: 3)', () => {
  const b = buscarEmpresas(BASE, F({ macrorregiao: 'Norte' }));
  assert.equal(b.resultado.ranking.length, 3);
  for (const r of b.resultado.ranking) assert.ok(MACRO_UFS.Norte.includes(r.e.uf));
});

test('comparação tolerante: acento, maiúsculas, espaços, máscara de CNAE e sinônimo de porte', () => {
  const ref = nomes(buscarEmpresas(BASE, F({ ufs: ['SP'], municipio: 'São Paulo' })));
  assert.ok(ref.length > 0);
  assert.deepEqual(nomes(buscarEmpresas(BASE, F({ ufs: ['sp'], municipio: '  sao   PAULO ' }))), ref);
  const cnae = nomes(buscarEmpresas(BASE, F({ segmento_ou_cnae: '6201-5/01' })));
  assert.deepEqual(nomes(buscarEmpresas(BASE, F({ segmento_ou_cnae: '6201501' }))), cnae);
  assert.deepEqual(nomes(buscarEmpresas(BASE, F({ segmento_ou_cnae: 'saude' }))), nomes(buscarEmpresas(BASE, F({ segmento_ou_cnae: 'Saúde' }))));
  assert.deepEqual(nomes(buscarEmpresas(BASE, F({ portes: ['MEI'] }))), nomes(buscarEmpresas(BASE, F({ portes: ['ME'] }))));
});

test('município exige o nome inteiro: "Paulo" não pega São Paulo', () => {
  const b = buscarEmpresas(BASE, F({ municipio: 'Paulo' }));
  assert.equal(b.aproximado, true);
  assert.match(b.avisos[0], /município Paulo; filtro de município removido/);
});

test('sem match exato: relaxa em ordem, avisa cada passo e não volta vazio', () => {
  const b = buscarEmpresas(BASE, F({ ufs: ['SP'], municipio: 'Campinas', segmento_ou_cnae: 'Hotelaria' }));
  assert.equal(b.aproximado, true);
  assert.deepEqual(b.avisos, [
    'Nenhuma empresa no ranking para município Campinas; filtro de município removido',
    'Nenhuma empresa no ranking para UF SP; UF trocada pela macrorregião Sudeste',
    'Nenhuma empresa no ranking para macrorregião Sudeste; filtro de macrorregião removido',
  ]);
  assert.deepEqual(nomes(b), ['Hotel Serra Gaúcha', 'Pousada Recanto']);
});

test('UF prevalece sobre macrorregião incoerente, com aviso', () => {
  const b = buscarEmpresas(BASE, F({ macrorregiao: 'Sul', ufs: ['DF'] }));
  assert.equal(b.avisos[0], 'UF DF pertence ao Centro-Oeste; macrorregião Sul desconsiderada');
  for (const r of b.resultado.ranking) assert.equal(r.e.uf, 'DF');
});

test('propriedade: nenhuma combinação da tela termina vazia e os dados das empresas não mudam', () => {
  const antes = JSON.stringify(BASE);
  const regioes = ['', ...Object.keys(MACRO_UFS)];
  const ufs = ['', ...Object.values(MACRO_UFS).flat()];
  const segmentos = ['', ...Object.keys(SEGS), '6201-5/01', '47', '9999'];
  const portes = [[], ['ME'], ['EPP'], ['DEMAIS'], ['ME', 'EPP'], ['ME', 'DEMAIS'], ['EPP', 'DEMAIS'], ['ME', 'EPP', 'DEMAIS']];
  let n = 0;
  for (const macrorregiao of regioes) for (const uf of ufs) for (const seg of segmentos) for (const p of portes) {
    const b = buscarEmpresas(BASE, F({ macrorregiao, ufs: uf ? [uf] : [], segmento_ou_cnae: seg, portes: p }));
    assert.ok(b.resultado.ranking.length > 0, JSON.stringify({ macrorregiao, uf, seg, p }));
    assert.equal(b.aproximado, b.avisos.some((a) => a.startsWith('Nenhuma') || a.includes('não reconhecid')));
    n++;
  }
  assert.equal(JSON.stringify(BASE), antes);
  assert.ok(n > 4000);
});

test('nomes de propriedades do JavaScript não viram segmento, porte nem região', () => {
  for (const v of ['constructor', 'toString', '__proto__']) {
    const b = buscarEmpresas(BASE, F({ macrorregiao: v, segmento_ou_cnae: v, portes: [v] }));
    assert.equal(b.resultado.ranking.length, 25, v);
    assert.deepEqual(b.avisos, [
      `porte '${v}' não reconhecido; filtro de porte removido`,
      `macrorregião '${v}' não reconhecida; filtro de macrorregião removido`,
      `segmento '${v}' não reconhecido; filtro de segmento removido`,
    ]);
  }
});

test('R7: empate de aderência desempata por objetivo, depois capital, depois menor CNPJ', () => {
  const base = BASE.find((e) => e.razao === 'Plásticos Horizonte'); // objetivo 70 (abertura 2008), IA 24
  const empresa = (cnpj, extra) => ({ ...base, cnpj, razao: cnpj, ...extra });
  const ia = (pts) => ({ ...base.ia, pts });
  // B tem o MAIOR capital, mas objetivo menor: aberta em 2020 (6 anos, 10 em vez de 15) -> 65 + 15 = 80.
  const b = empresa('00.000.000/0001-01', { cap: 9e7, ab: '2020-01-01', ia: ia(15) });
  const a = empresa('00.000.000/0001-02', { cap: 1e7, ia: ia(10) }); // 70 + 10 = 80
  const c = empresa('00.000.000/0001-03', { cap: 2e7, ia: ia(10) }); // = A, capital maior
  const d = empresa('00.000.000/0001-00', { cap: 1e7, ia: ia(10) }); // = A, CNPJ menor
  const r = gerarResultado([b, a, c, d]).ranking;
  assert.deepEqual(r.map((x) => [x.total, x.objetivo]), [[80, 70], [80, 70], [80, 70], [80, 65]]);
  assert.deepEqual(r.map((x) => x.e.razao), [c.razao, d.razao, a.razao, b.razao]);
});

test('R1: CNAE secundário vale metade, arredondada para baixo', () => {
  const base = BASE.find((e) => e.razao === 'Plásticos Horizonte');
  const fora = { cod: '9511-8/00', desc: 'fora da tabela' };
  const pontosCnae = (s) => gerarResultado([{ ...base, p: fora, s }]).ranking[0].itens[0].pts;
  assert.equal(pontosCnae([]), 0);
  assert.equal(pontosCnae([{ cod: '4930-2/02', desc: 'Logística (15)' }]), 7);
  assert.equal(pontosCnae([{ cod: '0115-6/00', desc: 'Agronegócio (22)' }]), 11);
  assert.equal(pontosCnae([{ cod: '4930-2/02', desc: '' }, { cod: '2229-3/99', desc: 'Manufatura (30)' }]), 15);
});
