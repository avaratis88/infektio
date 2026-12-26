// Infektio: leeres Gerüst. Alle Inhalte kommen aus einer TXT-Datei und bleiben nur auf dem Gerät (IndexedDB).
(function(){
"use strict";
// Ergänzungen in den Wiki-Text einsetzen. Die gespeicherten Daten bleiben unverändert.
function ergaenzen(D,E){
  E.forEach(function(e){
    var c=D.ch.filter(function(x){return x.t===e.kapitel})[0];
    if(!c){console.warn('Ergänzung ohne Kapitel:',e.kapitel);return}
    var box=document.createElement('div');box.innerHTML=c.h;
    var vor=[].filter.call(box.querySelectorAll('h2,h3,h4'),function(h){return h.textContent.trim()===e.vorUeberschrift})[0]||box.firstChild;
    var tpl=document.createElement('template');tpl.innerHTML=e.html;
    vor.parentNode.insertBefore(tpl.content,vor);
    (e.einschuebe||[]).forEach(function(s){
      var p=[].filter.call(box.querySelectorAll('p'),function(x){return x.textContent.replace(/\s+/g,' ').trim().indexOf(s.absatz)===0})[0];
      if(!p){console.warn('Einschub ohne Absatz:',s.absatz);return}
      p.insertAdjacentHTML('afterend',s.html);
    });
    if(e.sprung)box.insertAdjacentHTML('afterbegin','<p><a class="chip go" href="#/c/'+c.i+'/'+e.sprung.ziel+'">'+e.sprung.text+'</a></p>');
    c.h=box.innerHTML;c.toc=e.toc.concat(c.toc);
  });
}
/* ---------- Speicher ---------- */
function db(modus,tu){return new Promise(function(ok,nein){
  var r=indexedDB.open('infektio',1);
  r.onupgradeneeded=function(){r.result.createObjectStore('kv')};
  r.onerror=function(){nein(r.error)};
  r.onsuccess=function(){var t=r.result.transaction('kv',modus),q=tu(t.objectStore('kv'));
    t.oncomplete=function(){r.result.close();ok(q.result)};t.onerror=t.onabort=function(){r.result.close();nein(t.error)}};
})}
function lesen(){return db('readonly',function(s){return s.get('daten')})}
function speichern(d){return db('readwrite',function(s){return s.put(d,'daten')})}
function loeschen(){return db('readwrite',function(s){return s.delete('daten')})}

/* ---------- TXT einspielen ---------- */
// typ "infektio-daten": kompletter Datensatz. typ "infektio-ergaenzung": nur Ergänzungen, wird dazugelegt.
function pruefen(text){
  var d;try{d=JSON.parse(text.replace(/^\uFEFF/,'').trim())}catch(e){throw new Error('Der Text ist unvollständig oder keine Infektio-Datei.')}
  var ergOk=d&&Array.isArray(d.ergaenzungen)&&d.ergaenzungen.every(function(e){return e&&e.kapitel&&typeof e.html==='string'&&Array.isArray(e.toc)});
  if(d&&d.typ==='infektio-daten'&&ergOk&&typeof d.built==='string'&&d.g&&typeof d.g==='object'&&Array.isArray(d.ch)&&d.ch.length&&d.ch.every(function(c){return c&&typeof c.t==='string'&&typeof c.h==='string'&&Array.isArray(c.toc)&&Array.isArray(c.cat)}))return d;
  if(d&&d.typ==='infektio-ergaenzung'&&ergOk&&d.ergaenzungen.length)return d;
  throw new Error('Das ist keine Infektio-Datei.');
}
// Je Kapitel und Quelle gilt die zuletzt geprüfte Ergänzung.
function mischen(alt,neu){
  var m={};alt.concat(neu).forEach(function(e){var k=e.kapitel+'|'+(e.id||'');if(!m[k]||(e.geprueft||'')>=(m[k].geprueft||''))m[k]=e});
  return Object.keys(m).map(function(k){return m[k]});
}
function einspielen(text){
  var neu=pruefen(text);
  return lesen().then(function(alt){
    if(neu.typ==='infektio-ergaenzung'){
      if(!alt)throw new Error('Bitte zuerst die komplette Daten-TXT laden.');
      var fehlt=neu.ergaenzungen.filter(function(e){return !alt.ch.some(function(c){return c.t===e.kapitel})})[0];
      if(fehlt)throw new Error('Kapitel nicht vorhanden: '+fehlt.kapitel);
      alt.ergaenzungen=mischen(alt.ergaenzungen,neu.ergaenzungen);return speichern(alt);
    }
    if(alt)neu.ergaenzungen=mischen(alt.ergaenzungen,neu.ergaenzungen);
    return speichern(neu);
  }).then(function(){
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});
    location.hash='#/';location.reload();
  });
}
function ladeFeld(){return '<label class="lade">TXT-Datei wählen<input type="file" id="datei" hidden></label><p class="oder">oder Text einfügen</p><textarea class="in" id="einf" rows="3" placeholder="Inhalt der TXT hier einfügen" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea><button class="lade zwei" id="einfb">Text übernehmen</button><p id="meld" role="status"></p>'}
function ladeBinden(){
  var m=document.getElementById('meld');
  function los(p){m.textContent='Wird eingespielt …';p.then(einspielen).catch(function(e){m.textContent=(e&&e.message)||'Speichern nicht möglich.'})}
  document.getElementById('datei').onchange=function(){var f=this.files[0];this.value='';if(f)los(f.text())};
  document.getElementById('einfb').onclick=function(){var t=document.getElementById('einf').value;if(t.trim())los(Promise.resolve(t));else m.textContent='Das Textfeld ist leer.'};
}
function leer(){
  document.getElementById('tabs').hidden=true;
  document.getElementById('app').innerHTML='<header class="top"><h1>Infektio</h1></header><main><h2>Inhalte laden</h2><p>Die App ist noch leer. Lade die Datei <b>Infektio-Daten.txt</b>. Sie bleibt nur auf diesem Gerät.</p>'+ladeFeld()+'<p class="note">Auf dem iPhone zuerst zum Home-Bildschirm hinzufügen und die Datei dann dort laden. Safari und die Homescreen-App speichern getrennt.</p></main>';
  ladeBinden();
}
lesen().then(function(d){if(!d)return leer();ergaenzen(d,d.ergaenzungen);start(d)})
  .catch(function(e){console.error(e);document.getElementById('app').innerHTML='<p class="empty">Der Gerätespeicher ist nicht lesbar. Bitte die App neu öffnen (nicht im privaten Modus).</p>'});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(function(){});

