/* Modo independente (fora do Claude): login por e-mail e senha, banco Firestore, download/compartilhamento de arquivos e instalação como app. */
(function(){
'use strict';
var VER='10.14.1',BASE='https://www.gstatic.com/firebasejs/'+VER+'/',LS='mf_firebase_config';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var coarse=false;try{coarse=window.matchMedia('(pointer:coarse)').matches;}catch(e){}
var ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
var deferred=null,dbResolve,signOutFn=function(){location.reload();};
var dbPromise=new Promise(function(r){dbResolve=r;});

/* ---------- arquivos: compartilhar no celular, baixar no computador ---------- */
function mime(n){var e=(String(n).split('.').pop()||'').toLowerCase();return {pdf:'application/pdf',csv:'text/csv;charset=utf-8',json:'application/json',txt:'text/plain'}[e]||'application/octet-stream';}
var downloads={save:function(o){
 var blob=o.data instanceof Blob?o.data:new Blob([o.data],{type:mime(o.filename)}),file=null;
 try{file=new File([blob],o.filename,{type:mime(o.filename).split(';')[0]});}catch(e){}
 var viaShare=file&&coarse&&navigator.canShare&&navigator.canShare({files:[file]})?navigator.share({files:[file],title:o.filename}):null;
 if(viaShare)return viaShare.then(function(){return {status:'saved'};},function(e){if(e&&e.name==='AbortError')throw {code:'declined',message:'Cancelado.'};return plainDownload(blob,o.filename);});
 return Promise.resolve(plainDownload(blob,o.filename));}};
function plainDownload(blob,name){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},4000);return {status:'saved'};}

window.claude={use:function(n){return Promise.resolve(n==='db'?dbPromise:n==='downloads'?downloads:null);}};
window.__MF_STANDALONE=true;

/* ---------- instalação como app ---------- */
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferred=e;window.dispatchEvent(new Event('mfx-change'));});
window.addEventListener('appinstalled',function(){deferred=null;window.dispatchEvent(new Event('mfx-change'));});
window.MFX={standalone:true,email:'',touch:coarse,ios:ios,
 installed:function(){try{return window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;}catch(e){return false;}},
 canPrompt:function(){return !!deferred;},
 install:function(){if(!deferred)return Promise.resolve(false);deferred.prompt();return deferred.userChoice.then(function(r){deferred=null;return !!r&&r.outcome==='accepted';});},
 signOut:function(){return signOutFn();}};

/* ---------- telas de configuração e login ---------- */
var root=document.createElement('div');root.className='authwrap';root.id='auth-root';document.body.appendChild(root);
function screen(html){root.hidden=false;root.innerHTML='<div class="card authbox"><div class="authbrand"><i></i>MusicFlow</div>'+html+'</div>';}
function hide(){root.hidden=true;root.innerHTML='';}
function say(t,ok){var e=document.getElementById('auth-msg');if(e){e.textContent=t||'';e.className=ok?'hint':'err';}}
var ERR={'auth/invalid-credential':'E-mail ou senha incorretos.','auth/wrong-password':'E-mail ou senha incorretos.','auth/user-not-found':'E-mail ou senha incorretos.','auth/invalid-email':'Esse e-mail não parece válido.','auth/email-already-in-use':'Já existe uma conta com esse e-mail. Use Entrar.','auth/weak-password':'A senha precisa ter pelo menos 6 caracteres.','auth/too-many-requests':'Muitas tentativas. Aguarde um pouco e tente de novo.','auth/network-request-failed':'Sem conexão com a internet.','auth/operation-not-allowed':'O login por e-mail e senha não está ativado no Firebase. Veja o guia FIREBASE.md.','auth/missing-password':'Digite a senha.','auth/unauthorized-domain':'Este endereço não está autorizado no Firebase. Veja o guia FIREBASE.md.','auth/api-key-not-valid':'A chave da configuração do Firebase não é válida.'};
function errText(e){var c=e&&e.code;return ERR[c]||(c?'Não foi possível concluir ('+c+').':'Algo deu errado. Tente novamente.');}

