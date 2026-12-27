
/* ---------- ferramentas de prática, diário da aula e habilidades ---------- */
let audioCtx=null,metroTimer=null,metroBeat=0,tapTimes=[];
function ac(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw new Error('Áudio não suportado neste navegador.');if(!audioCtx)audioCtx=new AC();if(audioCtx.state==='suspended')audioCtx.resume();return audioCtx;}
function playTone(freq,dur=.9,when=0,vol=.16){try{const c=ac(),t=c.currentTime+when,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(c.destination);o.start(t);o.stop(t+dur+.05);}catch(e){toast(errMsg(e),'bad');}}
function click(accent){try{const c=ac(),t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=accent?1568:1046;g.gain.setValueAtTime(accent?.22:.13,t);g.gain.exponentialRampToValueAtTime(.0001,t+.07);o.connect(g).connect(c.destination);o.start(t);o.stop(t+.09);}catch(e){}}
function stopMetronome(){if(metroTimer){clearInterval(metroTimer);metroTimer=null;}const b=document.getElementById('metro-play');if(b)b.textContent='▶ Iniciar';document.querySelectorAll('.beatdot').forEach(x=>x.classList.remove('on'));}
function startMetronome(){stopMetronome();metroBeat=0;const tick=()=>{const beats=+S.ui.beats||4,sub=+S.ui.sub||1,pos=metroBeat%(beats*sub),main=pos%sub===0,beat=Math.floor(pos/sub);click(main&&beat===0);document.querySelectorAll('.beatdot').forEach((x,i)=>x.classList.toggle('on',main&&i===beat));const ring=document.getElementById('metro-ring');if(ring){ring.classList.remove('pulse');void ring.offsetWidth;ring.classList.add('pulse');}metroBeat++;};tick();metroTimer=setInterval(tick,MC.beatMs(S.ui.bpm,S.ui.sub));const b=document.getElementById('metro-play');if(b)b.textContent='■ Parar';}
function vFerramentas(){const u=S.ui,root=+u.root,scale=MC.scaleNotes(root,u.scale),chord=MC.chordNotes(root,u.chord),ps=practiceStats();
 const roots=MC.NOTES.map((n,i)=>[60+i,n]);const guitar=[['Mi grave',40],['Lá',45],['Ré',50],['Sol',55],['Si',59],['Mi agudo',64]];
 return topbar('Ferramentas','Metrônomo, tons de referência, escalas, acordes e prática')+
 `<section class="stage"><div class="stage-head"><div><small>Metrônomo</small><h2><span id="bpm-num">${u.bpm}</span> <span class="bpm-unit">bpm</span></h2><p id="bpm-name">${MC.tempoName(u.bpm)}</p></div><div id="metro-ring" class="metro-ring"><button id="metro-play" class="playbtn" data-act="metro-toggle" aria-label="Iniciar ou parar metrônomo">▶ Iniciar</button></div></div>
 <div class="beatdots" aria-hidden="true">${Array.from({length:+u.beats},(_,i)=>`<i class="beatdot${i?'':' first'}"></i>`).join('')}</div>
 <label class="fld light"><span>Andamento</span><input id="bpm-range" type="range" min="30" max="240" value="${u.bpm}" aria-label="Batidas por minuto"></label>
 <div class="toolrow"><button class="btn" data-act="bpm-step" data-d="-5">−5</button><button class="btn" data-act="bpm-step" data-d="-1">−1</button><button class="btn gold" data-act="bpm-tap">Toque no ritmo</button><button class="btn" data-act="bpm-step" data-d="1">+1</button><button class="btn" data-act="bpm-step" data-d="5">+5</button></div>
 <div class="toolrow">${[60,72,84,96,120].map(b=>`<button class="chipbtn${+u.bpm===b?' on':''}" data-act="bpm-set" data-b="${b}">${b}</button>`).join('')}</div>
 <div class="frow">${fld('Compasso',sel('beats',[[2,'2 tempos'],[3,'3 tempos'],[4,'4 tempos'],[6,'6 tempos']],u.beats))}${fld('Subdivisão',sel('sub',[[1,'Semínimas'],[2,'Colcheias'],[3,'Tercinas'],[4,'Semicolcheias']],u.sub))}</div></section>
 <div class="grid g2"><section class="card"><h2>Tons de referência</h2><p class="sub">Toque para ouvir. Útil para afinar de ouvido e treinar percepção.</p><div class="notegrid">${MC.NOTES.map((n,i)=>`<button data-act="tone" data-midi="${60+i}"><b>${n}</b><small>${Math.round(MC.midiFreq(60+i))} Hz</small></button>`).join('')}</div><h3>Cordas do violão</h3><div class="toolrow">${guitar.map(g=>`<button class="btn sm" data-act="tone" data-midi="${g[1]}">${g[0]}</button>`).join('')}</div><p class="hint">Afinador por microfone não foi incluído para não pedir acesso ao microfone nem prometer precisão que varia por aparelho; os tons de referência funcionam offline.</p></section>
 <section class="card"><h2>Escalas e acordes</h2><div class="frow">${fld('Tônica',sel('root',roots,root))}${fld('Escala',sel('scale',Object.entries(MC.SCALES).map(([k,v])=>[k,v.name]),u.scale))}${fld('Acorde',sel('chord',Object.entries(MC.CHORDS).map(([k,v])=>[k,v.name]),u.chord))}</div>
 <h3>${E(MC.NOTES[root-60])} ${E(MC.SCALES[u.scale].name)}</h3><div class="notegrid small">${scale.map(n=>`<button data-act="tone" data-midi="${n.midi}"><b>${E(n.name.replace(/\d/,''))}</b><small>${E(n.en)}</small></button>`).join('')}</div>
 <div class="toolrow"><button class="btn primary" data-act="play-scale">Ouvir escala</button><button class="btn" data-act="play-chord">Ouvir acorde</button></div>
 <h3>${E(MC.NOTES[root-60])} ${E(MC.CHORDS[u.chord].name)}</h3><div class="toolrow">${chord.map(n=>`<span class="chip info">${E(n.name)}</span>`).join('')}</div></section></div>
 <section class="card"><h2>Prática da semana <button class="btn sm primary" data-act="practice-new">Registrar prática</button></h2><div class="stats">${stat('Minutos',ps.week,ps.goal?'meta '+ps.goal+' min':'','','data-act="practice-new"')}${stat('Sequência',ps.streak+' dia(s)','','','data-act="practice-new"')}${stat('Sessões',ps.sessions,'','','data-act="practice-new"')}${stat('No mês',ps.month+' min','','','data-act="practice-new"')}</div><div class="bar"><i style="width:${ps.pct}%"></i></div>
 ${S.practice.length?S.practice.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8).map(r=>`<div class="al"><span><button type="button" class="linklike" data-act="go" data-to="aluno-${r.studentId}" data-stutab="evo">${E(nameOf(r.studentId))}</button> · ${r.minutes} min<br><small class="dl">${BR(r.date)} · ${E(r.focus||'Prática livre')}${r.notes?' · '+E(r.notes):''}</small></span><button class="btn sm ghost" data-act="practice-del" data-id="${r.id}">Excluir</button></div>`).join(''):'<p class="sub">Nenhuma prática registrada ainda. Comece com 10 minutos — constância vence intensidade.</p>'}</section>`;
}
function practiceModal(sid){const st=studOpts(sid);modal({title:'Registrar prática',html:`<div class="frow">${fld('Aluno',sel('studentId',[['','Selecione…'],...st],sid||''))}${fld('Data',inp('date',S.today,'date'))}${fld('Minutos',inp('minutes',15,'number',{min:1,max:600}))}${fld('Foco',inp('focus','','text',{placeholder:'Ex.: troca de acordes'}))}</div><div class="toolrow">${[5,10,15,20,30,45,60].map(m=>`<button type="button" class="chipbtn" data-act="practice-min" data-m="${m}">${m} min</button>`).join('')}</div>${fld('Observações',area('notes','',{rows:2}))}${foot('Registrar')}`,
 submit:async f=>{const v=Object.fromEntries(new FormData(f)),min=Math.round(+v.minutes||0);if(!v.studentId)throw new Error('Escolha um aluno.');if(min<1||min>600)throw new Error('Informe de 1 a 600 minutos.');
 await put('practice',uid(),{studentId:v.studentId,date:v.date||S.today,minutes:min,focus:v.focus.trim(),notes:v.notes.trim(),createdAt:Date.now()});closeModal();toast(min+' minutos de prática registrados.');}});}
