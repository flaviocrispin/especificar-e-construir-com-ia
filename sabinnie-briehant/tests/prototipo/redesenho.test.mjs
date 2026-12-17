// Testes do redesenho para o teste de usabilidade (docs/prototipo/Redesenho.dc.html).
// O redesenho tem visual e cenários próprios, mas a lista e a busca têm de ser as do código.
// Rodar: node --test tests/prototipo
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ARQUIVO, carregarLogica } from './carregar.mjs';

const REDESENHO = path.join(path.dirname(ARQUIVO), 'Redesenho.dc.html');
const ref = carregarLogica(); // protótipo principal, já comparado com o Python em tests/test_prototipo.py
// Arrays criados em outro contexto vm não são deepStrictEqual; compara pelo JSON.
const igual = (a, b, msg) => assert.equal(JSON.stringify(a), JSON.stringify(b), msg);
const lerHtml = (arq) => fs.readFileSync(arq, 'utf8').replace(/\r\n/g, '\n');
const bloco = (h) => h.slice(h.indexOf('/* LOGICA-INICIO */'), h.indexOf('/* LOGICA-FIM */'));

// Roda o componente inteiro sem o runtime do Claude Design: DCLogic mínimo e relógio manual.
function carregarComponente() {
  const html = lerHtml(REDESENHO);
  const scr = html.slice(html.indexOf('data-dc-script'));
  const code = scr.slice(scr.indexOf('>') + 1, scr.lastIndexOf('</script>'));
  const timers = [];
  const ctx = { setTimeout: (fn) => (timers.push(fn), timers.length), clearTimeout() {}, console };
  vm.createContext(ctx);
  vm.runInContext(
    'class DCLogic{constructor(p){this.props=p||{};}setState(u){const v=typeof u==="function"?u(this.state):u;this.state={...this.state,...v};}}' +
      code + ';globalThis.Component=Component;',
    ctx,
  );
  // Abre a tela num cenário, deixa todas as respostas da IA chegarem e clica em "Reordenar agora".
  return (cenario = 'Normal') => {
    timers.length = 0;
    const c = new ctx.Component({ cenario });
    c.componentDidMount();
    while (timers.length) timers.shift()();
    const v = c.renderVals();
    if (v.mudouOrdem) v.reordenar();
    return c;
  };
}

test('o redesenho usa o mesmo bloco de lógica e a mesma lista do protótipo principal', () => {
  assert.equal(bloco(lerHtml(REDESENHO)), bloco(lerHtml(ARQUIVO)));
  assert.equal(carregarLogica(REDESENHO).BASE.length, 30);
});

test('sem filtros: o ranking da tela é o do código, na mesma ordem e com os mesmos totais', () => {
  const v = carregarComponente()().renderVals();
  const g = ref.gerarResultado(ref.BASE, true);
  igual(v.linhas.map((l) => l.razao), g.ranking.map((a) => a.e.razao));
  igual(v.linhas.map((l) => l.total), g.ranking.map((a) => a.total));
  igual(v.incompletas.map((x) => x.razao), g.incompletas.map((a) => a.e.razao));
  assert.equal(v.temAvisos, false);
});

test('filtros da tela dão o mesmo resultado e os mesmos avisos da busca do código, nunca vazio', () => {
  const c = carregarComponente()();
  const MAC = ['', ...Object.keys(ref.MACRO_UFS)];
  // Cada combinação renderiza a tela inteira, com as contagens de todas as opções; por isso a
  // amostra é menor que a do busca.test.mjs, mas cobre os mesmos casos de borda: UF fora da
  // macrorregião, UF sem empresa, município sem acento e parcial, CNAE inexistente e porte parcial.
  const UFS = ['', 'SP', 'DF', 'AC'];
  const SEG = ['', 'Hotelaria', 'Jurídico', 'Saúde'];
  const MUN = ['', 'campinas ', 'Paulo'];
  const CNAE = ['', '86', '9999'];
  const PORTES = [{ ME: true, EPP: true, DEMAIS: true }, { ME: true, EPP: false, DEMAIS: false }];
  let n = 0;
  for (const macro of MAC) for (const uf of UFS) for (const seg of SEG) for (const mun of MUN) for (const cnae of CNAE) for (const porte of PORTES) {
    c.state.f = { ...c.state.f, macro, uf, seg, mun, cnae, porte };
    const v = c.renderVals();
    const marcados = ['DEMAIS', 'EPP', 'ME'].filter((k) => porte[k]);
    const fb = {
      macrorregiao: macro || null, ufs: uf ? [uf] : [], municipio: mun.trim() || null,
      segmento_ou_cnae: cnae || seg || null, portes: marcados.length === 3 ? [] : marcados,
    };
    const b = ref.buscarEmpresas(ref.BASE, fb, true);
    const msg = JSON.stringify(fb);
    igual(v.linhas.map((l) => l.razao).sort(), b.resultado.ranking.map((a) => a.e.razao).sort(), msg);
    assert.ok(v.linhas.length > 0, 'vazio: ' + msg);
    igual(v.avisos, b.avisos, msg);
    assert.equal(v.aproximado, b.aproximado, msg);
    n++;
  }
  assert.equal(n, 1728);
});

test('Hotelaria em Campinas: aviso de município removido e os dois hotéis da lista', () => {
  const c = carregarComponente()();
  let v = c.renderVals();
  v.on.mun({ target: { value: 'Campinas' } });
  v = c.renderVals();
  v.on.seg({ target: { value: 'Hotelaria' } });
  v = c.renderVals();
  assert.equal(v.aproximado, true);
  igual(v.avisos, ['Nenhuma empresa no ranking para município Campinas; filtro de município removido']);
  igual(v.linhas.map((l) => l.razao), ['Hotel Serra Gaúcha', 'Pousada Recanto']);
});

test('IA indisponível: notas iguais ao score objetivo do código (alternativa A)', () => {
  const v = carregarComponente()('IA indisponível').renderVals();
  igual(v.linhas.map((l) => l.total), ref.gerarResultado(ref.BASE, false).ranking.map((a) => a.total));
});

test('dossiê abre para todas as empresas sem mostrar "undefined"', () => {
  const c = carregarComponente()();
  for (const l of c.renderVals().linhas) {
    c.state.sel = l.cnpj;
    c.state.cmp = [l.cnpj];
    assert.ok(!JSON.stringify(c.renderVals().d).includes('undefined'), l.razao);
  }
});

test('desmarcar o último porte volta a marcar todos, em vez de esvaziar a lista', () => {
  const c = carregarComponente()();
  for (const i of [0, 1, 2]) c.renderVals().opt.porte[i].on();
  const v = c.renderVals();
  assert.ok(v.opt.porte.every((o) => o.checked));
  assert.equal(v.nVis, 25);
});