function start(D){
var CH=D.ch, G=D.g, byId={};
CH.forEach(function(c){byId[c.i]=c;c.top=c.t.split('/')[0];c.name=c.t.split('/').slice(-1)[0]});
var app=document.getElementById('app'), sheet=document.getElementById('sheet'), sbg=document.getElementById('sbg');
var LS={get:function(k,d){try{var v=localStorage.getItem('infektio-'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:function(k,v){try{localStorage.setItem('infektio-'+k,JSON.stringify(v))}catch(e){}}};
var fs=LS.get('fs',17), filt=LS.get('filt','Alle'), open=LS.get('open',{}), q='', hl=[], pos={}, curHash='', idx=null;
document.documentElement.style.setProperty('--fs',fs+'px');
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function rx(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
function closeSheet(){document.body.classList.remove('on-sheet');sheet.innerHTML=''}
function showSheet(html){sheet.innerHTML='<button class="ib x" aria-label="Schließen">✕</button>'+html;document.body.classList.add('on-sheet');sheet.scrollTop=0;sheet.querySelector('.x').onclick=closeSheet}
sbg.onclick=closeSheet;
function topbar(title,back,right){return '<header class="top">'+(back?'<button class="ib" data-a="back" aria-label="Zurück" style="font-size:30px;line-height:1;padding:2px 10px 6px">‹</button>':'')+'<h1>'+esc(title)+'</h1>'+(right||'')+'</header>'}
function setTab(t){[].forEach.call(document.querySelectorAll('#tabs a'),function(a){a.classList.toggle('on',a.dataset.t===t)})}
function goBack(){if(history.length>1)history.back();else location.hash='#/'}

/* ---------- Home ---------- */
var FILTERS=['Alle','Bakterien','Viren','Pilze','Parasiten'];
function home(){
  setTab('home');
  var groups={};CH.forEach(function(c){(groups[c.top]=groups[c.top]||[]).push(c)});
  var tops=Object.keys(groups).sort(function(a,b){return a.localeCompare(b,'de')});
  var rec=LS.get('rec',[]).filter(function(i){return byId[i]});
  var h=topbar('Infektio')+'<main>';
  if(rec.length&&filt==='Alle'){h+='<div class="sec" style="margin-top:4px">Zuletzt gelesen</div><div class="list">'+rec.slice(0,4).map(function(i){return '<div class="row"><a href="#/c/'+i+'">'+esc(byId[i].t.replace(/\//g,' › '))+'</a></div>'}).join('')+'</div>'}
  h+='<div class="sec">Kapitel</div><div class="chips">'+FILTERS.map(function(f){return '<button class="chip'+(f===filt?' on':'')+'" data-f="'+f+'">'+f+'</button>'}).join('')+'</div><div class="list">';
  var n=0;
  tops.forEach(function(t){
    var kids=groups[t].filter(function(c){return c.t!==t}), par=groups[t].filter(function(c){return c.t===t})[0];
    var ok=function(c){return filt==='Alle'||c.cat.indexOf(filt)>-1};
    var kk=kids.filter(ok), pOk=par&&ok(par);
    if(!pOk&&!kk.length)return;
    n++;
    var first=par||kids[0], isOpen=!!open[t];
    h+='<div class="row"><a href="#/c/'+first.i+'">'+esc(t)+'</a>'+(kk.length?'<button class="tg'+(isOpen?' open':'')+'" data-o="'+esc(t)+'" aria-label="Unterkapitel">'+kk.length+' <i>›</i></button>':'')+'</div>';
    if(isOpen)kk.forEach(function(c){h+='<div class="row sub"><a href="#/c/'+c.i+'">'+esc(c.name)+'</a></div>'});
  });
  if(!n)h+='<div class="empty">Keine Kapitel.</div>';
  h+='</div></main>';
  app.innerHTML=h;
}

/* ---------- Kapitel ---------- */
function chapter(id,hid){
  var c=byId[id];setTab('home');
  if(!c){app.innerHTML=topbar('Nicht gefunden',true)+'<main><div class="empty">Dieses Kapitel gibt es nicht.</div></main>';return}
  var rec=LS.get('rec',[]).filter(function(i){return i!==id});rec.unshift(id);LS.set('rec',rec.slice(0,8));
  var m=c.m||{}, meta=[];
  ['Stand','Kapitelleitung','Autor:innen','Reviewer:innen'].forEach(function(k){if(m[k])meta.push('<b>'+k+':</b> '+esc(m[k]))});
  var kids=CH.filter(function(x){return x.t.indexOf(c.t+'/')===0});
  var h=topbar(c.name,true,'<button class="ib" data-a="fs" aria-label="Schriftgröße">Aa</button><button class="ib" data-a="toc" aria-label="Inhalt">☰</button>')+'<main>';
  h+='<div class="meta">'+(c.t.indexOf('/')>-1?esc(c.t.split('/').slice(0,-1).join(' › '))+'<br>':'')+meta.join(' · ')+'</div>';
  if(kids.length)h+='<div class="unter">'+kids.map(function(k){return '<a href="#/c/'+k.i+'">'+esc(k.t.slice(c.t.length+1))+'</a>'}).join('')+'</div>';
  h+='<article id="art">'+c.h+'</article>';
  h+='<div class="foot">Quelle: Infektiopedia der Deutschen Gesellschaft für Infektiologie (DGI), infektiopedia.de, Stand der App-Daten '+esc(D.built.split('-').reverse().join('.'))+'. Inoffizielle Offline-Ansicht, keine Gewähr. Maßgeblich ist die Originalseite und das jeweilige Kapitel-Stand-Datum.</div></main>';
  app.innerHTML=h;
  if(hl.length)mark(document.getElementById('art'));
  var tgt=hid&&document.getElementById(hid);
  if(tgt){setTimeout(function(){tgt.scrollIntoView()},30)}
  else window.scrollTo(0,0);
}
function mark(root){
  var re=new RegExp('('+hl.map(rx).join('|')+')','gi'),w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[],n;
  while(n=w.nextNode())if(re.test(n.nodeValue)){nodes.push(n);re.lastIndex=0}
  var cnt=0;
  nodes.forEach(function(t){
    if(cnt>400)return;var span=document.createElement('span');
    span.innerHTML=esc(t.nodeValue).replace(new RegExp('('+hl.map(function(s){return rx(esc(s))}).join('|')+')','gi'),function(x){cnt++;return '<mark>'+x+'</mark>'});
    t.parentNode.replaceChild(span,t);
  });
}
function toc(id){
  var c=byId[id];
  showSheet('<h3>Inhalt</h3><div class="toc">'+c.toc.map(function(t){return '<a class="l'+t[0]+'" href="#/c/'+id+'/'+t[2]+'">'+esc(t[1])+'</a>'}).join('')+'</div>');
}
function fsSheet(){
  showSheet('<h3>Schriftgröße</h3><p><button class="chip" data-s="-1">A −</button> <button class="chip" data-s="1">A +</button> <span style="color:var(--mute)">aktuell '+fs+' px</span></p>');
}

/* ---------- Suche ---------- */
var THER=/therap|dosier|behandl/i;
function build(){
  if(idx)return idx;idx=[];
  CH.forEach(function(c){
    var box=document.createElement('div');box.innerHTML=c.h;
    var chT=/prophylaxe|pharmakolog/i.test(c.t), p2T=chT, cur=null;
    function start(head,hid,t){cur={c:c.i,head:head,hid:hid,ther:t||chT,txt:[],html:[]}}
    function flush(){if(!cur)return;var tx=cur.txt.join(' ').replace(/\s+/g,' ').trim();if(tx||cur.hid)idx.push({c:cur.c,hid:cur.hid,head:cur.head,ther:cur.ther,txt:tx,html:cur.html.join(''),l:(c.t+' '+cur.head+' '+tx).toLowerCase(),hl:cur.head.toLowerCase()});cur=null}
    start(c.name,'',false);
    function walk(el){
      [].forEach.call(el.children,function(n){
        var tg=n.tagName;
        if(tg==='H2'){flush();p2T=chT||THER.test(n.textContent);start(n.textContent,n.id,p2T);}
        else if(tg==='H3'){flush();start(n.textContent,n.id,p2T||THER.test(n.textContent));}
        else if(tg==='DIV'&&n.querySelector('h2,h3'))walk(n);
        else{cur.txt.push(n.textContent);cur.html.push(n.outerHTML)}
      });
    }
    walk(box);flush();
  });
  return idx;
}
var tf=LS.get('tf',true), HITS=[];
function search(){
  setTab('s');
  app.innerHTML=topbar('Suche')+'<main><input class="in" id="q" type="search" placeholder="Erreger oder Wirkstoff, z. B. Enterokokken" autocomplete="off" autocapitalize="off" spellcheck="false" value="'+esc(q)+'"><div class="chips" style="padding:10px 0 4px"><button class="chip'+(tf?' on':'')+'" data-tf="1">Therapie &amp; Dosierung</button><button class="chip'+(tf?'':' on')+'" data-tf="0">Alle Abschnitte</button></div><div id="res"></div></main>';
  var inp=document.getElementById('q');
  var t;inp.oninput=function(){q=inp.value;clearTimeout(t);t=setTimeout(run,160)};
  if(q)run();else document.getElementById('res').innerHTML='<div class="empty">Erreger oder Wirkstoff eingeben. Die Treffer zeigen die Therapie-Abschnitte mit Tabellen direkt zum Aufklappen. Volltext über '+CH.length+' Kapitel und das Glossar.</div>';
  if(!q)setTimeout(function(){inp.focus()},50);
}
function run(){
  var res=document.getElementById('res'),s=q.trim().toLowerCase();
  if(s.length<2){res.innerHTML='';return}
  var toks=s.split(/\s+/).filter(Boolean), out='';
  var gk=Object.keys(G).filter(function(k){var kl=k.toLowerCase();return kl===s||(s.length>=2&&kl.indexOf(s)===0&&s.indexOf(' ')<0)}).slice(0,3);
  gk.forEach(function(k){out+='<div class="gl"><b>'+esc(k)+'</b><div>'+G[k]+'</div></div>'});
  var I=build(),hits=[],other=0;
  for(var i=0;i<I.length;i++){
    var e=I[i],ok=true,sc=0;
    for(var j=0;j<toks.length;j++){var p=e.l.indexOf(toks[j]);if(p<0){ok=false;break}sc+=1;if(e.hl.indexOf(toks[j])>-1)sc+=4;var cn=0,pp=p;while(pp>-1&&cn<8){cn++;pp=e.l.indexOf(toks[j],pp+1)}sc+=cn*.35}
    if(!ok)continue;
    if(tf&&!e.ther){other++;continue}
    var ct=byId[e.c].t.toLowerCase();
    if(ct.indexOf(toks[0])>-1)sc+=(byId[e.c].name.toLowerCase().indexOf(toks[0])>-1?9:4);
    if(e.ther)sc+=2;
    if(/erregerspezifisch|kalkuliert|empirisch/i.test(e.head))sc+=3;if(/^Fließschema/.test(e.head)&&ct.indexOf(toks[0])>-1)sc+=8;
    if(/^(Quellen|Einzelnachweise|Weiterführende Literatur)/.test(e.head))sc-=6;
    hits.push([sc,e]);
  }
  hits.sort(function(a,b){return b[0]-a[0]});
  HITS=hits.slice(0,40).map(function(h){return h[1]});
  HITS.forEach(function(e,n){
    var c=byId[e.c],p=e.txt.toLowerCase().indexOf(toks[0]),sn=p<0?e.txt.slice(0,140):(p>60?'… ':'')+e.txt.slice(Math.max(0,p-60),p+110)+'…';
    var par=c.t.split('/');out+='<div class="hit" data-x="'+n+'"><b>'+esc(c.name)+' › '+esc(e.head)+(e.ther&&!/therap/i.test(e.head)?' <span class="tag">Therapie</span>':'')+'</b><small>'+(par.length>1?esc(par.slice(0,-1).join(' › ')):'Kapitel')+'</small><p>'+esc(sn).replace(new RegExp('('+toks.map(function(x){return rx(esc(x))}).join('|')+')','gi'),'<mark>$1</mark>')+'</p><div class="xb"></div></div>';
  });
  if(!hits.length){
    out+='<div class="empty">Keine '+(tf?'Therapie-':'')+'Treffer für „'+esc(q)+'“.'+(tf&&other?'<br><button class="chip" data-tf="0" style="margin-top:10px">In allen Abschnitten suchen ('+other+')</button>':'')+'</div>';
  }else{
    if(hits.length>40)out+='<div class="empty">'+hits.length+' Treffer, die besten 40 gezeigt. Suchbegriff eingrenzen.</div>';
    if(tf&&other)out+='<div class="empty"><button class="chip" data-tf="0">Weitere '+other+' Treffer in anderen Abschnitten</button></div>';
  }
  res.innerHTML=out;
}
function expand(card){
  var e=HITS[+card.dataset.x],xb=card.querySelector('.xb');
  if(xb.dataset.o){xb.innerHTML='';xb.dataset.o='';card.classList.remove('openx');return}
  xb.dataset.o='1';card.classList.add('openx');
  xb.innerHTML='<article>'+e.html+'</article><a class="chip go" data-q="1" href="#/c/'+e.c+(e.hid?'/'+e.hid:'')+'">Im Kapitel öffnen ›</a>';
  var toks=q.trim().split(/\s+/).filter(function(x){return x.length>1});
  if(toks.length){var keep=hl;hl=toks;mark(xb.firstChild);hl=keep}
  var m=xb.querySelector('mark');
  setTimeout(function(){card.scrollIntoView({block:'start'})},30);
}

/* ---------- Glossar ---------- */
function glossar(){
  setTab('g');
  var keys=Object.keys(G).sort(function(a,b){return a.localeCompare(b,'de',{sensitivity:'base'})});
  app.innerHTML=topbar('Glossar')+'<main><input class="in" id="gq" type="search" placeholder="Abkürzung filtern …" autocapitalize="off" autocomplete="off"><div id="gl"></div></main>';
  var box=document.getElementById('gl');
  function draw(f){f=f.toLowerCase();box.innerHTML=keys.filter(function(k){return !f||k.toLowerCase().indexOf(f)>-1||G[k].toLowerCase().indexOf(f)>-1}).map(function(k){return '<div class="gl"><b>'+esc(k)+'</b><div>'+G[k]+'</div></div>'}).join('')||'<div class="empty">Kein Eintrag.</div>'}
  draw('');document.getElementById('gq').oninput=function(e){draw(e.target.value)};
}

/* ---------- Info ---------- */
function info(){
  setTab('i');
  app.innerHTML=topbar('Info')+'<main><div class="gl"><b>Infektio</b><div>Offline-Ansicht der Infektiopedia, des Wikis der Deutschen Gesellschaft für Infektiologie (DGI). '+CH.length+' Kapitel und Unterkapitel, '+Object.keys(G).length+' Glossar-Einträge. Stand der Daten: '+esc(D.built.split('-').reverse().join('.'))+'.</div></div>'+
  '<div class="gl"><b>Quelle und Lizenz</b><div>Inhalte von <a href="https://infektiopedia.de" target="_blank" rel="noopener">infektiopedia.de</a>. Laut den dortigen Nutzungsbedingungen stehen alle Texte unter CC0 (Public Domain). Die App ist inoffiziell und stammt nicht von der DGI. Türkis markierte Abschnitte mit „Ergänzung“ sind nicht aus der Infektiopedia, sondern nach der jeweils genannten Leitlinie ergänzt.</div></div>'+
  '<div class="note"><b>Haftung.</b> Die Betreiberin der Infektiopedia übernimmt laut ihren Nutzungsbedingungen keine Gewähr für Richtigkeit, Vollständigkeit und Aktualität; die Nutzung erfolgt auf eigene Verantwortung. Diese Kopie kann hinter dem Original zurückliegen. Bei Dosierungen und Therapieentscheidungen das Stand-Datum des Kapitels und die Originalseite prüfen.</div>'+
  '<div class="gl"><b>Bedienung</b><div>Punktiert unterstrichene Abkürzungen antippen für die Erklärung aus dem Glossar. Hochgestellte [Zahlen] zeigen den Literaturnachweis. Breite Tabellen seitlich wischen. Bilder lädt die App online nach, offline fehlen sie.</div></div><div class="sec">Daten</div><div class="gl"><b>Neue TXT einspielen</b><div>Ergänzt oder ersetzt die Inhalte auf diesem Gerät. Ergänzungen vorhanden: '+(D.ergaenzungen.map(function(e){return esc(e.kapitel)+' ('+esc(e.quelle||'')+')'}).join(', ')||'keine')+'.</div>'+ladeFeld()+'</div><button class="lade zwei" id="weg">Inhalte vom Gerät löschen</button></main>';
  ladeBinden();
  var weg=document.getElementById('weg');weg.onclick=function(){if(!weg.dataset.ok){weg.dataset.ok=1;weg.textContent='Wirklich löschen? Nochmal tippen';return}loeschen().then(function(){location.hash='#/';location.reload()})};
}

/* ---------- Router ---------- */
function route(){
  closeSheet();
  pos[curHash]=window.scrollY;
  var h=location.hash||'#/';curHash=h;
  var p=h.slice(2).split('/');
  if(p[0]==='c'){var id=+p[1];if(h.indexOf('?')>-1){}chapter(id,p[2]);if(!p[2]&&pos[h]!=null&&window._back)window.scrollTo(0,pos[h])}
  else{hlReset();if(p[0]==='s')search();else if(p[0]==='g')glossar();else if(p[0]==='i')info();else{home();if(pos[h]!=null)window.scrollTo(0,pos[h])}}
}
function hlReset(){hl=[]}
window.addEventListener('hashchange',route);
window.addEventListener('popstate',function(){window._back=true;setTimeout(function(){window._back=false},300)});

/* ---------- Events ---------- */
document.addEventListener('click',function(e){
  var t=e.target;
  var b=t.closest&&t.closest('[data-a]');
  if(b){var a=b.dataset.a;if(a==='back')goBack();else if(a==='toc')toc(+curHash.split('/')[2]);else if(a==='fs')fsSheet();return}
  var tc=t.closest&&t.closest('[data-tf]');
  if(tc){tf=tc.dataset.tf==='1';LS.set('tf',tf);search();return}
  var xc=t.closest&&t.closest('.hit[data-x]');
  if(xc&&!t.closest('.xb')){expand(xc);return}
  var f=t.closest&&t.closest('[data-f]');
  if(f){filt=f.dataset.f;LS.set('filt',filt);home();return}
  var o=t.closest&&t.closest('[data-o]');
  if(o){open[o.dataset.o]=!open[o.dataset.o];LS.set('open',open);var y=window.scrollY;home();window.scrollTo(0,y);return}
  var s=t.closest&&t.closest('[data-s]');
  if(s){fs=Math.max(13,Math.min(26,fs+(+s.dataset.s)));LS.set('fs',fs);document.documentElement.style.setProperty('--fs',fs+'px');fsSheet();return}
  var qh=t.closest&&t.closest('a[data-q]');
  if(qh){hl=q.trim().split(/\s+/).filter(function(x){return x.length>1});return}
  var il=t.closest&&t.closest('a[href^="#/c/"]');
  if(il){hl=[]}
  var ab=t.closest&&t.closest('abbr.g');
  if(ab){var k=ab.dataset.t,v=G[k]||G[k.toUpperCase()];if(!v){var kk=Object.keys(G).filter(function(x){return x.toLowerCase()===k.toLowerCase()})[0];v=kk&&G[kk]}
    if(v)showSheet('<h3>'+esc(k)+'</h3><p>'+v+'</p>');return}
  var sp=t.closest&&t.closest('sup.r');
  if(sp){var ol=document.querySelector('#art ol.refs');if(ol){var li=ol.children[+sp.dataset.r-1];if(li)showSheet('<h3>Quelle ['+sp.dataset.r+']</h3><p>'+li.innerHTML.replace(/\s+/g,' ')+'</p><p><button class="chip" id="gor">Zur Literaturliste</button></p>');var g=document.getElementById('gor');if(g)g.onclick=function(){closeSheet();[].forEach.call(ol.children,function(x){x.classList.remove('fl')});li.classList.add('fl');li.scrollIntoView({block:'center'})}}return}
});
route();
}
})();