function skillsModal(sid){const s=S.sById[sid];if(!s)return;modal({title:'Habilidades de '+first(s.name),wide:true,html:`<p class="hint">Marque onde cada habilidade está hoje. Isso vira uma foto clara do progresso, sem nota nem pressão.</p><div class="skillform">${MC.SKILLS.map(k=>fld(k,sel('sk_'+k,[[0,'A iniciar'],[1,'Em desenvolvimento'],[2,'Consolidando'],[3,'Dominado']],(s.skills||{})[k]||0))).join('')}</div>${foot('Salvar habilidades')}`,
 submit:async f=>{const v=Object.fromEntries(new FormData(f)),skills={};MC.SKILLS.forEach(k=>skills[k]=+v['sk_'+k]||0);await upd('students',sid,{skills});closeModal();toast('Habilidades atualizadas.');}});}
function journalModal(lessonId){const l=S.lessons.find(x=>x.id===lessonId);if(!l)return;const s=S.sById[l.studentId],old=S.progress.filter(p=>p.lessonId===l.id).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0))[0]||lastProgress(l.studentId)||{};
 modal({title:'Diário da aula · '+first(nameOf(l.studentId)),wide:true,html:`<p class="sub">${BR(l.date)} · ${l.start}–${l.end} · ${E(s?.instrument||'Música')}</p>
 ${fld('O que trabalhamos',area('content',old.lessonId===l.id?old.content:(l.content||''),{rows:3,placeholder:'Ex.: acordes abertos, leitura rítmica e a introdução da música'}))}
 <div class="frow">${fld('Músicas e repertório',area('songs',old.lessonId===l.id?old.songs:(s?.currentSong||''),{rows:2}))}${fld('Técnicas e exercícios',area('techniques',old.lessonId===l.id?old.techniques:'',{rows:2}))}</div>
 ${fld('Para praticar em casa',area('homework',old.lessonId===l.id?old.homework:'',{rows:2,placeholder:'Claro e possível: o quê, quanto tempo, quantas vezes'}))}
 <div class="frow">${fld('Dificuldades percebidas',area('difficulties',old.lessonId===l.id?old.difficulties:'',{rows:2}))}${fld('Próximo passo',inp('nextStep',old.lessonId===l.id?old.nextStep:'','text',{placeholder:'Ex.: começar a pestana'}))}</div>
 ${fld('Observação particular',area('private',old.lessonId===l.id?old.private:'',{rows:2}))}
 <label class="chk"><label><input type="checkbox" name="done" checked> Marcar aula como realizada</label></label>${foot('Salvar diário')}`,
 submit:async f=>{const v=Object.fromEntries(new FormData(f));if(![v.content,v.songs,v.techniques,v.homework,v.nextStep].some(x=>x.trim()))throw new Error('Conte pelo menos o que foi trabalhado ou a tarefa de casa.');
  const rec={studentId:l.studentId,lessonId:l.id,date:l.date,type:'aula',content:v.content.trim(),exercises:'',songs:v.songs.trim(),techniques:v.techniques.trim(),difficulties:v.difficulties.trim(),homework:v.homework.trim(),nextStep:v.nextStep.trim(),private:v.private.trim(),links:old.links||[],createdAt:Date.now()};
  if(old.lessonId===l.id)await put('progress',old.id,{...old,...rec});else await put('progress',uid(),rec);
  if(v.done)await upd('lessons',l.id,{status:'realizada',justified:false,cancelReason:'',makeupNeeded:false,content:v.content.trim()});
  if(v.songs.trim())await upd('students',l.studentId,{currentSong:v.songs.trim().split('\n')[0]});
  closeModal();toast('Diário salvo.','',{label:'Enviar resumo',fn:()=>shareLesson(l.id)});}});}