function fromGlobal(){var c=window.MF_FIREBASE_CONFIG;return c&&c.apiKey&&c.projectId?c:null;}
function fromStore(){try{var j=JSON.parse(localStorage.getItem(LS)||'null');return j&&j.apiKey&&j.projectId?j:null;}catch(e){return null;}}
function parseConfig(t){var o={},re=/["']?([A-Za-z]+)["']?\s*:\s*["']([^"']*)["']/g,m;while((m=re.exec(t)))o[m[1]]=m[2];return o;}

function setupScreen(msg){
 screen('<h1>Conectar o banco de dados</h1><p class="hint">Cole abaixo a configuração do seu projeto Firebase (o trecho que começa com <b>const firebaseConfig</b>). O passo a passo está no guia FIREBASE.md.</p><textarea id="cfg-text" rows="8" placeholder="const firebaseConfig = {\n  apiKey: &quot;...&quot;,\n  projectId: &quot;...&quot;,\n  ...\n};"></textarea><div id="auth-msg" class="err">'+esc(msg||'')+'</div><button class="btn primary" id="cfg-save" type="button">Salvar e continuar</button>');
 document.getElementById('cfg-save').addEventListener('click',function(){
  var c=parseConfig(document.getElementById('cfg-text').value);
  if(!c.apiKey||!c.projectId||!c.appId){say('Não encontrei apiKey, projectId e appId no texto. Cole o bloco inteiro do Firebase.');return;}
  try{localStorage.setItem(LS,JSON.stringify(c));}catch(e){}
  start(c);});}
function loadingScreen(t){screen('<p>'+esc(t||'Carregando…')+'</p>');}

function loginScreen(Au,auth,mode){
 var isNew=mode==='new';
 screen('<h1>'+(isNew?'Criar conta':'Entrar')+'</h1><form id="auth-form" novalidate class="wrap" style="gap:14px"><label class="fld"><span>E-mail</span><input id="a-email" type="email" autocomplete="email" inputmode="email" autocapitalize="off"></label><label class="fld"><span>Senha</span><input id="a-pass" type="password" autocomplete="'+(isNew?'new-password':'current-password')+'"></label><div id="auth-msg" class="err"></div><button class="btn primary" type="submit" id="a-go">'+(isNew?'Criar conta':'Entrar')+'</button></form><div class="authlinks"><button type="button" id="a-toggle">'+(isNew?'Já tenho conta':'Criar uma conta')+'</button>'+(isNew?'':'<button type="button" id="a-reset">Esqueci a senha</button>')+'</div><div class="authlinks"><button type="button" id="a-cfg" class="hint">Trocar o banco de dados</button></div>');
 var f=document.getElementById('auth-form'),em=document.getElementById('a-email'),pw=document.getElementById('a-pass');
 f.addEventListener('submit',function(ev){ev.preventDefault();var e=em.value.trim(),p=pw.value;if(!e||!p){say('Informe o e-mail e a senha.');return;}
  var b=document.getElementById('a-go');b.disabled=true;say('');
  (isNew?Au.createUserWithEmailAndPassword(auth,e,p):Au.signInWithEmailAndPassword(auth,e,p)).catch(function(x){b.disabled=false;say(errText(x));});});
 document.getElementById('a-toggle').addEventListener('click',function(){loginScreen(Au,auth,isNew?'in':'new');});
 var rs=document.getElementById('a-reset');if(rs)rs.addEventListener('click',function(){var e=em.value.trim();if(!e){say('Digite seu e-mail acima e toque em Esqueci a senha.');return;}
  Au.sendPasswordResetEmail(auth,e).then(function(){say('Enviamos um e-mail para '+e+' com o link para criar uma nova senha. Confira também o spam.',true);},function(x){say(errText(x));});});
 document.getElementById('a-cfg').addEventListener('click',function(){try{localStorage.removeItem(LS);}catch(e){}setupScreen('');});}

var booted=false;
function start(cfg){
 loadingScreen('Conectando…');
 Promise.all([import(BASE+'firebase-app.js'),import(BASE+'firebase-auth.js'),import(BASE+'firebase-firestore.js')]).then(function(m){
  var A=m[0],Au=m[1],F=m[2],app=A.initializeApp(cfg),auth=Au.getAuth(app),db;
  try{auth.languageCode='pt-BR';}catch(e){}
  try{db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});}catch(e){db=F.getFirestore(app);}
  signOutFn=function(){return Au.signOut(auth).then(function(){location.reload();});};
  Au.onAuthStateChanged(auth,function(user){
   if(user){window.MFX.email=user.email||'';hide();if(!booted){booted=true;dbResolve(window.MF_makeAdapter(F,db,user.uid));}}
   else if(booted){location.reload();}
   else loginScreen(Au,auth,'in');});
 }).catch(function(e){
  screen('<h1>Sem conexão</h1><p class="hint">Não foi possível carregar o Firebase. Verifique a internet e tente de novo. Na primeira vez o aparelho precisa estar online.</p><button class="btn primary" id="a-retry" type="button">Tentar de novo</button><div class="authlinks"><button type="button" id="a-cfg">Trocar o banco de dados</button></div>');
  document.getElementById('a-retry').addEventListener('click',function(){start(cfg);});
  document.getElementById('a-cfg').addEventListener('click',function(){try{localStorage.removeItem(LS);}catch(x){}setupScreen('');});
 });}

var cfg=fromGlobal()||fromStore();
if(cfg)start(cfg);else setupScreen('');
})();
