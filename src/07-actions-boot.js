
/* ---------- exemplos, backup, imagens ---------- */
async function loadDemo(){const T=S.today,ym=T.slice(0,7),pm=addMonths(ym,-1),sub=(a,b)=>diffDays(a,b);
 const defs=[['Ana Beatriz Souza','Violão',28000,5,2,'14:00','presencial','Estúdio','ativo'],['Pedro Henrique Lima','Piano',32000,10,3,'16:00','online','','ativo'],['Marina Costa','Canto',26000,15,4,'18:30','presencial','Estúdio','ativo'],['João Vitor Ramos','Guitarra',0,5,6,'09:00','presencial','Estúdio','experimental']];
 toast('Carregando exemplos…');
 for(let i=0;i<defs.length;i++){const d=defs[i],id='demo'+i,s={demo:true,name:d[0],instrument:d[1],level:i?'basico':'iniciante',status:d[8],planId:'mensal',planType:'mensal',monthlyValue:d[2],contractValue:0,discount:0,dueDay:d[3],startDate:addDays(T,-120),days:[d[4]],time:d[5],duration:60,modality:d[6],location:d[7],weekly:1,phone:'(11) 99999-000'+i,whatsapp:'(11) 99999-000'+i,createdAt:Date.now()+i,archived:false};
  await put('students',id,s);
  const base=addDays(T,((d[4]-dow(T))+7)%7);
  for(let w=-3;w<=3;w++){const date=addDays(base,7*w);const past=date<T;await put('lessons','demo'+i+'l'+(w+3),{demo:true,studentId:id,date,start:d[5],end:addMin(d[5],60),duration:60,modality:d[6],place:d[7],status:past?(i===1&&w===-1?'falta':'realizada'):'agendada',justified:i===1&&w===-1,makeupNeeded:i===1&&w===-1,content:past&&i===0?'Acordes abertos e ritmo básico':'',notes:'',createdAt:Date.now()});}
  if(d[2]){for(const m of [pm,ym]){const inv={demo:true,studentId:id,competence:m,expected:d[2],discount:0,due:dueFor(m,d[3]),cancelled:false,notes:'',label:'',createdAt:Date.now(),adjustments:[]};await put('invoices',id+'_'+m,inv);
    const pay=(amt,date,method)=>put('payments','demo'+i+m.replace('-',''),{demo:true,invoiceId:id+'_'+m,studentId:id,amount:amt,date,method,notes:'',createdAt:Date.now(),voided:false});
    if(m===pm)await pay(d[2],inv.due<=T?inv.due:T,'Pix');else if(i===0&&inv.due<=T)await pay(d[2],inv.due,'Pix');else if(i===1)await pay(Math.round(d[2]/2),T,'Dinheiro');}}}
 await put('goals','demogoal',{demo:true,studentId:'demo0',desc:'Tocar a primeira música completa',kind:'curto',deadline:addDays(T,30),created:addDays(T,-20),status:'andamento'});
 await put('progress','demoprog',{demo:true,studentId:'demo0',date:addDays(T,-7),type:'aula',content:'Acordes abertos e ritmo básico',exercises:'Troca entre Dó e Sol por 10 minutos por dia',songs:'',techniques:'Pestana inicial',difficulties:'Troca de acordes',private:'',links:[],createdAt:Date.now()});
 toast('Exemplos carregados. Remova quando quiser em Configurações.');}
async function wipeAll(){
 if(!await ask({title:'Apagar todos os dados?',msg:'Isso apaga <b>todos</b> os alunos, pagamentos, aulas, evolução e configurações. Exporte um backup antes se quiser guardar uma cópia.',ok:'Continuar',danger:true}))return;
 if(!await ask({title:'Tem certeza?',msg:'Esta ação <b>não pode ser desfeita</b>. Tudo será apagado agora.',ok:'Apagar tudo',danger:true}))return;
 let n=0;for(const c of ['payments','invoices','lessons','progress','goals','students','audit'])for(const d of S[c].slice()){await del(c,d.id);n++;}
 await del('settings','main');toast('Todos os dados foram apagados.');}
