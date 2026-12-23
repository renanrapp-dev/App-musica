/* Testes de navegação: simulam cliques de verdade no index.html gerado (jsdom)
   e conferem o destino de cada um — rota, título, aba e filtro.
   Nasceram do bug "Mais > Evolução musical voltava para Financeiro":
   fechar folha + navegar não pode depender de onde o usuário veio. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const HTML = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const tick = (ms = 40) => new Promise(r => setTimeout(r, ms));

/* ---------- datas relativas a hoje (mesmo fuso do app) ---------- */
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const dstr = d => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return dstr(d); };
const addMonths = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return dstr(d).slice(0, 7); };
const YM = TODAY.slice(0, 7), PREV = addMonths(YM, -1), TOMORROW = addDays(TODAY, 1), YESTERDAY = addDays(TODAY, -1);

/* ---------- dados de demonstração realistas ---------- */
function seed() {
  const stu = (id, name, extra = {}) => ({ id, name, status: 'ativo', instrument: 'Violão', level: 'iniciante', phone: '11999990000', whatsapp: '11999990000', monthlyValue: 30000, discount: 0, dueDay: 5, planType: 'mensal', days: [1, 3], time: '18:00', duration: 60, modality: 'presencial', startDate: '2025-01-10', createdAt: 1, ...extra });
  const inv = (id, studentId, competence, due, expected = 30000) => ({ id, studentId, competence, due, expected, discount: 0, label: '', cancelled: false, createdAt: 1 });
  const les = (id, studentId, date, extra = {}) => ({ id, studentId, date, start: '18:00', end: '19:00', duration: 60, status: 'agendada', modality: 'presencial', place: '', content: '', ...extra });
  return {
    'settings/main': { teacher: 'Renan', studio: 'MusicFlow', lastBackupAt: TODAY, practiceGoal: 90 },
    'students/ana': stu('ana', 'Ana Souza'),
    'students/bruno': stu('bruno', 'Bruno Lima', { status: 'inadimplente', instrument: 'Piano', monthlyValue: 40000 }),
    'students/carla': stu('carla', 'Carla Mendes', { status: 'experimental', birth: `${+TODAY.slice(0, 4) - 20}${TODAY.slice(4)}` }),
    'students/diego': stu('diego', 'Diego Reis', { status: 'inativo', archived: true }),
    'students/elisa': stu('elisa', 'Elisa Prado', { status: 'pausado' }),
    [`invoices/ana_${PREV}`]: inv(`ana_${PREV}`, 'ana', PREV, `${PREV}-05`),
    [`invoices/ana_${YM}`]: inv(`ana_${YM}`, 'ana', YM, TODAY),
    [`invoices/bruno_${PREV}`]: inv(`bruno_${PREV}`, 'bruno', PREV, `${PREV}-10`, 40000),
    'payments/p1': { id: 'p1', studentId: 'ana', invoiceId: `ana_${PREV}`, amount: 30000, date: `${PREV}-05`, method: 'Pix', notes: '', voided: false, createdAt: 2 },
    'lessons/l-hoje': les('l-hoje', 'ana', TODAY),
    'lessons/l-amanha': les('l-amanha', 'bruno', TOMORROW, { start: '19:00', end: '20:00' }),
    'lessons/l-feita': les('l-feita', 'ana', YESTERDAY, { status: 'realizada', content: 'Acordes abertos' }),
    'lessons/l-falta': les('l-falta', 'bruno', addDays(TODAY, -3), { status: 'falta', makeupNeeded: true }),
    'lessons/l-semregistro': les('l-semregistro', 'ana', addDays(TODAY, -2)),
    'progress/pr1': { id: 'pr1', studentId: 'ana', date: YESTERDAY, type: 'aula', content: 'Acordes abertos', songs: 'Asa Branca', homework: 'Troca de acordes 10 min', nextStep: 'Pestana', createdAt: 3 },
    'goals/g1': { id: 'g1', studentId: 'ana', desc: 'Tocar Asa Branca inteira', kind: 'curto', deadline: '', created: TODAY, status: 'andamento' },
    'practice/pp1': { id: 'pp1', studentId: 'ana', date: TODAY, minutes: 20, focus: 'Troca de acordes', notes: '', createdAt: 4 },
  };
}

