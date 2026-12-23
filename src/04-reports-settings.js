
/* ---------- relatórios ---------- */
function monthsRange(a,b){const o=[];let m=a;while(m<=b&&o.length<60){o.push(m);m=addMonths(m,1);}return o;}
function reportData(tab){const R=S.f.rel,ms=monthsRange(R.from,R.to),T=S.today,d0=R.from+'-01',d1=R.to+'-'+String(lastDay(R.to)).padStart(2,'0');
 if(tab==='fin'){const head=['Competência','Previsto','Recebido','Pendente','Vencido','% recebimento','Variação do recebido'];let prevRec=monthStats(addMonths(R.from,-1)).recebido;
  const rows=ms.map(m=>{const x=monthStats(m),v=prevRec?Math.round((x.recebido-prevRec)/prevRec*100)+'%':'—';prevRec=x.recebido;return {cells:[mlabel(m),money(x.prev),money(x.recebido),money(x.bal),money(x.venc),x.pct+'%',v],raw:[mlabel(m),num(x.prev),num(x.recebido),num(x.bal),num(x.venc),x.pct,v],m,x,go:`data-to="financeiro" data-fintab="mens" data-month="${m}" data-finmonth="cur" data-finstatus=""`};});
  return {head,rows,chart:rows.map(r=>({label:m3(r.m),a:r.x.prev,b:r.x.recebido}))};}
 if(tab==='alu'){const act=d=>S.students.filter(s=>(s.startDate||'0000-00-00')<=d&&(!s.endDate||s.endDate>d)&&s.status!=='experimental');
  const a0=act(d0),aEnd=act(d1),kept=a0.filter(s=>!s.endDate||s.endDate>d1),novos=S.students.filter(s=>s.startDate>=d0&&s.startDate<=d1),saiu=S.students.filter(s=>s.endDate&&s.endDate>=d0&&s.endDate<=d1),exp=S.students.filter(s=>s.status==='experimental'&&!s.archived);
  const long=S.students.filter(s=>s.startDate&&!s.archived&&s.status!=='inativo').sort((a,b)=>a.startDate.localeCompare(b.startDate)).slice(0,10);
  const head=['Indicador','Valor'],rows=[['Alunos ativos no fim do período',String(aEnd.length),'data-to="alunos" data-alustatus="__ativos"'],['Novos alunos no período',String(novos.length),'data-to="alunos" data-alustatus=""'],['Alunos que saíram',String(saiu.length),'data-to="alunos" data-alustatus="__ina" data-aluarch="1"'],['Alunos em período experimental',String(exp.length),'data-to="alunos" data-alustatus="experimental"'],['Taxa de retenção',a0.length?Math.round(kept.length/a0.length*100)+'%':'—','data-to="alunos" data-alustatus="__ativos"']].map(c=>({cells:[c[0],c[1]],raw:[c[0],c[1]],go:c[2]}));
  long.forEach(s=>{const mo=Math.max(0,Math.round(diffDays(T,s.startDate)/30.4));rows.push({cells:['Permanência: '+s.name,mo+' mês(es)'],raw:['Permanência: '+s.name,mo+' meses'],go:`data-to="aluno-${s.id}" data-stutab="visao"`});});
  return {head,rows};}
 if(tab==='aul'){const L=S.lessons.filter(l=>l.date>=d0&&l.date<=d1),c=st=>L.filter(l=>l.status===st).length,occ={};
  L.filter(ACTIVE_L).forEach(l=>{const k=DIA3[dow(l.date)]+' '+l.start.slice(0,2)+'h';occ[k]=(occ[k]||0)+1;});
  const head=['Indicador','Valor'],rows=[['Aulas agendadas (total no período)',L.length,'data-to="agenda" data-agmode="list"'],['Aulas realizadas',c('realizada'),'data-to="frequencia" data-freq="all"'],['Aulas canceladas',c('cancel_aluno')+c('cancel_prof'),'data-to="frequencia" data-freq="all"'],['Faltas',c('falta'),'data-to="frequencia" data-freq="all"'],['Reposições pendentes',L.filter(isPendMk).length,'data-to="frequencia"']].map(c=>({cells:[c[0],String(c[1])],raw:[c[0],String(c[1])],go:c[2]}));
  Object.entries(occ).sort((a,b)=>b[1]-a[1]).slice(0,8).forEach(([k,v])=>rows.push({cells:['Horário mais ocupado: '+k,v+' aula(s)'],raw:['Horário mais ocupado: '+k,v+' aulas'],go:'data-to="agenda" data-agmode="week"'}));
  return {head,rows};}
 const open=S.invoices.filter(i=>!i.cancelled&&S.info[i.id].overdue).sort((a,b)=>S.info[b.id].days-S.info[a.id].days);
 return {head:['Aluno','Competência','Valor pendente','Vencimento','Dias de atraso'],rows:open.map(i=>{const x=S.info[i.id];return {cells:[nameOf(i.studentId),m3(i.competence),money(x.bal),BR(i.due),String(x.days)],raw:[nameOf(i.studentId),m3(i.competence),num(x.bal),BR(i.due),x.days],go:`data-to="aluno-${i.studentId}" data-stutab="fin"`};})};}
