/*
 * Parâmetros de URL (usados pelas pranchetas em pranchetas.html):
 *   sobreposicao=inline|painel  alternativa de sobreposição (padrão: inline)
 *   cenario=sobreposicao        cadastra a faixa do critério 1.4 ao abrir
 *   painel=aberto               abre o painel de sobreposições (alternativa painel)
 *   aba=tabela|simular|historico
 */
(() => {
  const TODAY = '2026-12-10';
  const Q = new URLSearchParams(location.search);
  const MODS = { eco: 'Econômico', exp: 'Expresso' };
  const ECO = [
    { id: 1, cepIni: '01000-000', cepFim: '09999-999', pIni: 0, pFim: 1, valor: 15.9, prazo: 3, ts: 1 },
    { id: 2, cepIni: '01000-000', cepFim: '09999-999', pIni: 1, pFim: 5, valor: 22.5, prazo: 4, ts: 2 },
    { id: 3, cepIni: '20000-000', cepFim: '28999-999', pIni: 0, pFim: 1, valor: 24.9, prazo: 6, ts: 3 },
    { id: 4, cepIni: '20000-000', cepFim: '28999-999', pIni: 1, pFim: 5, valor: 31.4, prazo: 7, ts: 4 }
  ];
  const EXP = [
    { id: 11, cepIni: '01000-000', cepFim: '09999-999', pIni: 0, pFim: 1, valor: 27.9, prazo: 1, ts: 5 },
    { id: 12, cepIni: '01000-000', cepFim: '09999-999', pIni: 1, pFim: 5, valor: 36, prazo: 2, ts: 6 },
    { id: 13, cepIni: '20000-000', cepFim: '28999-999', pIni: 0, pFim: 1, valor: 39.9, prazo: 2, ts: 7 }
  ];
  const HIST = [
    { when: '08/12/2026 14:32', who: 'Marina Alves', mod: 'Expresso', op: 'Faixa criada', detail: '20000-000 – 28999-999 · até 1 kg', before: '—', after: 'R$ 39,90 · 2 dias', vig: 'Imediata' },
    { when: '02/12/2026 09:10', who: 'Rafael Souza', mod: 'Econômico', op: 'Faixa alterada', detail: '01000-000 – 09999-999 · 1 a 5 kg', before: 'R$ 21,00 · 4 dias', after: 'R$ 22,50 · 4 dias', vig: 'Imediata' }
  ];

  const clone = o => JSON.parse(JSON.stringify(o));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const kgs = v => String(Math.round(v * 100) / 100).replace('.', ',');
  const pesoTxt = r => r.pIni === 0 ? 'até ' + kgs(r.pFim) + ' kg' : kgs(r.pIni) + ' a ' + kgs(r.pFim) + ' kg';
  const cepTxt = r => r.cepIni + ' – ' + r.cepFim;
  const cepN = s => parseInt(String(s).replace(/\D/g, ''), 10);
  const cepOk = s => /^\d{5}-?\d{3}$/.test(String(s).trim());
  const cepFmt = n => { const d = String(n).padStart(8, '0'); return d.slice(0, 5) + '-' + d.slice(5); };
  const num = s => { const t = String(s ?? '').trim().replace(',', '.'); return t === '' ? NaN : Number(t); };
  const r2 = v => Math.round(v * 100) / 100;
  const fmtD = iso => iso.split('-').reverse().join('/');
  const dias = n => n + (n === 1 ? ' dia útil' : ' dias úteis');
  const short = (v, p) => money(v) + ' · ' + p + (p === 1 ? ' dia' : ' dias');
  const nowTxt = () => { const d = new Date(); return '10/12/2026 ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  const ICON = {
    x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"></path></svg>',
    plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round"><path d="M5 12h14M12 5v14"></path></svg>',
    alert: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"></path><path d="M12 9v4M12 17h.01"></path></svg>',
    table: '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M3 9h18M3 15h18M9 3v18"></path></svg>'
  };

  // Faixas que valem na data (sem data: todas, inclusive as agendadas).
  // r.fim: data em que a faixa deixa de valer porque uma faixa igual a substitui (substituição agendada).
  const vale = (r, date) => (!r.start || r.start <= date) && (!r.fim || date < r.fim);
  const vigentes = (rows, date) => date ? rows.filter(r => vale(r, date)) : rows;
  const cruzam = (a, b) => cepN(a.cepIni) <= cepN(b.cepFim) && cepN(b.cepIni) <= cepN(a.cepFim) && a.pIni < b.pFim && b.pIni < a.pFim;
  const mesmaFaixa = (a, b) => cepN(a.cepIni) === cepN(b.cepIni) && cepN(a.cepFim) === cepN(b.cepFim) && a.pIni === b.pIni && a.pFim === b.pFim;

  function overlaps(rows, date) {
    rows = vigentes(rows, date);
    const out = [];
    for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
      const a = rows[i], b = rows[j];
      if (cruzam(a, b)) {
        const [w, l] = a.ts > b.ts ? [a, b] : [b, a];
        out.push({ w, l, trecho: cepFmt(Math.max(cepN(a.cepIni), cepN(b.cepIni))) + ' – ' + cepFmt(Math.min(cepN(a.cepFim), cepN(b.cepFim))) + ' · ' + pesoTxt({ pIni: Math.max(a.pIni, b.pIni), pFim: Math.min(a.pFim, b.pFim) }) });
      }
    }
    return out;
  }

  // r.ts é a ordem de cadastro (uma substituição conta como cadastro novo); edição e reajuste
  // não a mudam. A faixa r fica sem efeito quando faixas cadastradas depois cobrem, juntas, todo o
  // seu intervalo de CEP e de peso. Divide r em células pelos limites dessas
  // faixas e verifica se cada célula está coberta por alguma delas.
  function semEfeito(r, rows) {
    const ws = rows.filter(o => o.id !== r.id && o.ts > r.ts && cruzam(o, r));
    if (!ws.length) return false;
    const c0 = cepN(r.cepIni), c1 = cepN(r.cepFim) + 1;
    const cs = [...new Set([c0, c1, ...ws.flatMap(o => [cepN(o.cepIni), cepN(o.cepFim) + 1])])].filter(x => x >= c0 && x <= c1).sort((x, y) => x - y);
    const ps = [...new Set([r.pIni, r.pFim, ...ws.flatMap(o => [o.pIni, o.pFim])])].filter(x => x >= r.pIni && x <= r.pFim).sort((x, y) => x - y);
    for (let i = 0; i < cs.length - 1; i++) for (let j = 0; j < ps.length - 1; j++) {
      const c = cs[i], p = (ps[j] + ps[j + 1]) / 2;
      if (!ws.some(o => cepN(o.cepIni) <= c && c <= cepN(o.cepFim) && o.pIni < p && p <= o.pFim)) return false;
    }
    return true;
  }

  function validateForm(f, rows) {
    const e = {};
    if (f.editId) return validateEdit(f, rows);
    if (!cepOk(f.cepIni)) e.cepIni = 'CEP inválido. Use o formato 00000-000';
    if (!cepOk(f.cepFim)) e.cepFim = 'CEP inválido. Use o formato 00000-000';
    else if (!e.cepIni && cepN(f.cepFim) < cepN(f.cepIni)) e.cepFim = 'O CEP final não pode ser menor que o inicial';
    const pi = num(f.pIni), pf = num(f.pFim);
    if (isNaN(pi) || pi < 0) e.pIni = 'Informe um peso válido';
    if (isNaN(pf) || pf < 0) e.pFim = 'Informe um peso válido';
    else if (!e.pIni && pf <= pi) e.pFim = 'O peso final deve ser maior que o inicial';
    if (f.date && f.date < TODAY) e.date = 'A data de início não pode estar no passado';
    Object.assign(e, validateValores(f));
    return e;
  }

  // Faixa igual (mesmo CEP e mesmo peso) já cadastrada na modalidade: a mais recente que ainda não
  // tem substituição marcada.
  function faixaIgual(f, rows) {
    const alvo = { cepIni: f.cepIni, cepFim: f.cepFim, pIni: num(f.pIni), pFim: num(f.pFim) };
    return rows.filter(r => mesmaFaixa(r, alvo) && !r.fim).sort((a, b) => b.ts - a.ts)[0] || null;
  }

  function validateValores(f) {
    const e = {};
    const v = num(f.valor);
    if (isNaN(v)) e.valor = 'Informe o valor'; else if (v < 0) e.valor = 'O valor não pode ser negativo';
    const p = num(f.prazo);
    if (isNaN(p) || !Number.isInteger(p)) e.prazo = 'Informe o prazo em dias úteis inteiros'; else if (p < 0) e.prazo = 'O prazo não pode ser negativo';
    return e;
  }

  // Edição: só valor, prazo e início da vigência. Os limites de CEP e de peso não mudam.
  function validateEdit(f, rows) {
    const e = validateValores(f), r = rows.find(x => x.id === f.editId);
    if (f.date && f.date < TODAY) e.date = 'A data de início não pode estar no passado';
    if (!Object.keys(e).length && r && r2(num(f.valor)) === r.valor && num(f.prazo) === r.prazo && !r.pending)
      e.geral = 'Nada foi alterado. Mude o valor ou o prazo antes de salvar.';
    return e;
  }

  function simulate(q, rows) {
    if (!cepOk(q.cep)) return { kind: 'err', text: 'CEP inválido. Informe um CEP no formato 00000-000.' };
    const peso = num(q.peso);
    if (isNaN(peso) || peso <= 0) return { kind: 'err', text: 'Informe um peso real maior que zero.' };
    const c = num(q.c), l = num(q.l), a = num(q.a);
    const cub = c > 0 && l > 0 && a > 0 ? r2(c * l * a / 6000) : 0;
    const pc = Math.max(peso, cub), date = q.date || TODAY, cn = cepN(q.cep);
    const res = [];
    ['eco', 'exp'].forEach(m => {
      const cands = rows[m].filter(r => cn >= cepN(r.cepIni) && cn <= cepN(r.cepFim) && pc > r.pIni && pc <= r.pFim && vale(r, date));
      if (!cands.length) return;
      const r = cands.reduce((x, y) => y.ts > x.ts ? y : x);
      const pend = r.pending && r.pending.date <= date;
      res.push({
        mod: MODS[m], valor: money(pend ? r.pending.valor : r.valor), prazo: dias(pend ? r.pending.prazo : r.prazo),
        faixa: cepTxt(r) + ' · ' + pesoTxt(r),
        note: pend ? 'Valor agendado, vigente a partir de ' + fmtD(r.pending.date) : (cands.length > 1 ? 'Sobreposição: vale a faixa cadastrada por último' : '')
      });
    });
    return { kind: res.length ? 'ok' : 'none', res, cep: q.cep, pesoTxt: kgs(pc) + ' kg', pesoBase: pc === peso ? 'peso real' : 'peso cubado', detail: 'Real ' + kgs(peso) + ' kg · cubado ' + kgs(cub) + ' kg' };
  }

  const panelMode = Q.get('sobreposicao') === 'painel';
  const S = {
    tab: 'tabela', mod: 'eco', rows: { eco: clone(ECO), exp: clone(EXP) }, sel: {}, form: null, fe: {}, bulk: null, toast: null, ovOpen: false,
    sim: { cep: '04538-133', peso: '0,8', c: '20', l: '15', a: '10', date: '' }, simQ: null, hist: clone(HIST), histOpen: {}, histMod: 'all', seq: 100
  };
  let toastTimer, pinToast = false;
  const setToast = t => {
    clearTimeout(toastTimer); S.toast = t;
    if (!pinToast) toastTimer = setTimeout(() => { S.toast = null; renderLayer(); }, 7000);
    pinToast = false;
  };

  const curRows = () => S.rows[S.mod];
  const selCount = () => curRows().filter(r => S.sel[r.id]).length;

  function preview() {
    const b = S.bulk, d = num(b.valor) || 0, pd = num(b.prazo || '0') || 0;
    return curRows().filter(r => S.sel[r.id]).map(r => {
      const nv = r2(b.tipo === '%' ? r.valor * (1 + d / 100) : r.valor + d), np = r.prazo + pd;
      return { r, nv, np, badV: nv < 0, badP: np < 0 };
    });
  }
  function ruleText() {
    const b = S.bulk, d = num(b.valor) || 0, pd = num(b.prazo || '0') || 0;
    const v = b.tipo === '%' ? (d >= 0 ? '+' : '') + kgs(d) + '% no valor' : (d >= 0 ? '+ ' : '− ') + money(Math.abs(d)) + ' no valor';
    const p = pd ? (pd > 0 ? '+' : '') + pd + (Math.abs(pd) === 1 ? ' dia útil' : ' dias úteis') + ' no prazo' : 'prazo sem alteração';
    return v + ', ' + p;
  }

  /* ---------- views ---------- */
  const field = (obj, key, label, err, opts = {}) => `
    <div class="field">
      <label for="${obj}-${key}">${label}</label>
      <input class="input${err ? ' has-err' : ''}" id="${obj}-${key}" data-bind="${obj}.${key}" value="${esc(S[obj][key])}"${opts.type ? ` type="${opts.type}"` : ''}${opts.placeholder ? ` placeholder="${opts.placeholder}"` : ''}${opts.style ? ` style="${opts.style}"` : ''}>
      ${err ? `<span class="field-err">${esc(err)}</span>` : ''}
      ${opts.help ? `<span class="field-help">${opts.help}</span>` : ''}
    </div>`;

  function viewTabela() {
    // As etiquetas refletem o que vale hoje: uma faixa agendada ainda não substitui nenhuma.
    const rows = curRows(), ov = overlaps(rows, TODAY), n = selCount();
    const vig = vigentes(rows, TODAY), full = new Set(vig.filter(r => semEfeito(r, vig)).map(r => r.id));
    const win = new Set(ov.map(o => o.w.id)), lose = new Set(ov.map(o => o.l.id));
    const rowsHtml = rows.map(r => {
      const tags = [];
      if (!r.start) tags.push(['Vigente', 'tag-accent-2']);
      if (!panelMode && full.has(r.id)) tags.push(['Substituída (sem efeito)', 'tag-neutral']);
      else if (!panelMode) {
        if (win.has(r.id)) tags.push(['Vale no trecho em comum', 'tag-accent']);
        if (lose.has(r.id)) tags.push(['Substituída em parte', 'tag-neutral']);
      }
      if (r.start) tags.push(['Vale a partir de ' + fmtD(r.start), 'tag-outline']);
      if (r.fim) tags.push(['Substituída em ' + fmtD(r.fim), 'tag-outline']);
      if (r.pending) tags.push(['Agendado ' + money(r.pending.valor) + ' em ' + fmtD(r.pending.date).slice(0, 5), 'tag-accent']);
      return `<label class="grid-row${S.sel[r.id] ? ' is-sel' : ''}">
        <input type="checkbox" class="check" data-change="row" data-id="${r.id}"${S.sel[r.id] ? ' checked' : ''} aria-label="Selecionar faixa">
        <span class="c-cep"><span class="cell-label">Faixa de CEP</span>${cepTxt(r)}</span>
        <span class="c-peso"><span class="cell-label">Peso</span>${pesoTxt(r)}</span>
        <span class="c-valor"><span class="cell-label">Valor</span><strong>${money(r.valor)}</strong></span>
        <span class="c-prazo"><span class="cell-label">Prazo</span>${dias(r.prazo)}</span>
        <span class="c-status tags">${tags.map(([l, c]) => `<span class="tag ${c}">${l}</span>`).join('')}</span>
        <span class="c-acao"><button type="button" class="btn btn-ghost" data-action="editRow" data-id="${r.id}" aria-label="Editar faixa ${cepTxt(r)} · ${pesoTxt(r)}">Editar</button></span>
      </label>`;
    }).join('');
    return `
      <div class="page-head">
        <div class="page-title"><h1>Tabelas de frete</h1><p>Faixas de CEP × peso, com valor e prazo, para cada modalidade.</p></div>
        <button class="btn btn-primary" data-action="openForm">${ICON.plus}<span>Nova faixa</span></button>
      </div>
      <div class="toolbar">
        <div class="seg" role="radiogroup" aria-label="Modalidade">
          <label class="seg-opt"><input type="radio" name="mod" value="eco" data-change="mod"${S.mod === 'eco' ? ' checked' : ''}><span>Econômico · ${S.rows.eco.length}</span></label>
          <label class="seg-opt"><input type="radio" name="mod" value="exp" data-change="mod"${S.mod === 'exp' ? ' checked' : ''}><span>Expresso · ${S.rows.exp.length}</span></label>
        </div>
        ${n ? `<div class="selbar"><strong>${n} ${n === 1 ? 'faixa selecionada' : 'faixas selecionadas'}</strong>
          <button class="btn btn-ghost" data-action="clearSel">Limpar</button>
          <button class="btn btn-primary" data-action="openBulk">Reajustar selecionadas</button></div>` : ''}
      </div>
      ${panelMode && ov.length ? `<div class="banner">${ICON.alert}<span>${ov.length} ${ov.length === 1 ? 'sobreposição' : 'sobreposições'} nesta tabela. No trecho em comum, vale a faixa cadastrada por último.</span>
        <button class="btn btn-secondary" data-action="ovToggle">Revisar sobreposições</button></div>` : ''}
      ${rows.length ? `
        <div class="table-card">
          <div class="grid-row grid-head">
            <input type="checkbox" class="check" data-change="all"${n === rows.length ? ' checked' : ''} aria-label="Selecionar todas">
            <span>Faixa de CEP</span><span>Peso</span><span>Valor</span><span>Prazo</span><span class="h-status">Situação</span><span class="h-acao"><span class="sr-only">Ações</span></span>
          </div>
          <div class="mobile-all"><label><input type="checkbox" class="check" data-change="all"${n === rows.length ? ' checked' : ''}> Selecionar todas</label></div>
          ${rowsHtml}
        </div>
        <p class="footnote">Peso: acima do inicial até o final, inclusive (1 kg cai na faixa até 1 kg). Faixas que se sobrepõem: vale a cadastrada por último. Editar ou reajustar uma faixa não muda qual vale.</p>`
      : `<div class="empty">
          <div class="empty-mark">${ICON.table}</div>
          <div class="empty-text">
            <h2>Nenhuma faixa no ${MODS[S.mod]}</h2>
            <p>Sem faixas cadastradas, esta modalidade não aparece no cálculo de frete. Cadastre a primeira faixa de CEP e peso para começar.</p>
            <button class="btn btn-primary" data-action="openForm">Cadastrar primeira faixa</button>
          </div>
        </div>`}`;
  }

  function viewSim() {
    const sr = S.simQ ? simulate(S.simQ, S.rows) : null;
    let out = '';
    if (!sr) out = `<div class="sim-idle">Preencha os dados e clique em Simular para ver valor, prazo e faixa usada em cada modalidade.</div>`;
    else if (sr.kind === 'err') out = `<div class="alert">${ICON.alert}<span>${sr.text}</span></div>`;
    else {
      out = `<div class="weight"><span class="tag tag-accent-2">Peso considerado: ${sr.pesoTxt} (${sr.pesoBase})</span><span>${sr.detail}</span></div>`;
      if (sr.kind === 'none') out += `<div class="no-region"><h2>Não entregamos nessa região</h2><p>Nenhuma modalidade tem faixa para o CEP ${esc(sr.cep)} com ${sr.pesoTxt}.</p></div>`;
      else out += sr.res.map(m => `<div class="result">
          <span class="result-mod">${m.mod}</span><span class="result-val">${m.valor}</span>
          <span class="result-faixa">Faixa usada: ${m.faixa}</span><span class="result-prazo">${m.prazo}</span>
          ${m.note ? `<span class="tag tag-accent result-note">${m.note}</span>` : ''}
        </div>`).join('');
    }
    return `
      <div class="page-head"><div class="page-title"><h1>Simular frete</h1><p>Confira o resultado da tabela antes que o cliente seja afetado.</p></div></div>
      <div class="sim-grid">
        <form class="card-pad" data-submit="runSim">
          ${field('sim', 'cep', 'CEP de destino', '', { placeholder: '00000-000' })}
          ${field('sim', 'peso', 'Peso real (kg)', '')}
          <div class="field"><label>Dimensões C × L × A (cm)</label>
            <div class="dims">
              <input class="input" data-bind="sim.c" value="${esc(S.sim.c)}" aria-label="Comprimento">
              <input class="input" data-bind="sim.l" value="${esc(S.sim.l)}" aria-label="Largura">
              <input class="input" data-bind="sim.a" value="${esc(S.sim.a)}" aria-label="Altura">
            </div>
          </div>
          ${field('sim', 'date', 'Data (opcional)', '', { type: 'date', help: 'Em branco: valores vigentes hoje.' })}
          <button type="submit" class="btn btn-primary btn-block">Simular</button>
          <span class="field-help">Peso cubado = C × L × A ÷ 6000 (fator provisório).</span>
        </form>
        <div class="sim-results">${out}</div>
      </div>`;
  }

  function viewHist() {
    const hm = S.histMod;
    const list = S.hist.map((h, i) => ({ ...h, i })).filter(h => hm === 'all' || h.mod === MODS[hm]);
    return `
      <div class="page-head">
        <div class="page-title"><h1>Histórico de alterações</h1><p>Quem alterou cada faixa, quando e o que mudou.</p></div>
        <div class="seg" role="radiogroup" aria-label="Filtrar por modalidade">
          ${[['all', 'Todas'], ['eco', 'Econômico'], ['exp', 'Expresso']].map(([v, l]) => `<label class="seg-opt"><input type="radio" name="hm" value="${v}" data-change="histMod"${hm === v ? ' checked' : ''}><span>${l}</span></label>`).join('')}
        </div>
      </div>
      <div class="hist-list">
        ${list.map(h => `<div class="hist-card">
          <div class="hist-row">
            <div class="stack"><strong>${h.when}</strong><span class="muted">${esc(h.who)}</span></div>
            <span class="tag tag-neutral hist-mod">${h.mod}</span>
            <div class="stack"><strong>${h.op}</strong><span class="hist-detail">${h.detail}</span></div>
            <div class="hist-change">${h.items
              ? `<button class="btn btn-ghost" data-action="histToggle" data-i="${h.i}">${S.histOpen[h.i] ? 'Ocultar' : 'Ver'} ${h.items.length} faixas</button>`
              : `<span>${h.before} → ${h.after}</span>`}</div>
            <div class="stack"><span class="muted">Vigência</span><span>${h.vig}</span></div>
          </div>
          ${h.items && S.histOpen[h.i] ? `<div class="hist-items">${h.items.map(it => `<div><span>${it.faixa}</span><span>${it.before} → ${it.after}</span></div>`).join('')}</div>` : ''}
        </div>`).join('')}
      </div>`;
  }

  function viewForm() {
    const fe = S.fe, r = S.form.editId ? curRows().find(x => x.id === S.form.editId) : null;
    const igual = !r && S.form.substituiId ? curRows().find(x => x.id === S.form.substituiId) : null;
    const notas = r ? [
      r.start ? 'Esta faixa começa a valer em ' + fmtD(r.start) + '. O valor e o prazo novos valem a partir dessa data.' : '',
      r.pending ? 'Há uma alteração agendada para ' + fmtD(r.pending.date) + ' (' + short(r.pending.valor, r.pending.prazo) + '). Ao salvar, ela é substituída por esta.' : ''
    ].filter(Boolean) : [];
    return `<div class="overlay" data-action="backdrop"><div class="dialog wide" role="dialog" aria-modal="true" aria-labelledby="form-title">
      <div class="dialog-head"><div><span class="card-kicker">${MODS[S.mod]}</span><span class="dialog-title" id="form-title">${r ? 'Editar faixa' : 'Nova faixa'}</span></div>
        <button class="btn btn-icon btn-secondary" data-action="closeForm" aria-label="Fechar">${ICON.x}</button></div>
      ${r ? `<div class="stack" style="margin-bottom:16px"><strong>${cepTxt(r)} · ${pesoTxt(r)}</strong>
        <span class="field-help">Atual: ${short(r.valor, r.prazo)}. A faixa de CEP e de peso não muda na edição; para outra faixa, use Nova faixa.</span></div>` : ''}
      <div class="form-grid">
        ${r ? '' : `${field('form', 'cepIni', 'CEP inicial', fe.cepIni, { placeholder: '00000-000' })}
        ${field('form', 'cepFim', 'CEP final', fe.cepFim, { placeholder: '00000-000' })}
        ${field('form', 'pIni', 'Peso inicial (kg)', fe.pIni)}
        ${field('form', 'pFim', 'Peso final (kg)', fe.pFim)}`}
        ${field('form', 'valor', 'Valor (R$)', fe.valor)}
        ${field('form', 'prazo', 'Prazo (dias úteis)', fe.prazo)}
        ${r && r.start ? '' : field('form', 'date', 'Início da vigência (opcional)', fe.date, { type: 'date', help: r ? 'Em branco: a alteração vale imediatamente. Com data futura, o valor atual vale até lá.' : 'Em branco: vale imediatamente.' })}
      </div>
      ${notas.map(t => `<div class="alert" style="margin-top:16px">${ICON.alert}<span>${esc(t)}</span></div>`).join('')}
      ${fe.geral ? `<div class="alert" role="alert" style="margin-top:16px">${ICON.alert}<span>${esc(fe.geral)}</span></div>` : ''}
      ${igual ? `<div class="alert" role="alert" style="margin-top:16px">${ICON.alert}<div class="stack">
          <span>Já existe no ${MODS[S.mod]} uma faixa com esse CEP e esse peso: ${cepTxt(igual)} · ${pesoTxt(igual)} · ${short(igual.valor, igual.prazo)}.
          Ao salvar, ela é excluída e substituída por esta${S.form.date && S.form.date > TODAY ? ' a partir de ' + fmtD(S.form.date) + '; até lá, ela continua valendo' : ''}.</span>
          <button type="button" class="btn btn-ghost" style="align-self:flex-start" data-action="editRow" data-id="${igual.id}">Prefiro editar a faixa existente</button>
        </div></div>` : ''}
      <div class="dialog-actions">
        <button class="btn btn-secondary" data-action="closeForm">Cancelar</button>
        <button class="btn btn-primary" data-action="saveForm">${r ? 'Salvar alteração' : igual ? 'Substituir faixa' : 'Salvar faixa'}</button>
      </div>
    </div></div>`;
  }

  function viewBulk() {
    const b = S.bulk, be = b.err || {}, n = selCount();
    const head = `<div class="dialog-head"><div><span class="card-kicker">${MODS[S.mod]}</span><span class="dialog-title">${b.step === 'preview' ? 'Prévia do reajuste' : 'Reajustar ' + n + (n === 1 ? ' faixa' : ' faixas')}</span></div>
      <button class="btn btn-icon btn-secondary" data-action="bulkCancel" aria-label="Fechar">${ICON.x}</button></div>`;
    let body;
    if (b.step === 'form') {
      body = `<div class="stack-lg">
          <div class="field"><label for="bulk-valor">Reajuste no valor</label>
            <div class="inline-row">
              <div class="seg"><label class="seg-opt"><input type="radio" name="bt" value="%" data-change="btipo"${b.tipo === '%' ? ' checked' : ''}><span>%</span></label><label class="seg-opt"><input type="radio" name="bt" value="R$" data-change="btipo"${b.tipo === 'R$' ? ' checked' : ''}><span>R$</span></label></div>
              <input class="input${be.valor ? ' has-err' : ''}" id="bulk-valor" data-bind="bulk.valor" value="${esc(b.valor)}" style="max-width:180px">
              <span class="field-help">Use negativo para reduzir.</span>
            </div>
            ${be.valor ? `<span class="field-err">${be.valor}</span>` : ''}
          </div>
          ${field('bulk', 'prazo', 'Ajuste no prazo (dias úteis)', be.prazo, { style: 'max-width:180px' })}
          ${field('bulk', 'date', 'Início da vigência (opcional)', be.date, { type: 'date', style: 'max-width:240px', help: 'Em branco: vale imediatamente. Com data futura, os valores atuais valem até lá.' })}
        </div>
        <div class="dialog-actions"><button class="btn btn-secondary" data-action="bulkCancel">Cancelar</button><button class="btn btn-primary" data-action="bulkPreview">Ver prévia</button></div>`;
    } else {
      const pv = preview(), bad = pv.filter(p => p.badV || p.badP);
      body = `<div class="stack-lg">
          <span class="tag tag-accent-2" style="align-self:flex-start">${ruleText()} · ${b.date && b.date > TODAY ? 'a partir de ' + fmtD(b.date) : 'vale imediatamente'}</span>
          ${bad.length ? `<div class="alert">${ICON.alert}<span>O reajuste deixaria ${bad.length} ${bad.length === 1 ? 'faixa' : 'faixas'} com valor ou prazo negativo: ${bad.map(p => cepTxt(p.r) + ' · ' + pesoTxt(p.r)).join('; ')}. Nenhuma faixa foi alterada.</span></div>` : ''}
          <div class="prev-list">
            <div class="prev-row prev-head"><span>Faixa</span><span>Valor atual → novo</span><span>Prazo atual → novo</span></div>
            ${pv.map(p => `<div class="prev-row${p.badV || p.badP ? ' bad' : ''}">
              <span>${cepTxt(p.r)} · ${pesoTxt(p.r)}</span>
              <span>${money(p.r.valor)} → <strong class="${p.badV ? 'neg' : ''}">${money(p.nv)}</strong></span>
              <span>${p.r.prazo}d → <strong class="${p.badP ? 'neg' : ''}">${p.np}d</strong></span>
            </div>`).join('')}
          </div>
        </div>
        <div class="dialog-actions">
          <button class="btn btn-ghost" data-action="bulkBack" style="margin-right:auto">Voltar e editar</button>
          <button class="btn btn-secondary" data-action="bulkCancel">Cancelar</button>
          <button class="btn btn-primary" data-action="bulkConfirm"${bad.length ? ' disabled' : ''}>Confirmar reajuste</button>
        </div>`;
    }
    return `<div class="overlay" data-action="backdrop"><div class="dialog wider" role="dialog" aria-modal="true">${head}${body}</div></div>`;
  }

  function viewPanel() {
    const ov = overlaps(curRows(), TODAY);
    return `<aside class="panel">
      <div class="dialog-head"><div><span class="card-kicker">${MODS[S.mod]}</span><span class="panel-title">Sobreposições</span></div>
        <button class="btn btn-icon btn-secondary" data-action="ovToggle" aria-label="Fechar">${ICON.x}</button></div>
      <p class="panel-text">No trecho em comum, vale a faixa cadastrada por último. Revise se é isso que você quer.</p>
      ${ov.map(o => `<div class="ov-item">
        <div class="stack"><span class="mini-kicker">Trecho em comum</span><strong>${o.trecho}</strong></div>
        <div class="inline-row"><span class="tag tag-accent-2">Vale</span><span>${cepTxt(o.w)} · ${pesoTxt(o.w)} · ${money(o.w.valor)}</span></div>
        <div class="inline-row"><span class="tag tag-neutral">Substituída</span><span>${cepTxt(o.l)} · ${pesoTxt(o.l)} · ${money(o.l.valor)}</span></div>
      </div>`).join('')}
    </aside>`;
  }

  /* ---------- render ---------- */
  const main = document.getElementById('main'), layer = document.getElementById('layer');
  function renderMain() {
    document.querySelectorAll('.nav-item').forEach(b => b.dataset.tab === S.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    main.innerHTML = S.tab === 'tabela' ? viewTabela() : S.tab === 'simular' ? viewSim() : viewHist();
  }
  function renderLayer() {
    let h = '';
    if (panelMode && S.ovOpen && S.tab === 'tabela') h += viewPanel();
    if (S.form) h += viewForm();
    if (S.bulk) h += viewBulk();
    if (S.toast) h += `<div class="toast${S.toast.tone === 'warn' ? ' warn' : ''}" role="status"><span>${S.toast.text}</span><button class="btn btn-icon" data-action="closeToast" aria-label="Fechar aviso">${ICON.x}</button></div>`;
    layer.innerHTML = h;
  }
  function render() { renderMain(); renderLayer(); }

  /* ---------- actions ---------- */
  const actions = {
    tab: el => { S.tab = el.dataset.tab; render(); main.scrollTop = 0; },
    openForm: () => { S.fe = {}; S.form = { cepIni: '30000-000', cepFim: '39999-999', pIni: '0', pFim: '1', valor: '26,90', prazo: '6', date: '' }; renderLayer(); },
    closeForm: () => { S.form = null; S.fe = {}; renderLayer(); },
    editRow: el => {
      const r = curRows().find(x => x.id === Number(el.dataset.id)); if (!r) return;
      S.fe = {}; S.form = { editId: r.id, valor: r.valor.toFixed(2).replace('.', ','), prazo: String(r.prazo), date: '' }; renderLayer();
    },
    saveEdit: () => {
      const f = S.form, rows = curRows(), r = rows.find(x => x.id === f.editId);
      const valor = r2(num(f.valor)), prazo = num(f.prazo), date = !r.start && f.date && f.date > TODAY ? f.date : '';
      const antes = short(r.valor, r.prazo), depois = short(valor, prazo);
      // Agendada: o valor atual vale até a data. Imediata: vale já. Nos dois casos, substitui um
      // agendamento anterior. A edição não muda r.ts: na sobreposição vale a cadastrada por último.
      const novo = date ? { ...r, pending: { valor, prazo, date } } : { ...r, valor, prazo, pending: null };
      S.rows[S.mod] = rows.map(x => x.id === r.id ? novo : x);
      S.hist.unshift({ when: nowTxt(), who: 'Marina Alves', mod: MODS[S.mod], op: 'Faixa alterada', detail: cepTxt(r) + ' · ' + pesoTxt(r), before: antes, after: depois,
        vig: date ? fmtD(date) : r.start ? fmtD(r.start) : 'Imediata' });
      S.form = null; S.fe = {};
      setToast({ tone: 'ok', text: date
        ? 'Alteração agendada: ' + cepTxt(r) + ' · ' + pesoTxt(r) + ' passa a ' + depois + ' em ' + fmtD(date) + '. Até lá, vale ' + antes + '.'
        : 'Faixa alterada: ' + cepTxt(r) + ' · ' + pesoTxt(r) + ' agora é ' + depois + (r.start ? ', a partir de ' + fmtD(r.start) : '') + '.' });
      render();
    },
    saveForm: () => {
      const f = S.form, fe = validateForm(f, curRows());
      if (Object.keys(fe).length) { S.fe = fe; return renderLayer(); }
      if (f.editId) return actions.saveEdit();
      // Faixa igual: o primeiro clique só avisa; o segundo ("Substituir faixa") confirma.
      const igual = faixaIgual(f, curRows());
      if (igual && f.substituiId !== igual.id) { f.substituiId = igual.id; S.fe = {}; return renderLayer(); }
      const seq = ++S.seq;
      // CEP gravado sempre como 00000-000, mesmo se digitado sem hífen.
      const row = { id: seq, cepIni: cepFmt(cepN(f.cepIni)), cepFim: cepFmt(cepN(f.cepFim)), pIni: num(f.pIni), pFim: num(f.pFim), valor: r2(num(f.valor)), prazo: num(f.prazo), ts: seq };
      if (f.date && f.date > TODAY) row.start = f.date;
      // Substituição: imediata exclui a faixa antiga já; agendada a mantém valendo até a data de início.
      // Uma faixa igual agendada para depois da nova data deixa de existir.
      S.rows[S.mod] = [...curRows().flatMap(r => {
        if (!igual || !mesmaFaixa(r, row) || r.fim) return [r];
        if (!row.start || (r.start && r.start >= row.start)) return [];
        return [{ ...r, fim: row.start }];
      }), row];
      const naData = vigentes(curRows(), row.start || TODAY), ov = overlaps(naData).filter(o => o.w.id === seq);
      let t = { tone: 'ok', text: 'Faixa salva em ' + MODS[S.mod] + '.' };
      if (igual) t = { tone: 'ok', text: row.start
        ? 'Substituição agendada: a partir de ' + fmtD(row.start) + ', ' + cepTxt(row) + ' · ' + pesoTxt(row) + ' passa a ' + short(row.valor, row.prazo) + '. Até lá, vale a faixa atual (' + short(igual.valor, igual.prazo) + ').'
        : 'Faixa substituída: a faixa antiga (' + short(igual.valor, igual.prazo) + ') foi excluída, e ' + cepTxt(row) + ' · ' + pesoTxt(row) + ' agora é ' + short(row.valor, row.prazo) + '.' };
      if (ov.length && panelMode) t = { tone: 'warn', text: t.text + ' Há sobreposições nesta tabela para revisar.' };
      else if (ov.length) {
        const nomes = ov.map(o => cepTxt(o.l) + ' · ' + pesoTxt(o.l));
        const lista = nomes.length === 1 ? nomes[0] : nomes.slice(0, -1).join('; ') + ' e ' + nomes[nomes.length - 1];
        const quando = row.start ? ' a partir de ' + fmtD(row.start) : '';
        const anuladas = ov.filter(o => semEfeito(o.l, naData)).map(o => cepTxt(o.l) + ' · ' + pesoTxt(o.l));
        t = { tone: 'warn', text: t.text.replace(/\.$/, '') + '. Ela se sobrepõe a ' + lista + ' e passa a valer no trecho em comum' + quando + '.' +
          (anuladas.length ? ' ' + (anuladas.length === 1 ? 'A faixa ' + anuladas[0] + ' fica' : 'As faixas ' + anuladas.join('; ') + ' ficam') + ' sem efeito' + quando + ', porque a nova cobre todo o seu intervalo.' : '') };
      }
      S.hist.unshift({ when: nowTxt(), who: 'Marina Alves', mod: MODS[S.mod], op: igual ? 'Faixa substituída' : 'Faixa criada', detail: cepTxt(row) + ' · ' + pesoTxt(row),
        before: igual ? short(igual.valor, igual.prazo) : '—', after: short(row.valor, row.prazo), vig: row.start ? fmtD(row.start) : 'Imediata' });
      S.form = null; S.fe = {}; setToast(t); render();
    },
    clearSel: () => { S.sel = {}; renderMain(); },
    openBulk: () => { S.bulk = { tipo: '%', valor: '10', prazo: '0', date: '', step: 'form', err: {} }; renderLayer(); },
    bulkCancel: () => { S.bulk = null; renderLayer(); },
    bulkBack: () => { S.bulk.step = 'form'; renderLayer(); },
    bulkPreview: () => {
      const b = S.bulk, err = {};
      if (isNaN(num(b.valor))) err.valor = 'Informe o reajuste';
      const p = num(b.prazo || '0');
      if (isNaN(p) || !Number.isInteger(p)) err.prazo = 'Use dias úteis inteiros, como 2 ou -1';
      if (b.date && b.date < TODAY) err.date = 'A data de início não pode estar no passado';
      b.err = err; b.step = Object.keys(err).length ? 'form' : 'preview'; renderLayer();
    },
    bulkConfirm: () => {
      const b = S.bulk, pv = preview();
      if (pv.some(p => p.badV || p.badP)) return;
      const date = b.date && b.date > TODAY ? b.date : '';
      const map = {}; pv.forEach(p => map[p.r.id] = p);
      S.rows[S.mod] = curRows().map(r => {
        const p = map[r.id]; if (!p) return r;
        // O reajuste não muda r.ts: na sobreposição vale a cadastrada por último.
        return date ? { ...r, pending: { valor: p.nv, prazo: p.np, date } } : { ...r, valor: p.nv, prazo: p.np, pending: null };
      });
      S.hist.unshift({ when: nowTxt(), who: 'Marina Alves', mod: MODS[S.mod], op: 'Reajuste em lote', detail: ruleText() + ' · ' + pv.length + ' faixas', vig: date ? fmtD(date) : 'Imediata',
        items: pv.map(p => ({ faixa: cepTxt(p.r) + ' · ' + pesoTxt(p.r), before: short(p.r.valor, p.r.prazo), after: short(p.nv, p.np) })) });
      setToast({ tone: 'ok', text: date
        ? 'Reajuste agendado: ' + pv.length + ' faixas do ' + MODS[S.mod] + ' mudam em ' + fmtD(date) + '. Até lá, os valores atuais continuam valendo.'
        : 'Reajuste aplicado a ' + pv.length + ' faixas do ' + MODS[S.mod] + '. As outras modalidades não mudaram.' });
      S.sel = {}; S.bulk = null; render();
    },
    ovToggle: () => { S.ovOpen = !S.ovOpen; renderLayer(); },
    closeToast: () => { S.toast = null; renderLayer(); },
    histToggle: el => { const i = el.dataset.i; S.histOpen[i] = !S.histOpen[i]; renderMain(); },
    backdrop: (el, e) => { if (e.target === el) { S.form ? actions.closeForm() : actions.bulkCancel(); } }
  };
  const changes = {
    mod: el => { S.mod = el.value; S.sel = {}; S.ovOpen = false; render(); },
    row: el => { const id = el.dataset.id; S.sel[id] = el.checked; renderMain(); },
    all: el => { S.sel = el.checked ? Object.fromEntries(curRows().map(r => [r.id, true])) : {}; renderMain(); },
    btipo: el => { S.bulk.tipo = el.value; },
    histMod: el => { S.histMod = el.value; renderMain(); }
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    if (el.dataset.action === 'backdrop') return actions.backdrop(el, e);
    actions[el.dataset.action](el, e);
  });
  document.addEventListener('change', e => { const el = e.target; if (el.dataset.change) changes[el.dataset.change](el); });
  document.addEventListener('input', e => { const b = e.target.dataset.bind; if (b) { const [o, k] = b.split('.'); S[o][k] = e.target.value; } });
  document.addEventListener('submit', e => { if (e.target.dataset.submit === 'runSim') { e.preventDefault(); S.simQ = { ...S.sim }; renderMain(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (S.bulk) actions.bulkCancel(); else if (S.form) actions.closeForm(); else if (S.ovOpen) actions.ovToggle(); } });

  /* ---------- estado inicial vindo da URL ---------- */
  if (['tabela', 'simular', 'historico'].includes(Q.get('aba'))) S.tab = Q.get('aba');
  if (Q.get('cenario') === 'sobreposicao') {
    S.form = { cepIni: '05000-000', cepFim: '05999-999', pIni: '0', pFim: '1', valor: '13,90', prazo: '2', date: '' };
    pinToast = true; actions.saveForm();
  }
  if (panelMode && Q.get('painel') === 'aberto') S.ovOpen = true;
  render();
})();