/* IndexedDB falso mínimo, só o que o adaptador do app usa. */
function fakeIDB(data) {
  const store = new Map(Object.entries(structuredClone(data)));
  const db = {
    createObjectStore() { return {}; },
    transaction() {
      const tx = { oncomplete: null, onerror: null, onabort: null };
      tx.objectStore = () => ({
        put(v, k) { store.set(k, structuredClone(v)); setTimeout(() => tx.oncomplete && tx.oncomplete(), 0); },
        delete(k) { store.delete(k); setTimeout(() => tx.oncomplete && tx.oncomplete(), 0); },
        openCursor() {
          const entries = [...store.entries()]; let i = 0; const req = {};
          const step = () => setTimeout(() => {
            if (i < entries.length) { const [key, value] = entries[i]; req.result = { key, value: structuredClone(value), continue() { i++; step(); } }; }
            else req.result = null;
            req.onsuccess && req.onsuccess();
          }, 0);
          step(); return req;
        },
      });
      return tx;
    },
  };
  return { open() { const req = {}; setTimeout(() => { req.result = db; req.onupgradeneeded && req.onupgradeneeded(); req.onsuccess && req.onsuccess(); }, 0); return req; } };
}

async function boot(hash = 'dashboard') {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (!/Could not load|not implemented: navigation/.test(e.message)) errors.push(e.message); });
  vc.on('error', m => errors.push(String(m)));
  const dom = new JSDOM(HTML, {
    url: `https://musicflow.test/#${hash}`,
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(window) {
      window.indexedDB = fakeIDB(seed());
      window.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} });
      window.scrollTo = () => {};
      window.AudioContext = class {
        constructor() { this.currentTime = 0; this.destination = {}; this.state = 'running'; }
        resume() {}
        createOscillator() { return { type: '', frequency: { value: 0 }, connect() { return this; }, start() {}, stop() {} }; }
        createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() { return this; } }; }
      };
      window.addEventListener('error', e => errors.push(e.message));
    },
  });
  const { window } = dom;
  for (let i = 0; i < 100 && !(window.MF && window.MF.S.ready); i++) await tick(20);
  assert.ok(window.MF && window.MF.S.ready, 'app deveria carregar os dados');
  await tick(30);
  const $ = sel => window.document.querySelector(sel);
  const $$ = sel => [...window.document.querySelectorAll(sel)];
  async function click(el, what = '') {
    assert.ok(el, `elemento clicável não encontrado: ${what}`);
    el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
    await tick(50);
  }
  const byText = (sel, text) => $$(sel).find(el => el.textContent.replace(/\s+/g, ' ').trim().startsWith(text));
  const title = () => ($('h1') || {}).textContent || '';
  const route = () => window.MF.S.route.name;
  return { window, $, $$, click, byText, title, route, errors, S: window.MF.S };
}
const noErrors = b => assert.deepEqual(b.errors, [], 'sem erros de JS');

/* ---------- navegação principal ---------- */
test('navegação inferior leva a cada seção', async () => {
  const b = await boot();
  for (const [hash, label] of [['alunos', 'Alunos'], ['agenda', 'Agenda'], ['financeiro', 'Financeiro'], ['dashboard', 'Início']]) {
    await b.click(b.$(`#bottom a[href="#${hash}"]`), label);
    assert.equal(b.route(), hash, label);
  }
  noErrors(b);
});