function vRelatorios(){const t=S.ui.relTab,R=S.f.rel,D=reportData(t),tb=[['fin','Financeiro mensal'],['alu','Alunos'],['aul','Aulas'],['inad','Inadimplência']];
 const th=D.head.map((h,i)=>`<th${i&&t==='fin'?' class="num"':''}>${E(h)}</th>`).join('');
 const tr=D.rows.map(r=>`<tr>${r.cells.map((c,i)=>`<td${i&&t==='fin'?' class="num"':''}>${i===0&&r.go?`<button type="button" class="linklike" data-act="go" ${r.go}>${E(c)} ›</button>`:E(c)}</td>`).join('')}</tr>`).join('');
 const tot=t==='inad'?`<p class="sub">Total vencido: <b>${money(S.invoices.filter(i=>!i.cancelled&&S.info[i.id].overdue).reduce((a,i)=>a+S.info[i.id].bal,0))}</b> (situação de hoje, sem filtro de período)</p>`:'';
 return topbar('Relatórios','Indicadores por período',`<button class="btn" data-act="exp" data-k="csv">${ICON('download')}CSV</button><button class="btn" data-act="exp" data-k="pdf">${ICON('download')}PDF</button>`)+
 `<div class="tabs" role="tablist">${tb.map(x=>`<button role="tab" data-act="reltab" data-t="${x[0]}" aria-selected="${t===x[0]}">${x[1]}</button>`).join('')}</div>`+
 (t!=='inad'?`<div class="card"><div class="fbar">${fld('De',`<input id="f-rel-from" data-f="rel.from" type="month" value="${E(R.from)}">`)}${fld('Até',`<input id="f-rel-to" data-f="rel.to" type="month" value="${E(R.to)}">`)}</div></div>`:'')+
 (t==='fin'&&D.rows.length?`<div class="card"><h2>Previsto e recebido por mês</h2>${chartSVG(D.chart)}</div>`:'')+tot+
 (D.rows.length?`<div class="tw"><table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`:`<div class="card empty"><p>Nada para exibir neste relatório.</p></div>`);}