async function clearDemo(){if(!await ask({title:'Remover exemplos',msg:'Todos os registros de exemplo serão apagados. Seus dados reais não são afetados.',ok:'Remover',danger:true}))return;let n=0;
 for(const c of ['payments','invoices','lessons','progress','goals','students'])for(const d of S[c].filter(x=>x.demo)){await del(c,d.id);n++;}
 for(const a of S.audit.filter(x=>String(x.studentId||'').startsWith('demo')))await del('audit',a.id);toast(n+' registros de exemplo removidos.');}
function resizeImg(file,max,type,q){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL(type,q));};im.onerror=rej;im.src=r.result;};r.onerror=rej;r.readAsDataURL(file);});}
async function backup(){const data={app:'MusicFlow',version:1,exportedAt:new Date().toISOString(),settings:S.settings||{}};COLS.forEach(c=>data[c]=S[c]);await saveFile(`musicflow-backup-${S.today}.json`,JSON.stringify(data));try{localStorage.setItem('mf_last_backup',S.today);}catch(e){}}
async function importBackup(file){let d;try{d=JSON.parse(await file.text());}catch(e){toast('Arquivo inválido.','bad');return;}if(!d||d.app!=='MusicFlow'){toast('Este arquivo não é um backup do MusicFlow.','bad');return;}
 const tot=COLS.reduce((a,c)=>a+(Array.isArray(d[c])?d[c].length:0),0);if(!await ask({title:'Restaurar backup',msg:`Serão gravados ${tot} registros. Registros com o mesmo identificador serão substituídos; o que não está no backup permanece.`,ok:'Restaurar'}))return;
 toast('Restaurando…');if(d.settings&&Object.keys(d.settings).length)await put('settings','main',d.settings);
 for(const c of COLS)for(const r of d[c]||[]){const {id,...rest}=r;if(id)await put(c,id,rest);}toast('Backup restaurado.');}
async function saveCfg(){const g=id=>($('#c-'+id)||{}).value||'';const dur=+g('duration'),dd=+g('dueDay');
 if(!(dur>=15&&dur<=240))return toast('A duração padrão deve ficar entre 15 e 240 minutos.','bad');if(!(dd>=1&&dd<=31))return toast('O dia de vencimento deve ficar entre 1 e 31.','bad');
 const methods=[...document.querySelectorAll('#c-methods input:checked')].map(i=>i.value);if(!methods.length)return toast('Marque pelo menos uma forma de pagamento.','bad');
 const plans=[...document.querySelectorAll('#plans .prow')].map(r=>({id:r.dataset.plan,name:r.querySelector('[data-k=n]').value.trim(),type:r.querySelector('[data-k=t]').value,value:toCents(r.querySelector('[data-k=v]').value)})).filter(p=>p.name);
 if(!plans.length)return toast('Mantenha pelo menos um plano.','bad');const notif={};document.querySelectorAll('#c-notif input').forEach(i=>notif[i.value]=i.checked);
 const tpl={};['pay','paid','lesson','makeup','bday'].forEach(k=>tpl[k]=g('tpl-'+k).trim()||DEF.tpl[k]);
 await put('settings','main',{...(S.settings||{}),teacher:g('teacher').trim(),studio:g('studio').trim()||'MusicFlow',phone:g('phone').trim(),whatsapp:g('whatsapp').trim(),email:g('email').trim(),address:g('address').trim(),logo:g('logo'),tz:g('tz'),duration:dur,dueDay:dd,hours:g('hours').trim(),methods,policy:g('policy').trim(),plans,tpl,notif});
 S.dirtyCfg=false;toast('Configurações salvas.');}