async function shareLesson(lessonId){const l=S.lessons.find(x=>x.id===lessonId);if(!l)return;const s=S.sById[l.studentId],p=S.progress.filter(x=>x.lessonId===l.id).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0))[0]||lastProgress(l.studentId)||{};
 const text=MC.lessonSummary({name:first(nameOf(l.studentId)),date:BR(l.date),content:p.content||l.content,songs:p.songs,homework:p.homework||p.exercises,nextStep:p.nextStep});
 if(navigator.share){try{await navigator.share({title:'Resumo da aula',text});return;}catch(e){if(e&&e.name==='AbortError')return;}}
 const ph=s&&(s.guardianPhone||s.whatsapp||s.phone);if(ph){window.open(waLink(ph,text),'_blank','noopener');return;}
 try{await navigator.clipboard.writeText(text);toast('Resumo copiado.');}catch(e){toast('Não foi possível compartilhar neste navegador.','bad');}}
function exportAgendaICS(){const from=S.today,to=addDays(from,90),ls=S.lessons.filter(l=>l.date>=from&&l.date<=to&&l.status==='agendada').sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
 if(!ls.length){toast('Nenhuma aula futura para exportar.');return;}saveFile('musicflow-agenda.ics',MC.lessonsICS(ls,nameOf,cfg().studio)).then(ok=>{if(ok)toast(ls.length+' aula(s) exportada(s) para o calendário.');});}
