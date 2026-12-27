/* Testes dos cinco itens: backup, fechar o dia, cobrança, evolução, ferramentas/reposições. */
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

async function boot(hash = 'dashboard', seedFn = seed) {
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
      window.indexedDB = fakeIDB(seedFn());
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

const seedBackup = days => () => { const d = seed(); d['settings/main'].lastBackupAt = addDays(TODAY, -days); return d; };

test('backup: aviso aos 7 dias em Configurações e selo na navegação, sem poluir a inicial', async () => {
  const b = await boot('dashboard', seedBackup(10));
  assert.ok(b.$('.navdot'), 'selo discreto de backup atrasado na navegação');
  assert.ok(!b.$('.backupwarn'), 'inicial sem aviso aos 10 dias');
  await b.click(b.byText('#side-nav a', 'Configurações'), 'Configurações');
  assert.match(b.$('#view').textContent, /último backup há 10 dias/i);
  assert.match(b.$('#view').textContent, /Backup atrasado|Atrasado/);
  noErrors(b);
});

test('backup: linha discreta na inicial só depois de 14 dias', async () => {
  const b = await boot('dashboard', seedBackup(20));
  assert.ok(b.$('.backupwarn'), 'aviso na inicial aos 20 dias');
  assert.match(b.$('.backupwarn').textContent, /Último backup há 20 dias/);
  noErrors(b);
});

test('fechar o dia: presente, falta, pagamento e desfazer na inicial', async () => {
  const b = await boot();
  const card = [...b.$$('.card')].find(c => c.textContent.includes('fechar o dia'));
  assert.ok(card, 'card Hoje · fechar o dia');
  await b.click([...card.querySelectorAll('button')].find(x => x.textContent.trim() === 'Pagamento'), 'Pagamento');
  assert.match(b.$('#modal-root').textContent, /Registrar pagamento/);
  await b.click(b.$('#modal-root [data-act="close"]'), 'fechar');
  const card2 = [...b.$$('.card')].find(c => c.textContent.includes('fechar o dia'));
  await b.click([...card2.querySelectorAll('button')].find(x => x.textContent.trim() === 'Presente'), 'Presente');
  assert.equal(b.S.lessons.find(l => l.id === 'l-hoje').status, 'realizada');
  const card3 = [...b.$$('.card')].find(c => c.textContent.includes('fechar o dia'));
  await b.click([...card3.querySelectorAll('button')].find(x => x.textContent.trim() === 'Desfazer'), 'Desfazer');
  assert.equal(b.S.lessons.find(l => l.id === 'l-hoje').status, 'agendada');
  noErrors(b);
});

test('cobrança: vencem essa semana com WhatsApp, pagar e ver devedores', async () => {
  const b = await boot();
  const card = [...b.$$('.card')].find(c => c.querySelector('h2') && c.querySelector('h2').textContent.includes('Vencem essa semana'));
  assert.ok(card, 'card Vencem essa semana');
  assert.match(card.textContent, /Bruno Lima/);
  assert.match(card.textContent, /dia\(s\) de atraso/);
  assert.match(card.textContent, /Ana Souza/);
  await b.click([...card.querySelectorAll('button')].find(x => x.textContent.includes('WhatsApp')), 'WhatsApp');
  assert.match(b.$('#modal-root').textContent, /Mensagem para/);
  assert.match(b.$('#m-text').value, /R\$/);
  await b.click(b.$('#modal-root [data-act="close"]'), 'fechar');
  const card2 = [...b.$$('.card')].find(c => c.querySelector('h2') && c.querySelector('h2').textContent.includes('Vencem essa semana'));
  await b.click([...card2.querySelectorAll('button')].find(x => x.textContent.trim() === 'Ver devedores'), 'Ver devedores');
  assert.equal(b.route(), 'financeiro');
  assert.equal(b.S.ui.finTab, 'receber');
  noErrors(b);
});

test('evolução: resumo compartilhável com habilidades, música e prática', async () => {
  const b = await boot();
  const txt = b.window.MF.evolutionSummary('ana');
  assert.match(txt, /Evolução de Ana/);
  assert.match(txt, /Habilidades: \d+% do caminho/);
  assert.match(txt, /Ritmo e pulso:/);
  assert.match(txt, /Prática:/);
  await b.click(b.byText('#side-nav a', 'Evolução musical'), 'Evolução');
  await b.click(b.$('[data-act="go"][data-stutab="evo"]'), 'aluno na evolução');
  await b.click(b.$('[data-act="evo-share"]'), 'Compartilhar resumo');
  assert.match(b.$('#modal-root').textContent, /Resumo de evolução de Ana/);
  assert.match(b.$('#m-text').value, /Habilidades:/);
  noErrors(b);
});

test('ferramentas na aula e reposições devidas', async () => {
  const b = await boot();
  await b.click(b.byText('button', 'Metrônomo e tons'), 'ferramentas rápidas');
  assert.match(b.$('#modal-root').textContent, /Metrônomo e tons de referência/);
  assert.ok(b.$('#metro-play'), 'botão do metrônomo');
  assert.ok(b.$('#modal-root [data-act="tone"]'), 'tons de referência');
  await b.click(b.byText('#modal-root button', 'Voltar para a aula'), 'voltar');
  assert.equal(b.route(), 'dashboard');
  const card = [...b.$$('.card')].find(c => c.querySelector('h2') && c.querySelector('h2').textContent.includes('Reposições devidas'));
  assert.ok(card, 'card Reposições devidas');
  assert.match(card.textContent, /Bruno Lima/);
  await b.click([...card.querySelectorAll('button')].find(x => x.textContent.includes('Agendar reposição')), 'agendar reposição');
  assert.match(b.$('#modal-root').textContent, /Agendar reposição/);
  noErrors(b);
});
