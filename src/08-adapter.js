/* Banco de dados no próprio aparelho (IndexedDB), com a mesma interface que o app já usa (collection, doc, set, update, delete, get, onSnapshot, orderBy, limit).
   Tudo fica em memória para leitura rápida e é gravado no IndexedDB a cada alteração. */
window.MF_makeLocalDB=function(){
 var mem={},subs=[],idb=null,DBN='musicflow',ST='docs';
 function open(){return new Promise(function(res,rej){
  if(!window.indexedDB){rej(new Error('Este navegador não permite salvar dados no aparelho.'));return;}
  var r=indexedDB.open(DBN,1);
  r.onupgradeneeded=function(){r.result.createObjectStore(ST);};
  r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error||new Error('Falha ao abrir o armazenamento.'));};});}
 function loadAll(){return open().then(function(d){idb=d;return new Promise(function(res,rej){
  var tx=d.transaction(ST,'readonly'),st=tx.objectStore(ST),req=st.openCursor();
  req.onsuccess=function(){var c=req.result;if(c){mem[c.key]=c.value;c.continue();}else res();};req.onerror=function(){rej(req.error);};});});}
 function persist(op,key,val){return new Promise(function(res,rej){
  var tx=idb.transaction(ST,'readwrite'),st=tx.objectStore(ST);
  if(op==='del')st.delete(key);else st.put(val,key);
  tx.oncomplete=function(){res();};tx.onerror=tx.onabort=function(){rej(tx.error||new Error('Não foi possível salvar no aparelho. Verifique o espaço livre.'));};});}
 function copy(o){return JSON.parse(JSON.stringify(o));}
 function notify(){subs.slice().forEach(function(f){try{f();}catch(e){}});}
 function snapDoc(p){var v=mem[p];return {id:p.split('/').pop(),exists:v!==undefined,data:function(){return v===undefined?undefined:copy(v);}};}
 function snapCol(name,ord,lim){
  var pre=name+'/',rows=Object.keys(mem).filter(function(k){return k.indexOf(pre)===0&&k.indexOf('/',pre.length)<0;}).map(function(k){return {id:k.slice(pre.length),v:mem[k]};});
  ord.forEach(function(o){rows.sort(function(a,b){var x=a.v[o[0]],y=b.v[o[0]];return (x>y?1:x<y?-1:0)*(o[1]==='desc'?-1:1);});});
  if(lim!=null)rows=rows.slice(0,lim);
  var docs=rows.map(function(r){return {id:r.id,exists:true,data:function(){return copy(r.v);}};});
  return {docs:docs,size:docs.length,empty:!docs.length};}
 function dref(p){return {id:p.split('/').pop(),
  set:function(d){var v=copy(d);return persist('put',p,v).then(function(){mem[p]=v;notify();});},
  update:function(d){if(mem[p]===undefined)return Promise.reject(new Error('Registro não encontrado.'));var v=Object.assign({},mem[p],copy(d));return persist('put',p,v).then(function(){mem[p]=v;notify();});},
  delete:function(){return persist('del',p).then(function(){delete mem[p];notify();});},
  get:function(){return Promise.resolve(snapDoc(p));},
  onSnapshot:function(next){var f=function(){next(snapDoc(p));};subs.push(f);setTimeout(f,0);return function(){var i=subs.indexOf(f);if(i>=0)subs.splice(i,1);};}};}
 function qref(name,ord,lim){return {
  doc:function(id){return dref(name+'/'+id);},
  orderBy:function(f,d){return qref(name,ord.concat([[f,d||'asc']]),lim);},
  limit:function(n){return qref(name,ord,n);},
  get:function(){return Promise.resolve(snapCol(name,ord,lim));},
  onSnapshot:function(next){var f=function(){next(snapCol(name,ord,lim));};subs.push(f);setTimeout(f,0);return function(){var i=subs.indexOf(f);if(i>=0)subs.splice(i,1);};}};}
 return {ready:loadAll(),db:{doc:function(p){return dref(p);},collection:function(n){return qref(n,[],null);}}};
};
