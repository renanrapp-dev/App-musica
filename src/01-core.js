(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ICON=n=>`<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const DIAS=['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
const DIA3=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
let TZ='America/Sao_Paulo';
function todayStr(){try{return new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}catch(e){return new Date().toISOString().slice(0,10);}}
function nowHM(){try{return new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());}catch(e){return new Date().toTimeString().slice(0,5);}}
const pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(Date.UTC(y,m-1,d));};
const fd=d=>d.toISOString().slice(0,10);
const addDays=(s,n)=>{const d=pd(s);d.setUTCDate(d.getUTCDate()+n);return fd(d);};
const diffDays=(a,b)=>Math.round((pd(a)-pd(b))/864e5);
const dow=s=>pd(s).getUTCDay();
const BR=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'—';
const addMonths=(ym,n)=>{let y=+ym.slice(0,4),m=+ym.slice(5,7)+n;y+=Math.floor((m-1)/12);m=((m-1)%12+12)%12+1;return y+'-'+String(m).padStart(2,'0');};
const mlabel=ym=>cap(MESES[+ym.slice(5,7)-1])+' de '+ym.slice(0,4);
const m3=ym=>cap(MESES[+ym.slice(5,7)-1].slice(0,3))+'/'+ym.slice(2,4);
const lastDay=ym=>new Date(Date.UTC(+ym.slice(0,4),+ym.slice(5,7),0)).getUTCDate();
const dueFor=(ym,day)=>ym+'-'+String(Math.min(Math.max(1,(day|0)||5),lastDay(ym))).padStart(2,'0');
const tmin=t=>{const [h,m]=(t||'00:00').split(':').map(Number);return h*60+m;};
const hm=n=>String(Math.floor(n/60)%24).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const addMin=(t,n)=>hm(tmin(t)+n);
const BRL=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const money=c=>BRL.format((c||0)/100).replace(/ /g,' ');
const cents2in=c=>c?(c/100).toFixed(2).replace('.',','):'';
const num=c=>((c||0)/100).toFixed(2).replace('.',',');
function toCents(v){if(typeof v==='number')return Math.round(v*100);let s=String(v||'').replace(/[^\d,.-]/g,'');if(!s)return 0;
 if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
 const n=parseFloat(s);return isFinite(n)?Math.round(n*100):0;}
const ageOf=(b,t)=>{if(!b)return null;const a=pd(b),n=pd(t);let y=n.getUTCFullYear()-a.getUTCFullYear();if(n.getUTCMonth()<a.getUTCMonth()||(n.getUTCMonth()===a.getUTCMonth()&&n.getUTCDate()<a.getUTCDate()))y--;return y;};

const DEF={theme:'auto',practiceGoal:90,lastBackupAt:'',teacher:'',studio:'MusicFlow',phone:'',whatsapp:'',email:'',address:'',tz:'America/Sao_Paulo',duration:60,dueDay:5,
 hours:'Seg a Sex, 08:00 às 20:00',methods:['Pix','Dinheiro','Transferência bancária','Cartão','Outros'],
 policy:'Cancelamentos com pelo menos 24 horas de antecedência podem ser repostos. Faltas sem aviso não geram reposição.',
 plans:[{id:'mensal',name:'Mensalidade',type:'mensal',value:0},{id:'pacote',name:'Pacote de aulas',type:'pacote',value:0},{id:'avulsa',name:'Aula avulsa',type:'avulsa',value:0}],
 tpl:{pay:'Olá, [nome]! Tudo bem? Passando para lembrar que sua mensalidade referente a [mês] vence no dia [data], no valor de [valor]. Qualquer dúvida, estou à disposição!',
 paid:'Olá, [nome]! Recebi o pagamento da mensalidade de [mês]. Obrigado! Seu pagamento está confirmado.',
 lesson:'Olá, [nome]! Passando para lembrar que nossa próxima aula de música será no dia [data], às [horário]. Até lá!',
 makeup:'Olá, [nome]! Temos uma reposição pendente referente à aula do dia [data]. Vamos combinar um novo horário?',
 bday:'Olá, [nome]! Feliz aniversário! Desejo muita saúde, alegria e muita música neste novo ano. Um abraço!',summary:'Olá, [nome]! Resumo da nossa aula: [conteúdo]. Para praticar: [tarefa]. Bons estudos!'},
 notif:{vencimentos:true,atrasos:true,aulas:true,reposicoes:true,compromissos:true,aniversarios:true}};
const S={ready:false,nodb:false,failed:false,slow:false,settings:null,students:[],invoices:[],payments:[],lessons:[],progress:[],goals:[],practice:[],audit:[],
 sById:{},invBy:{},paidBy:{},info:{},today:'',month:'',route:{name:'dashboard',id:null},dirtyCfg:false,
 ui:{tab:'visao',finTab:'receber',agMode:'week',agDate:'',relTab:'fin',bpm:84,beats:4,sub:1,root:60,scale:'maior',chord:'maior',toolStudent:''},
 f:{alunos:{q:'',inst:'',status:'',day:'',fin:'',sort:'name',arch:false},fin:{month:'cur',student:'',status:'',method:'',from:'',to:'',q:'',pm:'cur'},freq:{period:'month'},rel:{from:'',to:''}}};
function cfg(){const s=S.settings||{};return {...DEF,...s,tpl:{...DEF.tpl,...(s.tpl||{})},notif:{...DEF.notif,...(s.notif||{})},plans:s.plans&&s.plans.length?s.plans:DEF.plans,methods:s.methods&&s.methods.length?s.methods:DEF.methods};}
function backupInfo(){const last=cfg().lastBackupAt||(typeof lastBackup==='function'?lastBackup():'');const age=window.MusicCore?window.MusicCore.backupAge(last,S.today||todayStr()):null;
 return {last,age,due:age===null||age>7,txt:age===null?'nenhum backup baixado ainda':age===0?'último backup hoje':age===1?'último backup ontem':'último backup há '+age+' dias'};}
S.today=todayStr();S.month=S.today.slice(0,7);S.ui.agDate=S.today;S.f.rel={from:addMonths(S.month,-5),to:S.month};

/* ---------- regras financeiras (valores em centavos) ---------- */
const invFinal=i=>Math.max(0,(i.expected||0)-(i.discount||0));
function invInfo(i,paid,today){const f=invFinal(i);let st;
 if(i.cancelled)st='cancelada';else if(f<=0||paid>=f)st='paga';else if(paid>0)st='parcial';else st=i.due<today?'vencida':'avencer';
 const bal=i.cancelled?0:Math.max(0,f-paid),overdue=!i.cancelled&&bal>0&&i.due<today;
 return {final:f,paid,bal,status:st,overdue,days:overdue?diffDays(today,i.due):0,credit:Math.max(0,paid-f)};}
function normalizeData(){const okDate=x=>/^\d{4}-\d{2}-\d{2}$/.test(x||'');
 for(const s of S.students){s.name=String(s.name||'Aluno');if(!STATUS_ALUNO[s.status])s.status='ativo';s.days=Array.isArray(s.days)?s.days:[];}
 for(const l of S.lessons){if(!LESCHIP[l.status])l.status='agendada';if(!okDate(l.date))l.date=S.today;l.start=/^\d{2}:\d{2}$/.test(l.start||'')?l.start:'00:00';l.end=/^\d{2}:\d{2}$/.test(l.end||'')?l.end:addMin(l.start,l.duration||60);}
 for(const g of S.goals)if(!['andamento','concluida','cancelada'].includes(g.status))g.status='andamento';
 for(const i of S.invoices){if(!/^\d{4}-\d{2}$/.test(i.competence||''))i.competence=S.month;if(!okDate(i.due))i.due=dueFor(i.competence,5);}}
function recompute(){TZ=cfg().tz||TZ;S.today=todayStr();normalizeData();S.sById={};S.invBy={};S.paidBy={};S.info={};
 for(const s of S.students)S.sById[s.id]=s;
 for(const p of S.payments)if(!p.voided)S.paidBy[p.invoiceId]=(S.paidBy[p.invoiceId]||0)+p.amount;
 for(const i of S.invoices){S.info[i.id]=invInfo(i,S.paidBy[i.id]||0,S.today);(S.invBy[i.studentId]=S.invBy[i.studentId]||[]).push(i);}}
function monthStats(ym){let prev=0,bal=0,venc=0,pg=0,n=0;
 for(const i of S.invoices){if(i.cancelled||i.competence!==ym)continue;const x=S.info[i.id];n++;prev+=x.final;bal+=x.bal;if(x.overdue)venc+=x.bal;pg+=Math.min(x.paid,x.final);}
 let rec=0;for(const p of S.payments)if(!p.voided&&(p.date||'').slice(0,7)===ym)rec+=p.amount;
 return {prev,recebido:rec,bal,venc,pct:prev?Math.round(pg/prev*100):0,count:n};}
function finKey(sid){let any=false,over=false,open=false;for(const i of S.invBy[sid]||[]){if(i.cancelled)continue;any=true;const x=S.info[i.id];if(x.overdue)over=true;else if(x.bal>0)open=true;}return over?'vencida':open?'avencer':any?'emdia':'sem';}
const FINCHIP={vencida:['Em atraso','bad'],avencer:['A vencer','warn'],emdia:['Em dia','ok'],sem:['Sem cobrança','']};
const INVCHIP={avencer:['A vencer','warn'],vencida:['Vencida','bad'],parcial:['Parcialmente paga','warn'],paga:['Paga','ok'],cancelada:['Cancelada','']};
const LESCHIP={agendada:['Agendada','info'],realizada:['Realizada','ok'],cancel_aluno:['Cancelada pelo aluno','bad'],cancel_prof:['Cancelada pelo professor','bad'],falta:['Falta do aluno','bad'],reagendada:['Reagendada','warn']};
const STATUS_ALUNO={experimental:'Experimental',ativo:'Ativo',pausado:'Pausado',inadimplente:'Inadimplente',inativo:'Inativo'};
const ACTIVE_L=l=>!['cancel_aluno','cancel_prof','reagendada'].includes(l.status);
const isPendMk=l=>!!l.makeupNeeded&&!l.makeupLessonId&&['falta','cancel_aluno','cancel_prof','reagendada'].includes(l.status);
function conflictsFor(date,start,end,ignore){return S.lessons.filter(l=>l.id!==ignore&&l.date===date&&ACTIVE_L(l)&&tmin(l.start)<tmin(end)&&tmin(start)<tmin(l.end));}
function attOf(ls){let prev=0,real=0,falt=0,canc=0,prof=0,unm=0;
 for(const l of ls){if(l.date>S.today)continue;if(l.status==='agendada'&&l.date>=S.today)continue;
  if(l.status==='cancel_prof'){prof++;continue;}if(l.status==='reagendada')continue;prev++;
  if(l.status==='realizada')real++;else if(l.status==='falta')falt++;else if(l.status==='cancel_aluno')canc++;else unm++;}
 const mk=real+falt+canc;return {prev,real,falt,canc,prof,unm,pct:mk?Math.round(real/mk*100):null};}
const nameOf=id=>S.sById[id]?.name||'Aluno removido';
const isIncomplete=s=>{if(s.archived)return false;const a=ageOf(s.birth,S.today);
 return (!s.phone&&!s.whatsapp)||!s.instrument||(['ativo','inadimplente'].includes(s.status)&&s.planType==='mensal'&&!s.monthlyValue)||(a!==null&&a<18&&!s.guardianName);};
function nextLessons(n){const now=nowHM();return S.lessons.filter(l=>l.status==='agendada'&&(l.date>S.today||(l.date===S.today&&l.end>=now))).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)).slice(0,n);}
const MC=window.MusicCore;
const practiceOf=sid=>S.practice.filter(r=>!sid||r.studentId===sid);
const practiceStats=(sid,goal)=>MC.practiceStats(practiceOf(sid),S.today,goal??cfg().practiceGoal);
const lastProgress=sid=>S.progress.filter(p=>p.studentId===sid&&p.type!=='obs').sort((a,b)=>b.date.localeCompare(a.date)||(b.createdAt||0)-(a.createdAt||0))[0];
function buildAlerts(){const out=[],T=S.today,t7=addDays(T,7),sum=(a,f)=>a.reduce((s,i)=>s+f(i),0);
 const open=S.invoices.filter(i=>!i.cancelled&&S.info[i.id].bal>0),bal=i=>S.info[i.id].bal;
 const over=open.filter(i=>S.info[i.id].overdue);
 if(over.length)out.push({k:'atrasos',lv:'bad',txt:`${over.length} mensalidade(s) vencida(s), total ${money(sum(over,bal))}`,to:'financeiro',fin:'receber'});
 const t0=open.filter(i=>i.due===T);if(t0.length)out.push({k:'vencimentos',lv:'warn',txt:`${t0.length} mensalidade(s) vence(m) hoje, total ${money(sum(t0,bal))}`,to:'financeiro',fin:'receber'});
 const sn=open.filter(i=>i.due>T&&i.due<=t7);if(sn.length)out.push({k:'vencimentos',lv:'warn',txt:`${sn.length} mensalidade(s) vencem nos próximos 7 dias, total ${money(sum(sn,bal))}`,to:'financeiro',fin:'receber'});
 const by={};open.forEach(i=>by[i.studentId]=(by[i.studentId]||0)+1);const mu=Object.keys(by).filter(k=>by[k]>1);
 if(mu.length)out.push({k:'atrasos',lv:'bad',txt:`Mais de uma mensalidade em aberto: ${mu.slice(0,3).map(nameOf).join(', ')}${mu.length>3?' e outros':''}`,to:'financeiro',fin:'receber'});
 const act=S.students.filter(s=>!s.archived&&['ativo','experimental','inadimplente'].includes(s.status));
 const nl=act.filter(s=>!S.lessons.some(l=>l.studentId===s.id&&l.status==='agendada'&&l.date>=T));
 if(nl.length)out.push({k:'compromissos',lv:'warn',txt:`${nl.length} aluno(s) sem aulas agendadas: ${nl.slice(0,3).map(s=>s.name).join(', ')}${nl.length>3?' e outros':''}`,to:'agenda',extra:' data-agmode="list"'});
 const pm=S.lessons.filter(isPendMk);if(pm.length)out.push({k:'reposicoes',lv:'warn',txt:`${pm.length} reposição(ões) pendente(s) para reagendar`,to:'frequencia'});
 const um=S.lessons.filter(l=>l.status==='agendada'&&l.date<T);if(um.length)out.push({k:'compromissos',lv:'warn',txt:`${um.length} aula(s) passada(s) sem registro de presença`,to:'frequencia'});
 const inc=S.students.filter(isIncomplete);if(inc.length)out.push({k:'compromissos',lv:'info',txt:`${inc.length} aluno(s) com cadastro incompleto: ${inc.slice(0,3).map(s=>s.name).join(', ')}${inc.length>3?' e outros':''}`,to:'alunos'});
 bdays(T,7).slice(0,5).forEach(b=>{const w=b.diff===0?'hoje':b.diff===1?'amanhã':`em ${b.diff} dias (${BR(b.date).slice(0,5)})`;out.push({k:'aniversarios',lv:'info',txt:`Aniversário de ${b.s.name} ${w}${b.age>0&&b.age<120?` (${b.age} anos)`:''}`,to:'aluno-'+b.s.id,msg:b.s.id});});
 const cm=T.slice(0,7),miss=S.students.filter(s=>!s.archived&&s.planType==='mensal'&&s.monthlyValue&&['ativo','inadimplente'].includes(s.status)&&!S.invoices.some(i=>i.id===s.id+'_'+cm));
 if(miss.length)out.push({k:'vencimentos',lv:'info',txt:`${miss.length} aluno(s) sem mensalidade gerada em ${mlabel(cm).toLowerCase()}`,to:'financeiro',fin:'mens',gen:1});
 return out;}
function notifs(){const n=cfg().notif;const a=buildAlerts().filter(x=>n[x.k]);
 if(n.aulas){const t=S.lessons.filter(l=>l.status==='agendada'&&l.date===S.today&&l.end>=nowHM()).sort((x,y)=>x.start.localeCompare(y.start));
  t.slice(0,4).forEach(l=>a.push({k:'aulas',lv:'info',txt:`Hoje às ${l.start}: ${nameOf(l.studentId)}`,to:'agenda'}));}
 return a;}

/* ---------- interface: utilidades ---------- */
const attr=o=>Object.entries(o).map(([k,v])=>v===false||v==null?'':` ${k}="${E(v)}"`).join('');
const inp=(n,v='',t='text',x={})=>`<input id="m-${n}" name="${n}" type="${t}" value="${E(v)}"${attr(x)}>`;
const money_in=(n,v)=>inp(n,cents2in(v),'text',{inputmode:'decimal',placeholder:'0,00'});
const area=(n,v='',x={})=>`<textarea id="m-${n}" name="${n}" rows="3"${attr(x)}>${E(v)}</textarea>`;
const sel=(n,o,cur,x={})=>`<select id="m-${n}" name="${n}"${attr(x)}>${o.map(a=>{const [v,l]=Array.isArray(a)?a:[a,a];return `<option value="${E(v)}"${String(v)===String(cur)?' selected':''}>${E(l)}</option>`;}).join('')}</select>`;
const fld=(l,c,h='')=>`<label class="fld"><span>${l}</span>${c}${h?`<small class="hint">${h}</small>`:''}</label>`;
const chip=(t,c='')=>`<span class="chip ${c}">${E(t)}</span>`;
const initials=n=>(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const avatar=(s,sz=38)=>s&&s.photo?`<img class="av" style="width:${sz}px;height:${sz}px" src="${E(s.photo)}" alt="">`:`<span class="av" style="width:${sz}px;height:${sz}px">${E(initials(s&&s.name))}</span>`;
const first=n=>(n||'').trim().split(/\s+/)[0];
const waLink=(ph,text)=>{let d=String(ph||'').replace(/\D/g,'');if(d&&d.length<=11&&!d.startsWith('55'))d='55'+d;return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;};
const fillTpl=(t,v)=>t.replace(/\[nome\]/g,v.nome||'').replace(/\[mês\]/g,v.mes||'').replace(/\[data\]/g,v.data||'').replace(/\[valor\]/g,v.valor||'').replace(/\[horário\]/g,v.hora||'').replace(/\[conteúdo\]/g,v.conteudo||'').replace(/\[tarefa\]/g,v.tarefa||'');
const errMsg=e=>e&&e.code==='quota_exceeded'?'Limite de armazenamento atingido. Remova registros antigos.':e&&e.code==='invalid_argument'?'Sem permissão para gravar neste app.':(e&&e.message)||'Algo deu errado. Tente novamente.';

let M=null,CF=null;
function toast(t,kind='',o={}){const r=$('#toast-root'),el=document.createElement('div');el.className='toast '+kind;el.innerHTML=`<span>${E(t)}</span>`;
 if(o.label){const b=document.createElement(o.href?'a':'button');b.textContent=o.label;if(o.href){b.href=o.href;b.target='_blank';b.rel='noopener';}b.addEventListener('click',()=>{if(o.fn)o.fn();el.remove();});el.appendChild(b);}
 r.appendChild(el);setTimeout(()=>el.remove(),o.label?9000:3800);}
let modalReturnFocus=null,modalHistory=false;
function closeModal(fromPop){const had=!!M;if(fromPop)modalHistory=false;$('#modal-root').innerHTML='';M=null;stopMetronome();
 if(had&&modalHistory&&!fromPop){modalHistory=false;try{history.back();}catch(e){}}
 if(had&&modalReturnFocus&&document.contains(modalReturnFocus))try{modalReturnFocus.focus({preventScroll:true});}catch(e){}modalReturnFocus=null;}
window.addEventListener('popstate',()=>{if(M){modalHistory=false;closeModal(true);}});
function modal({title,html,wide,onOpen,submit}){const swapping=!!M;if(M)closeModal(true);else modalReturnFocus=document.activeElement;
 if(!swapping||!modalHistory){try{history.pushState({mfModal:1},'');modalHistory=true;}catch(e){}}
 $('#modal-root').innerHTML=`<div class="ov" data-act="ovclick"><div class="md${wide?' wide':''}" role="dialog" aria-modal="true" aria-label="${E(title)}"><div class="mhd"><span class="grab" aria-hidden="true"></span><h2>${E(title)}</h2><button type="button" class="icon" data-act="close" aria-label="Fechar">${ICON('x')}</button></div><form id="mform" novalidate><div class="mb">${html}</div></form></div></div>`;
 M={submit,busy:false,force:false};const f=$('#mform');
 f.addEventListener('input',()=>{if(M)M.force=false;const w=$('#warn');if(w)w.hidden=true;});
 f.addEventListener('submit',async ev=>{ev.preventDefault();if(!M||M.busy||!M.submit)return;const cur=M;cur.busy=true;try{await cur.submit(f);}catch(err){toast(errMsg(err),'bad');}finally{cur.busy=false;}});
 const md=f.closest('.md'),hd=md&&md.querySelector('.mhd');
 if(hd&&window.PointerEvent){let y0=null,dy=0;hd.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;y0=e.clientY;dy=0;hd.setPointerCapture(e.pointerId);});
  hd.addEventListener('pointermove',e=>{if(y0===null)return;dy=Math.max(0,e.clientY-y0);md.style.transform=`translateY(${dy}px)`;});
  hd.addEventListener('pointerup',()=>{md.style.transform='';if(dy>90)closeModal();y0=null;dy=0;});}
 f.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const els=[...f.querySelectorAll('button,input,select,textarea,a[href]')].filter(x=>!x.disabled&&x.offsetParent!==null);if(!els.length)return;const first=els[0],last=els[els.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}});
 if(onOpen)onOpen(f);const fi=f.querySelector('input:not([type=hidden]),select,textarea');if(fi&&!wide)try{fi.focus({preventScroll:true});}catch(e){}return f;}
const foot=(l='Salvar',x='')=>`<div class="mf">${x}<button type="button" class="btn" data-act="close">Cancelar</button><button class="btn primary" id="subbtn" type="submit">${E(l)}</button></div>`;
function ask({title,msg,ok='Confirmar',danger=false}){return new Promise(res=>{CF=res;$('#confirm-root').innerHTML=`<div class="ov top"><div class="md" role="alertdialog" aria-modal="true"><div class="mhd"><span class="grab" aria-hidden="true"></span><h2>${E(title)}</h2></div><div class="mb"><p>${msg}</p><div class="mf"><button class="btn" data-act="cf-no">Cancelar</button><button class="btn ${danger?'danger':'primary'}" data-act="cf-yes">${E(ok)}</button></div></div></div></div>`;});}
function warnBox(html,btn){const w=$('#warn');if(w){w.innerHTML=html;w.hidden=false;}if(btn){const b=$('#subbtn');if(b)b.textContent=btn;}if(M)M.force=true;}

/* ---------- dados ---------- */
let DB=null;
const clean=o=>JSON.parse(JSON.stringify(o));
async function put(c,id,d){if(!DB)throw new Error('Banco de dados indisponível.');await DB.collection(c).doc(id).set(clean(d));}
async function upd(c,id,d){if(!DB)throw new Error('Banco de dados indisponível.');await DB.collection(c).doc(id).update(clean(d));}
async function del(c,id){if(!DB)throw new Error('Banco de dados indisponível.');await DB.collection(c).doc(id).delete();}
async function logA(action,detail,sid){try{await put('audit',uid(),{ts:Date.now(),date:S.today,action,detail,studentId:sid||null});}catch(e){}}
const COLS=['students','invoices','payments','lessons','progress','goals','practice','audit'];
function subscribe(){const got=new Set(),total=COLS.length+1;
 const tm=setTimeout(()=>{if(!S.ready){S.slow=true;render();}},10000);
 const done=k=>{got.add(k);if(got.size>=total&&!S.ready){S.ready=true;clearTimeout(tm);}if(S.ready){recompute();schedule();}};
 const fail=()=>{S.failed=true;render();};
 for(const c of COLS){const ref=c==='audit'?DB.collection(c).orderBy('ts','desc'):DB.collection(c);
  ref.onSnapshot(sn=>{S[c]=sn.docs.map(d=>({id:d.id,...d.data()}));done(c);},fail);}
 DB.doc('settings/main').onSnapshot(sn=>{S.settings=sn.exists?sn.data():{};done('settings');},fail);}
let rq=false;const raf=window.requestAnimationFrame?f=>window.requestAnimationFrame(f):f=>setTimeout(f,16);
function schedule(){if(rq)return;rq=true;raf(()=>{rq=false;render();});}