test('navegação lateral leva a cada seção', async () => {
  const b = await boot();
  for (const hash of ['alunos', 'agenda', 'financeiro', 'evolucao', 'ferramentas', 'frequencia', 'relatorios', 'configuracoes', 'dashboard']) {
    await b.click(b.$(`#side-nav a[href="#${hash}"]`), hash);
    assert.equal(b.route(), hash, hash);
  }
  noErrors(b);
});

test('menu Mais a partir do Financeiro (regressão do bug do Renan)', async () => {
  const b = await boot('financeiro');
  for (const hash of ['evolucao', 'ferramentas', 'frequencia', 'relatorios', 'configuracoes']) {
    await b.click(b.$('#bottom [data-act="more"]'), 'Mais');
    await b.click(b.$(`#modal-root [data-to="${hash}"]`), hash);
    assert.equal(b.route(), hash, `Mais > ${hash}`);
    assert.equal(b.$('#modal-root').innerHTML, '', 'folha fechada');
    // volta ao Financeiro para repetir a partir da mesma origem
    await b.click(b.$('#bottom a[href="#financeiro"]'), 'Financeiro');
    assert.equal(b.route(), 'financeiro');
  }
  noErrors(b);
});

test('botão voltar fecha a folha sem mudar de tela', async () => {
  const b = await boot('financeiro');
  await b.click(b.$('#bottom [data-act="more"]'), 'Mais');
  assert.notEqual(b.$('#modal-root').innerHTML, '');
  b.window.history.back(); await tick(80);
  assert.equal(b.$('#modal-root').innerHTML, '', 'folha fechada pelo voltar');
  assert.equal(b.route(), 'financeiro');
  noErrors(b);
});

/* ---------- resumo / dashboard ---------- */
test('resumo: indicadores financeiros abrem o Financeiro já filtrado', async () => {
  const b = await boot();
  await b.click(b.byText('button.stat', 'Vencido'), 'Vencido/devedores');
  assert.equal(b.route(), 'financeiro'); assert.equal(b.S.ui.finTab, 'receber');
  assert.match(b.$('#view').textContent, /Vencidas/); assert.match(b.$('#view').textContent, /Bruno Lima/);

  await b.click(b.$('#bottom a[href="#dashboard"]'), 'Início');
  await b.click(b.byText('button.stat', 'A receber'), 'A receber');
  assert.equal(b.S.ui.finTab, 'receber');

  await b.click(b.$('#bottom a[href="#dashboard"]'), 'Início');
  await b.click(b.byText('button.stat', 'Previsto'), 'Previsto');
  assert.equal(b.S.ui.finTab, 'mens'); assert.equal(b.S.f.fin.month, 'cur');

  await b.click(b.$('#bottom a[href="#dashboard"]'), 'Início');
  await b.click(b.byText('button.stat', 'Recebido'), 'Recebido');
  assert.equal(b.S.ui.finTab, 'pag');
  noErrors(b);
});

test('resumo: indicadores de alunos abrem a lista filtrada', async () => {
  const b = await boot();
  await b.click(b.byText('button.stat', 'Ativos'), 'Ativos');
  assert.equal(b.route(), 'alunos');
  assert.match(b.$('#view').textContent, /Ana Souza/); assert.match(b.$('#view').textContent, /Bruno Lima/);
  assert.doesNotMatch(b.$('#view').textContent, /Carla Mendes/);

  await b.click(b.$('#bottom a[href="#dashboard"]'), 'Início');
  await b.click(b.byText('button.stat', 'Experimentais'), 'Experimentais');
  assert.match(b.$('#view').textContent, /Carla Mendes/); assert.doesNotMatch(b.$('#view').textContent, /Ana Souza/);

  await b.click(b.$('#bottom a[href="#dashboard"]'), 'Início');
  await b.click(b.byText('button.stat', 'Inativos'), 'Inativos');
  assert.match(b.$('#view').textContent, /Diego Reis/);
  noErrors(b);
});