const csvOf=rows=>'﻿'+rows.map(r=>r.map(c=>'"'+String(c??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');
function makePDF(title,head,rows){const lat=s=>String(s??'').replace(/[–—]/g,'-').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^\x20-\xFF]/g,'?'),esc=s=>lat(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
 const PW=842,PH=595,mx=36,cw=(PW-2*mx)/head.length,mc=Math.max(6,Math.floor(cw/5.4)),pages=[];let cur='',y=PH-70;
 const start=()=>{cur=`BT /F2 15 Tf ${mx} ${PH-44} Td (${esc(title)}) Tj ET\n`;y=PH-70;};
 const line=(cells,f)=>{if(y<44){pages.push(cur);start();}cells.forEach((c,i)=>{cur+=`BT /${f} 9 Tf ${mx+i*cw} ${y} Td (${esc(String(c).slice(0,mc))}) Tj ET\n`;});y-=15;};
 start();line(head,'F2');rows.forEach(r=>line(r,'F1'));pages.push(cur);
 const objs=['<< /Type /Catalog /Pages 2 0 R >>',`<< /Type /Pages /Kids [${pages.map((_,k)=>`${6+2*k} 0 R`).join(' ')}] /Count ${pages.length} >>`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
 pages.forEach((st,k)=>{objs.push(`<< /Length ${st.length} >>\nstream\n${st}\nendstream`);objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${5+2*k} 0 R >>`);});
 let out='%PDF-1.4\n';const offs=[];objs.forEach((o,i)=>{offs.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`;});const xr=out.length;
 out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+offs.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
 return Uint8Array.from(out,c=>c.charCodeAt(0)&255);}
async function saveFile(filename,data){const c=window.claude;const d=c&&c.use?await c.use('downloads'):null;if(!d){toast('Exportação indisponível nesta visualização.','bad');return;}
 try{await d.save({filename,data});return true;}catch(e){if(e&&e.code==='declined')return false;toast(e&&e.code==='host_unavailable'?'Abra o app em um navegador ou computador para salvar arquivos.':'Não foi possível salvar o arquivo.','bad');return false;}}
async function exportReport(kind){const t=S.ui.relTab,D=reportData(t),nm={fin:'financeiro',alu:'alunos',aul:'aulas',inad:'inadimplencia'}[t],stamp=S.today;
 if(kind==='csv')await saveFile(`musicflow-${nm}-${stamp}.csv`,csvOf([D.head,...D.rows.map(r=>r.raw)]));
 else await saveFile(`musicflow-${nm}-${stamp}.pdf`,makePDF('MusicFlow - Relatório '+nm+' ('+BR(stamp)+')',D.head,D.rows.map(r=>r.cells)));}

/* ---------- recibo em PDF ---------- */
const U20=['zero','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'],DZ=['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'],CT=['','cento','duzentos','trezentos','quatrocentos','quinhentos','seiscentos','setecentos','oitocentos','novecentos'];
function ext999(n){if(n===100)return 'cem';const c=Math.floor(n/100),r=n%100,p=[];if(c)p.push(CT[c]);if(r){if(r<20)p.push(U20[r]);else{const d=Math.floor(r/10),u=r%10;p.push(DZ[d]+(u?' e '+U20[u]:''));}}return p.join(' e ');}
function extInt(n){if(n===0)return 'zero';const parts=[],mi=Math.floor(n/1e6),mil=Math.floor((n%1e6)/1000),r=n%1000;
 if(mi)parts.push({t:ext999(mi)+(mi===1?' milhão':' milhões'),v:mi*1e6});if(mil)parts.push({t:mil===1?'mil':ext999(mil)+' mil',v:mil*1000});if(r)parts.push({t:ext999(r),v:r});
 return parts.map((p,i)=>i===0?p.t:((i===parts.length-1&&(p.v<100||p.v%100===0))?' e ':' ')+p.t).join('');}
function extenso(cents){const reais=Math.floor(cents/100),cts=cents%100,a=reais?extInt(reais)+(reais>=1e6&&reais%1e6===0?' de':'')+(reais===1?' real':' reais'):'',b=cts?ext999(cts)+(cts===1?' centavo':' centavos'):'';return a&&b?a+' e '+b:(a||b||'zero real');}
function wrapTxt(t,max){const L=[];let c='';for(const x of String(t).split(/\s+/)){if(c&&(c+' '+x).length>max){L.push(c);c=x;}else c=c?c+' '+x:x;}if(c)L.push(c);return L;}
function makeReceiptPDF(o){const lat=s=>String(s??'').replace(/[–—]/g,'-').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^\x20-\xFF]/g,'?'),esc=s=>lat(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
 const W=595,H=420;let c='0.8 w\n30 30 535 360 re S\n50 330 m 545 330 l S\n330 96 m 545 96 l S\n50 276 150 40 re S\n';
 const t=(x,y,s,f,sz)=>{c+=`BT /${f} ${sz} Tf ${x} ${y} Td (${esc(s)}) Tj ET\n`;},wd=(s,f,sz)=>lat(s).length*sz*(f==='F2'?.56:.5),rt=(xr,y,s,f,sz)=>t(Math.round(xr-wd(s,f,sz)),y,s,f,sz),ct=(xc,y,s,f,sz)=>t(Math.round(xc-wd(s,f,sz)/2),y,s,f,sz);
 t(50,358,o.studio||'Recibo','F2',16);const sub=[o.teacher,o.phone,o.email].filter(Boolean).join('  |  ');if(sub)t(50,342,sub.slice(0,80),'F1',9);
 rt(545,356,'RECIBO','F2',20);rt(545,340,'Nº '+o.number,'F1',10);
 t(50,322,'VALOR','F1',8);ct(125,291,o.amountText,'F2',18);
 let y=252;const body=`Recebi de ${o.payer} a quantia de ${o.amountText} (${o.extenso}), referente a ${o.ref}.`;wrapTxt(body,86).forEach(l=>{t(50,y,l,'F1',11);y-=16;});
 y-=6;t(50,y,'Forma de pagamento: '+o.method,'F1',11);y-=16;t(50,y,'Data do recebimento: '+o.date,'F1',11);y-=16;wrapTxt(o.status,86).forEach(l=>{t(50,y,l,'F1',11);y-=16;});
 ct(437,82,o.teacher||o.studio||'','F1',9);if(o.address)t(50,44,o.address.slice(0,100),'F1',8);
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [6 0 R] /Count 1 >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',`<< /Length ${c.length} >>\nstream\n${c}\nendstream`,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents 5 0 R >>`];
 let out='%PDF-1.4\n';const offs=[];objs.forEach((ob,i)=>{offs.push(out.length);out+=`${i+1} 0 obj\n${ob}\nendobj\n`;});const xr=out.length;
 out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+offs.map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
 return Uint8Array.from(out,ch=>ch.charCodeAt(0)&255);}
const slug=s=>String(s||'aluno').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'aluno';
async function receipt(id){const p=S.payments.find(x=>x.id===id);if(!p||p.voided)return;const s=S.sById[p.studentId]||{name:'Aluno'},inv=S.invoices.find(i=>i.id===p.invoiceId),C=cfg(),
 nr=S.payments.slice().sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)||a.id.localeCompare(b.id)).findIndex(q=>q.id===id)+1,
 prior=S.payments.filter(q=>!q.voided&&q.invoiceId===p.invoiceId&&((q.createdAt||0)<(p.createdAt||0)||q.id===p.id)).reduce((a,q)=>a+q.amount,0),
 bal=inv?Math.max(0,invFinal(inv)-prior):0,minor=s.birth&&ageOf(s.birth,S.today)<18&&s.guardianName;
 const bytes=makeReceiptPDF({studio:C.studio,teacher:C.teacher,phone:C.phone,email:C.email,address:C.address,number:String(nr).padStart(4,'0'),amountText:money(p.amount),extenso:extenso(p.amount),
  payer:minor?`${s.guardianName} (responsável por ${s.name})`:s.name,ref:inv?(inv.label?inv.label+', ':'')+'mensalidade de '+mlabel(inv.competence).toLowerCase()+(s.instrument?' de '+s.instrument:''):'aulas de música',method:p.method,date:BR(p.date),
  status:inv&&bal>0?`Pagamento parcial. Saldo em aberto desta cobrança: ${money(bal)}.`:'Cobrança quitada com este pagamento.'});
 if(await saveFile(`recibo-${String(nr).padStart(4,'0')}-${slug(s.name)}.pdf`,bytes))toast('Recibo salvo. Envie o arquivo ao aluno pelo WhatsApp ou e-mail.');}
