/* Adaptador de banco: traduz a interface usada pelo app (collection, doc, set, update, delete, get, onSnapshot, orderBy, limit)
   para o Firestore. Cada conta grava só em users/<uid>/..., e as regras do Firestore impedem o acesso aos dados de outras contas. */
window.MF_makeAdapter=function(fs,db,uid){
 var root=['users',uid];
 var wrapDoc=function(s){return {id:s.id,exists:s.exists(),data:function(){return s.data();}};};
 var wrapQ=function(s){return {docs:s.docs.map(function(d){return {id:d.id,exists:true,data:function(){return d.data();}};}),size:s.size,empty:s.empty};};
 function dref(segs){
  var r=fs.doc.apply(null,[db].concat(root,segs));
  return {id:segs[segs.length-1],
   set:function(d){return fs.setDoc(r,d);},
   update:function(d){return fs.updateDoc(r,d);},
   delete:function(){return fs.deleteDoc(r);},
   get:function(){return fs.getDoc(r).then(wrapDoc);},
   onSnapshot:function(next,err){return fs.onSnapshot(r,function(s){next(wrapDoc(s));},err);}};}
 function qref(name,cons){
  cons=cons||[];
  var col=fs.collection.apply(null,[db].concat(root,[name]));
  var q=function(){return cons.length?fs.query.apply(null,[col].concat(cons)):col;};
  return {
   doc:function(id){return dref([name,id]);},
   orderBy:function(f,d){return qref(name,cons.concat([fs.orderBy(f,d||'asc')]));},
   limit:function(n){return qref(name,cons.concat([fs.limit(n)]));},
   get:function(){return fs.getDocs(q()).then(wrapQ);},
   onSnapshot:function(next,err){return fs.onSnapshot(q(),function(s){next(wrapQ(s));},err);}};}
 return {doc:function(p){return dref(p.split('/'));},collection:function(n){return qref(n);}};
};