test('resumo: aulas, prática, gráfico e próximas aulas', async () => {
  const b = await boot();
  await b.click(b.byText('button.stat', 'Reposições'), 'Reposições');
  assert.equal(b.route(), 'frequencia'); assert.match(b.$('#view').textContent, /Reposições pendentes/);

  await b.click(b.$('#bottom a[href="#dashboard"]'), 'Início');
  await b.click(b.byText('button.stat', 'Faltas recentes'), 'Faltas recentes');
  assert.equal(b.route(), 'frequencia'); assert.equal(b.S.f.freq.period, '90');

  await b.click(b.$('#bottom a[href="#dashboard"]'), 'Início');
  await b.click(b.byText('button.stat', 'Minutos'), 'Prática');
  assert.equal(b.route(), 'ferramentas');

  await b.click(b.$('#bottom a[href="#dashboard"]'), 'Início');
  await b.click(b.byText('button', 'Relatórios'), 'Relatórios');
  assert.equal(b.route(), 'relatorios'); assert.equal(b.S.ui.relTab, 'fin');

  await b.click(b.$('#bottom a[href="#dashboard"]'), 'Início');
  await b.click(b.byText('button.stat', 'Realizadas'), 'Realizadas');
  assert.equal(b.route(), 'agenda'); assert.equal(b.S.ui.agMode, 'month');
  noErrors(b);
});

test('resumo: herói, hoje e chip de atraso', async () => {
  const b = await boot();
  await b.click(b.$('.hero h2 a'), 'nome no herói');
  assert.equal(b.route(), 'aluno'); assert.equal(b.S.route.id, 'ana');

  await b.click(b.$('#bottom a[href="#dashboard"]'), 'Início');
  const chip = b.$('#view button.chip.bad, #view button.chip.warn');
  if (chip) { await b.click(chip, 'chip financeiro'); assert.equal(b.route(), 'aluno'); assert.equal(b.S.ui.tab, 'fin'); }

  await b.click(b.$('#bottom a[href="#dashboard"]'), 'Início');
  await b.click(b.$('#view .tr button.tm'), 'horário de hoje');
  assert.equal(b.route(), 'agenda'); assert.equal(b.S.ui.agMode, 'day'); assert.equal(b.S.ui.agDate, TODAY);
  noErrors(b);
});

test('alertas do resumo e do sino levam ao lugar certo', async () => {
  const b = await boot();
  const ver = b.$$('#view .al button').find(x => x.textContent.trim() === 'Ver');
  await b.click(ver, 'Ver alerta');
  assert.equal(b.route(), 'financeiro'); assert.equal(b.S.ui.finTab, 'receber');

  await b.click(b.$('#bottom a[href="#agenda"]'), 'Agenda');
  await b.click(b.$('[data-act="bell"]'), 'sino');
  const ver2 = b.$$('#modal-root .al button').find(x => x.textContent.trim() === 'Ver');
  await b.click(ver2, 'Ver no sino');
  assert.equal(b.route(), 'financeiro'); assert.equal(b.S.ui.finTab, 'receber');
  assert.equal(b.$('#modal-root').innerHTML, '');

  await b.click(b.$('#bottom a[href="#dashboard"]'), 'Início');
  const verAluno = b.byText('#view .al button', 'Ver aluno');
  if (verAluno) { await b.click(verAluno, 'aniversariante'); assert.equal(b.route(), 'aluno'); assert.equal(b.S.route.id, 'carla'); }
  noErrors(b);
});

/* ---------- alunos e perfil ---------- */
test('lista de alunos: nome, valor, chips e limpar filtros', async () => {
  const b = await boot('alunos');
  await b.click(b.byText('#view button.chip', 'Em atraso'), 'chip em atraso');
  assert.equal(b.route(), 'aluno'); assert.equal(b.S.route.id, 'bruno'); assert.equal(b.S.ui.tab, 'fin');

  await b.click(b.$('#bottom a[href="#alunos"]'), 'Alunos');
  const q = b.$('#f-alunos-q'); q.value = 'zzz-nada';
  q.dispatchEvent(new b.window.Event('input', { bubbles: true })); await tick(60);
  assert.match(b.$('#view').textContent, /Nenhum aluno encontrado/);
  await b.click(b.byText('#view button', 'Limpar filtros'), 'limpar');
  assert.match(b.$('#view').textContent, /Ana Souza/);
  noErrors(b);
});