async function enableLocalNotifs(){if(!('Notification' in window)){toast('Este navegador não suporta avisos.','bad');return;}
 const p=await Notification.requestPermission();if(p!=='granted'){toast('Permissão de avisos não concedida.','bad');return;}
 try{localStorage.setItem('mf_notif','1');}catch(e){}toast('Avisos ativados neste aparelho.');checkLocalNotifs(true);}
function checkLocalNotifs(force){try{if(localStorage.getItem('mf_notif')!=='1'||!('Notification' in window)||Notification.permission!=='granted'||!S.ready)return;
 const key='mf_notif_'+S.today;if(!force&&localStorage.getItem(key))return;localStorage.setItem(key,'1');
 const today=S.lessons.filter(l=>l.date===S.today&&l.status==='agendada').length,over=S.invoices.filter(i=>!i.cancelled&&S.info[i.id]?.overdue).length;
 if(today||over)new Notification('MusicFlow',{body:[today?today+' aula(s) hoje':'',over?over+' mensalidade(s) vencida(s)':''].filter(Boolean).join(' · ')});}catch(e){}}

/* ---------- ferramentas rápidas dentro da aula (sem perder o contexto) ---------- */
function toolsQuickModal(){const u=S.ui,guitar=[['Mi grave',40],['Lá',45],['Ré',50],['Sol',55],['Si',59],['Mi agudo',64]];
 modal({title:'Metrônomo e tons de referência',html:`<section class="stage"><div class="stage-head"><div><small>Metrônomo</small><h2><span id="bpm-num">${u.bpm}</span> <span class="bpm-unit">bpm</span></h2><p id="bpm-name">${MC.tempoName(u.bpm)}</p></div><div id="metro-ring" class="metro-ring"><button id="metro-play" class="playbtn" data-act="metro-toggle" aria-label="Iniciar ou parar metrônomo">▶ Iniciar</button></div></div>
 <div class="beatdots" aria-hidden="true">${Array.from({length:+u.beats},(_,i)=>`<i class="beatdot${i?'':' first'}"></i>`).join('')}</div>
 <label class="fld light"><span>Andamento</span><input id="bpm-range" type="range" min="30" max="240" value="${u.bpm}" aria-label="Batidas por minuto"></label>
 <div class="toolrow"><button class="btn" data-act="bpm-step" data-d="-5">−5</button><button class="btn" data-act="bpm-step" data-d="-1">−1</button><button class="btn gold" data-act="bpm-tap">Toque no ritmo</button><button class="btn" data-act="bpm-step" data-d="1">+1</button><button class="btn" data-act="bpm-step" data-d="5">+5</button></div>
 <div class="toolrow">${[60,72,84,96,120].map(b=>`<button class="chipbtn${+u.bpm===b?' on':''}" data-act="bpm-set" data-b="${b}">${b}</button>`).join('')}</div></section>
 <h3>Tons de referência</h3><div class="notegrid">${MC.NOTES.map((n,i)=>`<button data-act="tone" data-midi="${60+i}"><b>${n}</b><small>${Math.round(MC.midiFreq(60+i))} Hz</small></button>`).join('')}</div>
 <h3>Cordas do violão</h3><div class="toolrow">${guitar.map(g=>`<button class="btn sm" data-act="tone" data-midi="${g[1]}">${g[0]}</button>`).join('')}</div>
 <div class="mf"><button type="button" class="btn primary" data-act="close">Voltar para a aula</button></div>`});}

