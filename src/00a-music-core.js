/* Núcleo musical puro do MusicFlow: sem DOM, testável em Node e reutilizado no navegador. */
(function(root){
'use strict';
const NOTES=['Dó','Dó#','Ré','Ré#','Mi','Fá','Fá#','Sol','Sol#','Lá','Lá#','Si'];
const NOTE_EN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const SCALES={
 maior:{name:'Maior',steps:[0,2,4,5,7,9,11]},
 menorNatural:{name:'Menor natural',steps:[0,2,3,5,7,8,10]},
 menorHarmonica:{name:'Menor harmônica',steps:[0,2,3,5,7,8,11]},
 pentatonicaMaior:{name:'Pentatônica maior',steps:[0,2,4,7,9]},
 pentatonicaMenor:{name:'Pentatônica menor',steps:[0,3,5,7,10]},
 blues:{name:'Blues',steps:[0,3,5,6,7,10]}
};
const CHORDS={
 maior:{name:'Maior',steps:[0,4,7]},menor:{name:'Menor',steps:[0,3,7]},
 maior7:{name:'Maior com 7ª',steps:[0,4,7,11]},menor7:{name:'Menor com 7ª',steps:[0,3,7,10]},
 dominante7:{name:'Dominante 7',steps:[0,4,7,10]},diminuto:{name:'Diminuto',steps:[0,3,6]},
 aumentado:{name:'Aumentado',steps:[0,4,8]},sus4:{name:'Sus4',steps:[0,5,7]}
};
const SKILLS=['Postura e relaxamento','Ritmo e pulso','Leitura musical','Teoria aplicada','Técnica do instrumento','Repertório','Memorização','Expressão e musicalidade','Improvisação','Apresentação'];
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const midiFreq=m=>440*Math.pow(2,(m-69)/12);
const noteName=(m,lang)=>{const n=((Math.round(m)%12)+12)%12,o=Math.floor(Math.round(m)/12)-1;return (lang==='en'?NOTE_EN[n]:NOTES[n])+o;};
function notesFor(rootMidi,steps){return steps.map(s=>({midi:rootMidi+s,name:noteName(rootMidi+s),en:noteName(rootMidi+s,'en'),freq:midiFreq(rootMidi+s)}));}
function scaleNotes(rootMidi,type){const s=SCALES[type]||SCALES.maior;return notesFor(rootMidi,[...s.steps,12]);}
function chordNotes(rootMidi,type){const c=CHORDS[type]||CHORDS.maior;return notesFor(rootMidi,c.steps);}
function tempoName(bpm){bpm=+bpm||0;return bpm<45?'Grave':bpm<60?'Largo':bpm<76?'Adagio':bpm<108?'Andante':bpm<120?'Moderato':bpm<156?'Allegro':bpm<176?'Vivace':'Presto';}
function beatMs(bpm,subdivision){return 60000/clamp(+bpm||60,20,300)/clamp(Math.round(+subdivision||1),1,4);}
function tapTempo(taps){const t=(taps||[]).filter(Number.isFinite).slice(-6);if(t.length<2)return null;const gaps=[];for(let i=1;i<t.length;i++){const g=t[i]-t[i-1];if(g>=200&&g<=3000)gaps.push(g);}if(!gaps.length)return null;return Math.round(clamp(60000/(gaps.reduce((a,b)=>a+b,0)/gaps.length),20,300));}
const dayMs=864e5;
function dateUTC(s){const p=String(s||'').split('-').map(Number);return p.length===3?Date.UTC(p[0],p[1]-1,p[2]):NaN;}
function addDaysStr(s,n){const d=new Date(dateUTC(s)+n*dayMs);return Number.isNaN(d.getTime())?'':d.toISOString().slice(0,10);}
function practiceStats(rows,today,goalMinutes){
 const clean=(rows||[]).filter(r=>r&&r.date&&(+r.minutes>0));
 const byDay={};clean.forEach(r=>{byDay[r.date]=(byDay[r.date]||0)+(+r.minutes||0);});
 const weekStart=addDaysStr(today,-((new Date(dateUTC(today)).getUTCDay()+6)%7));
 const week=clean.filter(r=>r.date>=weekStart&&r.date<=today).reduce((a,r)=>a+(+r.minutes||0),0);
 const month=clean.filter(r=>(r.date||'').slice(0,7)===today.slice(0,7)).reduce((a,r)=>a+(+r.minutes||0),0);
 let streak=0,cursor=byDay[today]?today:addDaysStr(today,-1);
 while(byDay[cursor]){streak++;cursor=addDaysStr(cursor,-1);}
 const goal=Math.max(0,+goalMinutes||0);
 return {week,month,streak,sessions:clean.length,total:clean.reduce((a,r)=>a+(+r.minutes||0),0),goal,pct:goal?Math.min(100,Math.round(week/goal*100)):0,weekStart};
}
function skillsProgress(skills){const vals=SKILLS.map(k=>clamp(Math.round(+(skills&&skills[k])||0),0,3));const done=vals.filter(v=>v>=2).length;return {vals,done,total:SKILLS.length,pct:Math.round(vals.reduce((a,b)=>a+b,0)/(SKILLS.length*3)*100)};}
function lessonStage(lesson,today,now){if(!lesson)return 'none';if(lesson.status==='realizada')return 'done';if(lesson.status!=='agendada')return 'closed';if(lesson.date<today)return 'unrecorded';if(lesson.date>today)return 'upcoming';if(now<lesson.start)return 'today';if(now<=lesson.end)return 'now';return 'finish';}
function backupAge(last,today){if(!last)return null;const a=dateUTC(last),b=dateUTC(today);return Number.isNaN(a)||Number.isNaN(b)?null:Math.max(0,Math.round((b-a)/dayMs));}
function icsEscape(s){return String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');}
function icsDate(date,time){return String(date).replace(/-/g,'')+'T'+String(time||'00:00').replace(':','')+'00';}
function lessonsICS(lessons,nameOf,studio){
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MusicFlow//Aulas//PT-BR','CALSCALE:GREGORIAN'];
 (lessons||[]).filter(l=>l&&l.date&&l.start&&l.end&&l.status==='agendada').forEach(l=>{
  lines.push('BEGIN:VEVENT','UID:'+icsEscape(l.id||l.date+l.start)+'@musicflow','DTSTART:'+icsDate(l.date,l.start),'DTEND:'+icsDate(l.date,l.end),
   'SUMMARY:'+icsEscape('Aula de música — '+(nameOf?nameOf(l.studentId):'Aluno')),
   'LOCATION:'+icsEscape(l.modality==='online'?'Online':(l.place||studio||'')),
   'DESCRIPTION:'+icsEscape(l.content||'Aula de música'),'BEGIN:VALARM','TRIGGER:-PT60M','ACTION:DISPLAY','DESCRIPTION:Lembrete de aula','END:VALARM','END:VEVENT');});
 lines.push('END:VCALENDAR');return lines.join('\r\n')+'\r\n';
}
function lessonSummary(o){o=o||{};const lines=[`Olá, ${o.name||''}! Resumo da nossa aula${o.date?' de '+o.date:''}:`];
 if(o.content)lines.push('\nTrabalhamos: '+o.content);
 if(o.songs)lines.push('Músicas: '+o.songs);
 if(o.homework)lines.push('\nPara praticar em casa: '+o.homework);
 if(o.nextStep)lines.push('Próximo passo: '+o.nextStep);
 lines.push('\nQualquer dúvida, é só chamar. Bons estudos!');return lines.join('\n');}
const api={NOTES,NOTE_EN,SCALES,CHORDS,SKILLS,clamp,midiFreq,noteName,scaleNotes,chordNotes,tempoName,beatMs,tapTempo,practiceStats,skillsProgress,lessonStage,backupAge,lessonsICS,lessonSummary,addDaysStr};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.MusicCore=api;
})(typeof window!=='undefined'?window:globalThis);