test('perfil do aluno: abas e indicadores', async () => {
  const b = await boot('aluno-ana');
  for (const [tab, label] of [['dados', 'Dados cadastrais'], ['fin', 'Financeiro'], ['aulas', 'Aulas e frequência'], ['evo', 'Evolução musical'], ['hist', 'Histórico e observações'], ['visao', 'Visão geral']]) {
    await b.click(b.$(`[data-act="tab"][data-t="${tab}"]`), label);
    assert.equal(b.S.ui.tab, tab, label);
  }
  await b.click(b.byText('button.kpi', 'Saldo a receber'), 'saldo');
  assert.equal(b.S.ui.tab, 'fin');
  await b.click(b.$(`[data-act="tab"][data-t="visao"]`), 'visão');
  await b.click(b.byText('button.kpi', 'Presença'), 'presença');
  assert.equal(b.S.ui.tab, 'aulas');
  await b.click(b.byText('button.kpi', 'Faltas'), 'faltas');
  assert.equal(b.route(), 'frequencia');
  noErrors(b);
});

/* ---------- financeiro ---------- */
test('financeiro: KPIs, abas e nomes abrem o aluno no financeiro', async () => {
  const b = await boot('financeiro');
  assert.equal(b.S.ui.finTab, 'receber');
  await b.click(b.byText('#view a', 'Bruno Lima'), 'devedor');
  assert.equal(b.route(), 'aluno'); assert.equal(b.S.ui.tab, 'fin');

  await b.click(b.$('#bottom a[href="#financeiro"]'), 'Financeiro');
  await b.click(b.byText('button.kpi', 'Previsto'), 'kpi previsto');
  assert.equal(b.S.ui.finTab, 'mens');
  await b.click(b.byText('button.kpi', 'Recebido no mês'), 'kpi recebido');
  assert.equal(b.S.ui.finTab, 'pag');
  await b.click(b.byText('button.kpi', 'Total vencido'), 'kpi vencido');
  assert.equal(b.S.ui.finTab, 'receber');
  for (const t of ['mens', 'pag', 'receber']) {
    await b.click(b.$(`[data-act="fintab"][data-t="${t}"]`), t);
    assert.equal(b.S.ui.finTab, t);
  }
  noErrors(b);
});

/* ---------- agenda ---------- */
test('agenda: modos, dia no mês, cabeçalho da semana e lista', async () => {
  const b = await boot('agenda');
  for (const m of ['day', 'month', 'list', 'week']) {
    await b.click(b.$(`[data-act="ag-mode"][data-m="${m}"]`), m);
    assert.equal(b.S.ui.agMode, m);
  }
  await b.click(b.$(`[data-act="ag-mode"][data-m="month"]`), 'mês');
  const cell = b.$(`.mc[data-date="${TOMORROW}"]`) || b.$('.mc.today');
  const cellDate = cell.dataset.date;
  await b.click(cell, 'célula do mês');
  assert.equal(b.S.ui.agMode, 'day'); assert.equal(b.S.ui.agDate, cellDate);

  await b.click(b.$(`[data-act="ag-mode"][data-m="week"]`), 'semana');
  const head = b.$('.day header button.linklike');
  const headDate = head.dataset.date;
  await b.click(head, 'cabeçalho do dia');
  assert.equal(b.S.ui.agMode, 'day'); assert.equal(b.S.ui.agDate, headDate);

  await b.click(b.$(`[data-act="ag-mode"][data-m="list"]`), 'próximas');
  const h3 = b.$('#view h3 button.linklike');
  if (h3) { const d = h3.dataset.date; await b.click(h3, 'data na lista'); assert.equal(b.S.ui.agMode, 'day'); assert.equal(b.S.ui.agDate, d); }
  noErrors(b);
});