/* ---------- ações ---------- */
const A={
 go(el){if(el.dataset.fintab)S.ui.finTab=el.dataset.fintab;if(el.dataset.gen)genInvoices(S.today.slice(0,7)).then(n=>toast(n?`${n} mensalidade(s) gerada(s).`:'Nenhuma mensalidade nova.')).catch(e=>toast(errMsg(e),'bad'));closeModal();navTo(el.dataset.to);},
 'go-evo'(){S.keepTab=true;S.ui.tab='evo';},
 month(el){const d=+el.dataset.d;S.month=d?addMonths(S.month,d):S.today.slice(0,7);render();},
 fab:fabModal,search:searchModal,bell:bellModal,more:moreModal,
 close(){closeModal();},ovclick(el,e){if(e.target===el)closeModal();},
 'cf-yes'(){$('#confirm-root').innerHTML='';if(CF)CF(true);CF=null;},'cf-no'(){$('#confirm-root').innerHTML='';if(CF)CF(false);CF=null;},
 'stu-new'(){openStudent();},'stu-edit'(el){openStudent(el.dataset.id);},'stu-archive'(el){archiveModal(el.dataset.id);},'stu-react'(el){reactivate(el.dataset.id);},'stu-status'(el){statusModal(el.dataset.id);},
 tab(el){S.ui.tab=el.dataset.t;render();},
 step(el){const i=+el.dataset.i,f=el.closest('form');f.querySelectorAll('[data-step]').forEach(s=>s.hidden=+s.dataset.step!==i);f.querySelectorAll('.stp').forEach((b,k)=>b.classList.toggle('on',k===i));},
 'inv-new'(el){invNewModal(el.dataset.sid);},'inv-edit'(el){invEditModal(el.dataset.id);},'inv-cancel'(el){setInvCancelled(el.dataset.id,true);},'inv-reopen'(el){setInvCancelled(el.dataset.id,false);},
 async 'inv-gen'(){const n=await genInvoices(S.month);toast(n?`${n} mensalidade(s) de ${mlabel(S.month)} gerada(s).`:'Todas as mensalidades deste mês já foram geradas.');},
 pay(el){payModal({studentId:el.dataset.sid,invoiceId:el.dataset.inv});},'pay-void'(el){voidModal(el.dataset.id);},
 msg(el){msgModal({sid:el.dataset.sid,type:el.dataset.type,inv:el.dataset.inv,les:el.dataset.les});},
 'les-new'(el){lessonModal({date:el.dataset.date,studentId:el.dataset.sid});},'les-edit'(el){lessonModal({id:el.dataset.id});},
 'les-makeup'(el){const l=S.lessons.find(x=>x.id===el.dataset.id);lessonModal({studentId:l.studentId,makeupOf:l.id});},
 async 'les-del'(el){const l=S.lessons.find(x=>x.id===el.dataset.id);if(!await ask({title:'Excluir aula',msg:`Excluir a aula de ${E(nameOf(l.studentId))} em ${BR(l.date)}? Aulas já registradas devem ser canceladas, não excluídas.`,ok:'Excluir',danger:true}))return;
  await del('lessons',l.id);if(l.makeupOf)await upd('lessons',l.makeupOf,{makeupLessonId:null});closeModal();toast('Aula excluída.');},
 presente(el){const id=el.dataset.id;if(el.dataset.close)closeModal();markLesson(id,{status:'realizada',justified:false,cancelReason:'',makeupNeeded:false},'Presença registrada.').catch(e=>toast(errMsg(e),'bad'));},
 falta(el){faltaModal(el.dataset.id);},
 reabrir(el){upd('lessons',el.dataset.id,{status:'agendada',justified:false,cancelReason:'',makeupNeeded:false}).then(()=>toast('Registro desfeito.')).catch(e=>toast(errMsg(e),'bad'));},
 fintab(el){S.ui.finTab=el.dataset.t;render();},
 'ag-mode'(el){S.ui.agMode=el.dataset.m;render();},
 'ag-nav'(el){const d=+el.dataset.d,m=S.ui.agMode;S.ui.agDate=m==='month'?addMonths(S.ui.agDate.slice(0,7),d)+'-01':addDays(S.ui.agDate,d*(m==='day'?1:7));render();},
 'ag-today'(){S.ui.agDate=S.today;render();},'ag-day'(el){S.ui.agDate=el.dataset.date;S.ui.agMode='day';render();},
 'evo-new'(el){evoModal(el.dataset.sid);},'goal-new'(el){goalModal(el.dataset.sid);},'note-new'(el){noteModal(el.dataset.sid);},
 async 'evo-del'(el){if(!await ask({title:'Excluir registro',msg:'Excluir este registro pedagógico?',ok:'Excluir',danger:true}))return;await del('progress',el.dataset.id);toast('Registro excluído.');},
 'goal-st'(el){upd('goals',el.dataset.id,{status:el.dataset.st,doneAt:el.dataset.st==='concluida'?S.today:''}).catch(e=>toast(errMsg(e),'bad'));},
 reltab(el){S.ui.relTab=el.dataset.t;render();},exp(el){exportReport(el.dataset.k);},receipt(el){return receipt(el.dataset.id);},
 'pal'(el){const k=el.dataset.p;S.settings={...(S.settings||{}),palette:k};applyPal();document.querySelectorAll('#pals .pal').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.p===k)));put('settings','main',S.settings).then(()=>toast('Cores atualizadas.')).catch(e=>toast(errMsg(e),'bad'));},'cfg-save'(){saveCfg().catch(e=>toast(errMsg(e),'bad'));},
 'plan-add'(){$('#plans').insertAdjacentHTML('beforeend',planRow({id:uid(),name:'',type:'mensal',value:0}));S.dirtyCfg=true;},
 'plan-del'(el){el.closest('.prow').remove();S.dirtyCfg=true;},
 backup(){backup();},'pwa-install'(){return window.MFX.install().then(ok=>{toast(ok?'App instalado.':'Instalação cancelada.');render();});},'pwa-dismiss'(){try{localStorage.setItem('mf_install_dismissed','1');}catch(e){}render();},'demo-load'(){loadDemo().catch(e=>toast(errMsg(e),'bad'));},'wipe-all'(){wipeAll().catch(e=>toast(errMsg(e),'bad'));},'demo-clear'(){clearDemo().catch(e=>toast(errMsg(e),'bad'));},
 copy(){const t=$('#m-text');t.select();(navigator.clipboard?navigator.clipboard.writeText(t.value):Promise.reject()).then(()=>toast('Texto copiado.')).catch(()=>toast('Selecione o texto e copie manualmente.'));},
 'qa-presenca'(){todayPick('presenca');},'qa-falta'(){todayPick('falta');},
 'inv-gen-month'(){}
};
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const fn=A[el.dataset.act];if(!fn)return;
 if(el.dataset.act==='ovclick'&&e.target!==el)return;const r=fn(el,e);if(r&&r.catch)r.catch(err=>toast(errMsg(err),'bad'));});