/* ---------- aniversariantes ---------- */
const isLeap=y=>y%4===0&&(y%100!==0||y%400===0);
function bdayNext(birth,T){const y=+T.slice(0,4),md=birth.slice(5);for(let k=0;k<2;k++){let ds=(y+k)+'-'+md;if(md==='02-29'&&!isLeap(y+k))ds=(y+k)+'-02-28';if(ds>=T)return {date:ds,age:y+k-(+birth.slice(0,4))};}return null;}
function bdays(T,days){return S.students.filter(s=>!s.archived&&s.status!=='inativo'&&/^\d{4}-\d{2}-\d{2}$/.test(s.birth||'')).map(s=>{const n=bdayNext(s.birth,T);return n?{s,date:n.date,age:n.age,diff:diffDays(n.date,T)}:null;}).filter(x=>x&&x.diff<=days).sort((a,b)=>a.diff-b.diff||a.s.name.localeCompare(b.s.name,'pt-BR'));}

/* ---------- configurações ---------- */
const TZS=['America/Sao_Paulo','America/Manaus','America/Fortaleza','America/Bahia','America/Cuiaba','America/Rio_Branco','America/Noronha'];
const planRow=p=>`<div class="frow prow" data-plan="${E(p.id)}">${fld('Nome do plano',`<input data-k="n" value="${E(p.name)}">`)}${fld('Tipo',`<select data-k="t">${[['mensal','Mensal'],['pacote','Pacote de aulas'],['avulsa','Aula avulsa']].map(o=>`<option value="${o[0]}"${o[0]===p.type?' selected':''}>${o[1]}</option>`).join('')}</select>`)}${fld('Valor (R$)',`<input data-k="v" inputmode="decimal" value="${E(cents2in(p.value))}" placeholder="0,00">`)}<button type="button" class="btn sm danger" data-act="plan-del" style="align-self:end">Remover</button></div>`;
function installHelp(){const X=window.MFX;if(!X)return '';if(X.installed())return `<p class="hint">O MusicFlow já está instalado neste aparelho.</p>`;
 if(!X.touch)return `<p class="hint">Para instalar, abra este endereço no navegador do celular ou do tablet.</p>`;
 if(X.canPrompt())return `<div class="mf" style="justify-content:flex-start"><button type="button" class="btn primary" data-act="pwa-install">Instalar no aparelho</button></div>`;
 if(X.ios)return `<p class="hint">No iPhone ou iPad, abra no Safari, toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.</p>`;
 return `<p class="hint">No Android, abra o menu do navegador (três pontinhos) e toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</p>`;}