/* ---------- evolução, ferramentas, frequência, relatórios ---------- */
test('evolução: aluno e chips abrem a evolução do aluno', async () => {
  const b = await boot('evolucao');
  await b.click(b.$$('#view button.chip').find(x=>x.textContent.includes('meta(s) ativa(s)')), 'chip metas');
  assert.equal(b.route(), 'aluno'); assert.equal(b.S.ui.tab, 'evo');
  await b.click(b.$('#side-nav a[href="#evolucao"]'), 'Evolução');
  await b.click(b.byText('#view a', 'Ana Souza'), 'nome');
  assert.equal(b.S.ui.tab, 'evo');
  noErrors(b);
});

test('ferramentas: prática, nome do aluno e metrônomo', async () => {
  const b = await boot('ferramentas');
  await b.click(b.byText('button.stat', 'Minutos'), 'stat prática');
  assert.match(b.$('#modal-root').textContent, /Registrar prática/);
  await b.click(b.$('#modal-root [data-act="close"]'), 'fechar'); await tick(60);
  await b.click(b.byText('#view button.linklike', 'Ana Souza'), 'prática da Ana');
  assert.equal(b.route(), 'aluno'); assert.equal(b.S.ui.tab, 'evo');
  await b.click(b.$('#side-nav a[href="#ferramentas"]'), 'Ferramentas');
  const before = b.S.ui.bpm;
  await b.click(b.$('[data-act="bpm-step"][data-d="5"]'), '+5 bpm');
  assert.equal(b.S.ui.bpm, before + 5);
  await b.click(b.$('[data-act="tone"]'), 'tom');
  noErrors(b);
});

test('frequência: nome e presença abrem as aulas do aluno', async () => {
  const b = await boot('frequencia');
  await b.click(b.byText('#view table a', 'Ana Souza'), 'nome na tabela');
  assert.equal(b.route(), 'aluno'); assert.equal(b.S.ui.tab, 'aulas');
  noErrors(b);
});

test('relatórios: abas e linhas clicáveis', async () => {
  const b = await boot('relatorios');
  for (const t of ['alu', 'aul', 'inad', 'fin']) {
    await b.click(b.$(`[data-act="reltab"][data-t="${t}"]`), t);
    assert.equal(b.S.ui.relTab, t);
  }
  await b.click(b.$(`[data-act="reltab"][data-t="inad"]`), 'inadimplência');
  await b.click(b.byText('#view button.linklike', 'Bruno Lima'), 'devedor no relatório');
  assert.equal(b.route(), 'aluno'); assert.equal(b.S.ui.tab, 'fin');

  await b.click(b.$('#side-nav a[href="#relatorios"]'), 'Relatórios');
  await b.click(b.$(`[data-act="reltab"][data-t="fin"]`), 'fin');
  const rowBtn = b.$('#view table button.linklike');
  await b.click(rowBtn, 'mês no relatório');
  assert.equal(b.route(), 'financeiro'); assert.equal(b.S.ui.finTab, 'mens');
  noErrors(b);
});