const onFilter=e=>{const t=e.target;if(t.closest&&t.closest('#cfgform'))S.dirtyCfg=true;const k=t.dataset&&t.dataset.f;if(!k)return;const [a,b]=k.split('.');S.f[a][b]=t.type==='checkbox'?t.checked:t.value;schedule();};
document.addEventListener('input',onFilter);document.addEventListener('change',onFilter);
document.addEventListener('change',async e=>{const t=e.target,f=t.files&&t.files[0];if(!f)return;
 if(t.dataset.img){try{const url=await resizeImg(f,t.dataset.img==='logo'?160:192,t.dataset.img==='logo'?'image/png':'image/jpeg',.82),h=$('#'+(t.dataset.img==='logo'?'c-logo':'m-photo'));h.value=url;S.dirtyCfg=S.dirtyCfg||t.dataset.img==='logo';toast('Imagem pronta. Salve para aplicar.');}catch(err){toast('Não foi possível ler a imagem.','bad');}}
 else if(t.dataset.import){t.value='';importBackup(f).catch(err=>toast(errMsg(err),'bad'));}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('#confirm-root').innerHTML)A['cf-no']();else closeModal();}});
window.addEventListener('mfx-change',()=>{if(S.ready)render();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.ready){recompute();render();}});
window.addEventListener('hashchange',()=>{const old=S.route;S.route=parseRoute();if(S.route.name==='aluno'&&!S.keepTab&&(old.name!=='aluno'||old.id!==S.route.id))S.ui.tab='visao';S.keepTab=false;S.dirtyCfg=false;closeModal();render();window.scrollTo(0,0);});
async function boot(){S.route=parseRoute();render();const c=window.claude;if(!c||!c.use){S.nodb=true;render();return;}
 DB=await c.use('db');if(!DB){S.nodb=true;render();return;}subscribe();}
window.MF={extenso,makeReceiptPDF,bdayNext,bdays,S,A,invInfo,invFinal,monthStats,toCents,money,attOf,recompute,buildAlerts,reportData,makePDF,csvOf,addMonths,dueFor,conflictsFor,genInvoices,setDB:d=>{DB=d;}};
boot();
})();