/* ---------- resumo de evolução compartilhável ---------- */
function evolutionSummary(sid){const s=S.sById[sid];if(!s)return '';
 const sk=MC.skillsProgress(s.skills),pr=practiceStats(s.id,s.practiceGoal||cfg().practiceGoal),
 ls=S.lessons.filter(l=>l.studentId===s.id),at=attOf(ls),
 recent=ls.filter(l=>l.status==='realizada'&&l.date>=addDays(S.today,-90)).length,
 goals=S.goals.filter(g=>g.studentId===s.id&&g.status==='andamento'),
 last=lastProgress(s.id),C=cfg(),lv=['A iniciar','Em desenvolvimento','Consolidando','Dominado'];
 const lines=[`🎵 Evolução de ${first(s.name)}${s.instrument?' · '+s.instrument:''}${C.studio?' · '+C.studio:''}`,'',
  `Habilidades: ${sk.pct}% do caminho (${sk.done} de ${sk.total} consolidadas)`,
  ...MC.SKILLS.map((k,i)=>`• ${k}: ${lv[sk.vals[i]]}`),''];
 if(s.currentSong)lines.push(`Música atual: ${s.currentSong}`);
 if(goals.length)lines.push(`Meta em andamento: ${goals.map(g=>g.desc).join('; ')}`);
 lines.push(`Prática: ${pr.week} min nesta semana (meta ${s.practiceGoal||C.practiceGoal} min) · sequência de ${pr.streak} dia(s)`);
 lines.push(`Aulas realizadas nos últimos 90 dias: ${recent}${at.pct!==null?' · presença de '+at.pct+'%':''}`);
 if(last&&last.nextStep)lines.push(`Próximo passo: ${last.nextStep}`);
 if(C.teacher)lines.push('',`— ${first(C.teacher)}`);
 return lines.join('\n');}
async function shareEvolution(sid){const s=S.sById[sid];if(!s)return;const text=evolutionSummary(sid);
 if(navigator.share){try{await navigator.share({title:'Evolução de '+first(s.name),text});return;}catch(e){if(e&&e.name==='AbortError')return;}}
 try{await navigator.clipboard.writeText(text);toast('Resumo de evolução copiado. Cole no WhatsApp de quem quiser.');return;}catch(e){}
 modal({title:'Resumo de evolução de '+first(s.name),html:`${fld('Texto do resumo',area('text',text,{rows:14}))}<div class="mf"><button type="button" class="btn" data-act="copy">Copiar texto</button><a class="btn primary" target="_blank" rel="noopener" href="${waLink(s.guardianPhone||s.whatsapp||s.phone,text)}">${ICON('chat')}Abrir no WhatsApp</a></div>`});}
