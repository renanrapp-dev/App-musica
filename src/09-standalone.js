/* Modo independente (fora do Claude): banco no próprio aparelho, download/compartilhamento de arquivos e instalação como app. */
(function(){
'use strict';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var coarse=false;try{coarse=window.matchMedia('(pointer:coarse)').matches;}catch(e){}
var ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
var deferred=null,dbResolve;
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
window.MFX={standalone:true,touch:coarse,ios:ios,
 installed:function(){try{return window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;}catch(e){return false;}},
 canPrompt:function(){return !!deferred;},
 install:function(){if(!deferred)return Promise.resolve(false);deferred.prompt();return deferred.userChoice.then(function(r){deferred=null;return !!r&&r.outcome==='accepted';});},
 };


/* ---------- banco local ---------- */
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();}catch(e){}
var L=window.MF_makeLocalDB();
L.ready.then(function(){dbResolve(L.db);}).catch(function(e){
 var d=document.createElement('div');d.className='authwrap';
 d.innerHTML='<div class="card authbox"><div class="authbrand"><i></i>MusicFlow</div><h1>Não foi possível abrir os dados</h1><p class="hint">'+esc(e&&e.message||'Falha ao acessar o armazenamento do aparelho.')+' Se estiver em uma aba anônima, abra em uma aba normal.</p><button class="btn primary" type="button" onclick="location.reload()">Tentar de novo</button></div>';
 document.body.appendChild(d);});
})();
