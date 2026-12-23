const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('./src/00a-music-core.js');

test('frequências e nomes de notas',()=>{
  assert.equal(Math.round(C.midiFreq(69)),440);
  assert.equal(C.noteName(60),'Dó4');
  assert.equal(C.noteName(61,'en'),'C#4');
});
test('escalas e acordes',()=>{
  assert.deepEqual(C.scaleNotes(60,'maior').map(n=>n.en),['C4','D4','E4','F4','G4','A4','B4','C5']);
  assert.deepEqual(C.chordNotes(57,'menor7').map(n=>n.en),['A3','C4','E4','G4']);
  assert.equal(C.scaleNotes(62,'blues').length,7);
});
test('metrônomo e tap tempo',()=>{
  assert.equal(C.beatMs(120,1),500);
  assert.equal(C.beatMs(120,2),250);
  assert.equal(C.tapTempo([0,500,1000,1500]),120);
  assert.equal(C.tempoName(72),'Adagio');
});
test('prática semanal, mensal e sequência',()=>{
  const rows=[{date:'2026-12-21',minutes:30},{date:'2026-12-22',minutes:20},{date:'2026-12-23',minutes:40},{date:'2026-11-30',minutes:60}];
  const s=C.practiceStats(rows,'2026-12-23',120);
  assert.equal(s.week,90);assert.equal(s.month,90);assert.equal(s.streak,3);assert.equal(s.pct,75);
});
test('habilidades e etapa da aula',()=>{
  const p=C.skillsProgress({[C.SKILLS[0]]:3,[C.SKILLS[1]]:2});
  assert.equal(p.done,2);assert.equal(p.pct,17);
  assert.equal(C.lessonStage({status:'agendada',date:'2026-12-23',start:'14:00',end:'15:00'},'2026-12-23','14:30'),'now');
  assert.equal(C.lessonStage({status:'agendada',date:'2026-12-22',start:'14:00',end:'15:00'},'2026-12-23','09:00'),'unrecorded');
});
test('ICS escapa texto e inclui alarme',()=>{
  const ics=C.lessonsICS([{id:'a1',studentId:'s1',date:'2026-12-24',start:'10:00',end:'11:00',status:'agendada',place:'Sala; 2',content:'Escala, ritmo'}],()=>'Ana','Estúdio');
  assert.match(ics,/DTSTART:20261224T100000/);
  assert.match(ics,/Sala\\; 2/);
  assert.match(ics,/TRIGGER:-PT60M/);
});
test('resumo da aula e idade do backup',()=>{
  const t=C.lessonSummary({name:'Ana',date:'23/12/2026',content:'Acordes',homework:'10 min por dia',nextStep:'Pestana'});
  assert.match(t,/Trabalhamos: Acordes/);assert.match(t,/Para praticar/);
  assert.equal(C.backupAge('2026-11-23','2026-12-23'),30);
  assert.equal(C.backupAge('','2026-12-23'),null);
});