function lastBackup(){try{return localStorage.getItem('mf_last_backup')||'';}catch(e){return '';}}
function accountCard(){const X=window.MFX;if(!X)return '';const lb=lastBackup();return `<div class="card"><h2>Aplicativo</h2><p class="hint">Seus dados ficam salvos neste aparelho. Exporte um backup de tempos em tempos e guarde no Google Drive ou no WhatsApp.</p><p class="hint">${lb?'Último backup: '+E(BR(lb)):'Você ainda não fez nenhum backup.'}</p>${installHelp()}</div>`;}
function vConfig(){const C=cfg(),f=(id,l,v,t='text',x='')=>fld(l,`<input id="c-${id}" type="${t}" value="${E(v)}"${x}>`);
 return topbar('Configurações','Preferências e regras do seu estúdio',`<button class="btn primary" data-act="cfg-save">Salvar configurações</button>`)+
 `<div id="cfgform" class="wrap">
 <details class="sec" open><summary>Perfil profissional</summary><div class="secb"><div class="frow">${f('teacher','Nome profissional',C.teacher)}${f('studio','Nome do estúdio ou escola',C.studio)}${f('phone','Telefone',C.phone)}${f('whatsapp','WhatsApp',C.whatsapp)}${f('email','E-mail',C.email,'email')}${f('address','Endereço',C.address)}</div>
 <div class="frow">${fld('Logotipo',`<input type="file" accept="image/*" data-img="logo"><input type="hidden" id="c-logo" value="${E(C.logo||'')}">`,C.logo?'Logotipo atual definido. Escolha outro arquivo para trocar.':'')}</div></div></details>
 <details class="sec"><summary>Regras e padrões</summary><div class="secb"><div class="frow">${fld('Fuso horário',`<select id="c-tz">${TZS.map(z=>`<option${z===C.tz?' selected':''}>${z}</option>`).join('')}</select>`)}${fld('Moeda',`<input value="Real brasileiro (R$)" disabled>`)}${f('duration','Duração padrão das aulas (min)',C.duration,'number',' min="15" step="5"')}${f('dueDay','Dia padrão de vencimento',C.dueDay,'number',' min="1" max="31"')}${f('hours','Horários de funcionamento',C.hours)}${fld('Tema',`<select id="c-theme">${[['auto','Automático'],['light','Claro'],['dark','Escuro']].map(o=>`<option value="${o[0]}"${o[0]===(C.theme||'auto')?' selected':''}>${o[1]}</option>`).join('')}</select>`)}${f('practiceGoal','Meta padrão de prática (min/semana)',C.practiceGoal??90,'number',' min="0" max="2000" step="10"')}</div>
 ${fld('Formas de pagamento aceitas',`<div class="chk" id="c-methods">${['Pix','Dinheiro','Transferência bancária','Cartão','Outros'].map(m=>`<label><input type="checkbox" value="${m}"${C.methods.includes(m)?' checked':''}>${m}</label>`).join('')}</div>`)}
 ${fld('Política de cancelamento e reposição',`<textarea id="c-policy" rows="3">${E(C.policy)}</textarea>`)}</div></details>
 <details class="sec"><summary>Planos e valores</summary><div class="secb"><div class="mf" style="justify-content:flex-start;margin-bottom:10px"><button type="button" class="btn sm" data-act="plan-add">${ICON('plus')}Plano</button></div><div id="plans" class="wrap" style="gap:10px">${C.plans.map(planRow).join('')}</div><p class="hint">Cada aluno pode ter valor, vencimento e frequência próprios no cadastro.</p></div></details>
 <details class="sec"><summary>Mensagens padrão</summary><div class="secb"><p class="hint">Use [nome], [mês], [data], [valor], [horário], [conteúdo] e [tarefa].</p>${[['pay','Lembrete de pagamento'],['paid','Confirmação de pagamento'],['lesson','Lembrete de aula'],['makeup','Aviso de reposição'],['bday','Parabéns de aniversário'],['summary','Resumo da aula']].map(([k,l])=>fld(l,`<textarea id="c-tpl-${k}" rows="3">${E(C.tpl[k])}</textarea>`)).join('')}</div></details>
 <details class="sec"><summary>Notificações</summary><div class="secb"><div class="chk" id="c-notif">${[['vencimentos','Vencimentos próximos'],['atrasos','Pagamentos atrasados'],['aulas','Aulas próximas'],['reposicoes','Reposições pendentes'],['compromissos','Compromissos importantes'],['aniversarios','Aniversariantes da semana']].map(([k,l])=>`<label><input type="checkbox" value="${k}"${C.notif[k]?' checked':''}>${l}</label>`).join('')}</div><div class="mf" style="justify-content:flex-start;margin-top:12px"><button type="button" class="btn" data-act="agenda-ics">${ICON('download')}Exportar agenda (.ics)</button><button type="button" class="btn" data-act="notif-enable">Ativar avisos neste aparelho</button></div><p class="hint">O arquivo .ics entra no calendário do celular com lembrete 1 hora antes. Os avisos locais aparecem ao abrir o app; sem servidor, o navegador não garante aviso com o app totalmente fechado.</p></div></details>
 ${accountCard()}<div class="card"><h2>Backup e dados</h2><p class="hint">${window.MFX?'Os dados ficam neste aparelho.':'Os dados ficam salvos na sua conta do Claude, protegidos pelo seu login.'} Baixe uma cópia sempre que quiser.</p><div class="mf" style="justify-content:flex-start"><button type="button" class="btn" data-act="backup">${ICON('download')}Exportar backup (JSON)</button><label class="btn">Restaurar backup<input type="file" accept="application/json,.json" data-import="1" hidden></label>${S.students.some(s=>s.demo)?`<button type="button" class="btn danger" data-act="demo-clear">Remover dados de exemplo</button>`:S.students.length?'':`<button type="button" class="btn" data-act="demo-load">Carregar dados de exemplo</button>`}</div></div>
 <div class="card danger-zone"><h2>Zona de perigo</h2><p class="hint">Apaga tudo deste aparelho. Exporte um backup antes.</p><div class="mf" style="justify-content:flex-start"><button type="button" class="btn danger" data-act="wipe-all">Apagar todos os dados</button></div></div>
 </div>`;}