/* ---------- busca, FAB e folhas ---------- */
test('busca: resultados abrem o aluno na aba certa (sem depender da origem)', async () => {
  const b = await boot('financeiro');
  const search = async (term, section) => {
    await b.click(b.$('[data-act="search"]'), 'buscar');
    const g = b.$('#gq'); g.value = term;
    g.dispatchEvent(new b.window.Event('input', { bubbles: true })); await tick(40);
    const rows = b.$$('#gres a.al');
    const row = rows.find(r => r.closest('#gres') && r.textContent.includes('Ana Souza') &&
      [...b.$$('#gres h3')].some(h => h.textContent === section) &&
      (section === 'Alunos' ? r.dataset.stutab === 'visao' : section === 'Pagamentos' ? r.dataset.stutab === 'fin' : section === 'Evolução e repertório' ? r.dataset.stutab === 'evo' : r.dataset.stutab === 'aulas'));
    await b.click(row, `busca ${section}`);
    assert.equal(b.$('#modal-root').innerHTML, '', 'folha fechada');
    assert.equal(b.route(), 'aluno', section);
  };
  await search('Ana', 'Pagamentos'); assert.equal(b.S.ui.tab, 'fin');
  await search('Asa Branca', 'Evolução e repertório'); assert.equal(b.S.ui.tab, 'evo');
  await search('Ana', 'Aulas'); assert.equal(b.S.ui.tab, 'aulas');
  await search('Ana', 'Alunos'); assert.equal(b.S.ui.tab, 'visao');
  noErrors(b);
});

test('FAB: ações rápidas, troca de folha e ferramentas', async () => {
  const b = await boot('dashboard');
  await b.click(b.$('#fab'), 'FAB');
  assert.match(b.$('#modal-root').textContent, /Ações rápidas/);
  await b.click(b.$('#modal-root [data-act="go-tools"]'), 'ferramentas');
  assert.equal(b.route(), 'ferramentas'); assert.equal(b.$('#modal-root').innerHTML, '');

  await b.click(b.$('#bottom a[href="#dashboard"]'), 'Início');
  await b.click(b.$('#fab'), 'FAB');
  await b.click(b.$('#modal-root [data-act="stu-new"]'), 'cadastrar aluno');
  await tick(80);
  assert.match(b.$('#modal-root').textContent, /Novo aluno|Essencial/, 'folha do cadastro continua aberta');
  assert.equal(b.route(), 'dashboard');
  await b.click(b.$('#modal-root [data-act="close"]'), 'fechar cadastro'); await tick(80);
  assert.equal(b.$('#modal-root').innerHTML, '');
  assert.equal(b.route(), 'dashboard');

  await b.click(b.$('#fab'), 'FAB');
  await b.click(b.$('#modal-root [data-act="qa-presenca"]'), 'presença');
  await tick(80);
  assert.match(b.$('#modal-root').textContent, /Marcar presença|Ana Souza/);
  noErrors(b);
});

test('configurações abre e o salvar não navega para outro lugar', async () => {
  const b = await boot('configuracoes');
  assert.equal(b.title(), 'Configurações');
  await b.click(b.byText('#view button', 'Salvar configurações'), 'salvar');
  await tick(80);
  assert.equal(b.route(), 'configuracoes');
  noErrors(b);
});

test('nenhum botão morto: todo data-act tem ação e todo destino é rota válida', async () => {
  const b = await boot();
  const acts = new Set(), dests = new Set();
  for (const hash of ['dashboard', 'alunos', 'agenda', 'financeiro', 'evolucao', 'ferramentas', 'frequencia', 'relatorios', 'configuracoes', 'aluno-ana']) {
    b.window.location.hash = hash; await tick(60);
    b.$$('[data-act]').forEach(el => { acts.add(el.dataset.act); if (el.dataset.to) dests.add(el.dataset.to); });
  }
  await b.click(b.$('#fab'), 'FAB');
  b.$$('#modal-root [data-act]').forEach(el => acts.add(el.dataset.act));
  const known = new Set(Object.keys(b.window.MF.A));
  assert.deepEqual([...acts].filter(a => !known.has(a)), [], 'ações sem manipulador');
  const routes = ['dashboard', 'alunos', 'agenda', 'financeiro', 'evolucao', 'ferramentas', 'frequencia', 'relatorios', 'configuracoes'];
  assert.deepEqual([...dests].filter(d => !routes.includes(d) && !d.startsWith('aluno-')), [], 'destinos inválidos');
  noErrors(b);
});
