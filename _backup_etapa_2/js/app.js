fetch('data/game.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(D=>{
'use strict';
const I=D.items,RAR={Common:'Común',Uncommon:'Poco común',Rare:'Raro',Epic:'Épico',Legendary:'Legendario'};
const nm=id=>I[id]?I[id][0]:id, $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let S={names:['Yo','Amigo'],p:[{done:{},act:{},have:{}},{done:{},act:{},have:{}}],view:0,map:'dam_battlegrounds',tab:'obj',sub:'h',slots:['','','','','',''],L:2000,P:50};
try{const r=localStorage.getItem('arcduo');if(r)S=Object.assign(S,JSON.parse(r))}catch(e){}
const save=()=>{try{localStorage.setItem('arcduo',JSON.stringify(S))}catch(e){}};
const goals=[];
D.hideout.forEach(h=>h.levels.forEach(l=>{if(l.req.length)goals.push({k:'h:'+h.id+':'+l.l,g:'h',st:h.id,label:h.name+' · nivel '+l.l,sub:h.name,req:l.req})}));
D.quests.forEach(q=>{if(q.req.length)goals.push({k:'q:'+q.id,g:'q',label:q.name,sub:q.trader+(q.map?' · '+q.map:''),req:q.req})});
const who=()=>S.view===2?[0,1]:[S.view];
function needs(){const m={};who().forEach(i=>{const P=S.p[i];goals.forEach(g=>{if(P.act[g.k]&&!P.done[g.k])g.req.forEach(([id,q])=>{const o=m[id]||(m[id]={id,need:0,have:0,for:[]});o.need+=q;if(!o.for.includes(g.label))o.for.push(g.label)})});(P.targets||[]).forEach(t=>Object.entries(I[t.id][6]||{}).forEach(([id,q])=>{const o=m[id]||(m[id]={id,need:0,have:0,for:[]});o.need+=q*t.q;const l='Craftear '+I[t.id][0];if(!o.for.includes(l))o.for.push(l)}));});
Object.values(m).forEach(o=>who().forEach(i=>o.have+=+S.p[i].have[o.id]||0));return Object.values(m).sort((a,b)=>nm(a.id).localeCompare(nm(b.id)))}
const tabs={obj:'Objetivos',plan:'Planificador',craft:'Crafteo',eq:'Equipo'};
function head(){$('#names').innerHTML=S.names.map((n,i)=>`<input type="text" aria-label="Nombre ${i+1}" value="${esc(n)}" data-name="${i}">`).join('');
$('#nav').innerHTML=Object.entries(tabs).map(([k,v])=>`<button data-tab="${k}" class="${S.tab===k?'on':''}">${v}</button>`).join('')}
const viewSeg=()=>`<div class="seg" role="group" aria-label="Ver de quién">${[0,1,2].map(i=>`<button data-view="${i}" class="${S.view===i?'on':''}">${i<2?esc(S.names[i]):'Los dos'}</button>`).join('')}</div>`;
function obj(){const N=needs(),ed=S.view<2,P=S.p[S.view]||S.p[0];
let h=viewSeg()+'<h2>Lista de farmeo</h2>';
h+=N.length?N.map(o=>{const left=Math.max(0,o.need-o.have);return `<div class="row">${ic('i',o.id)}<div class="t"><b class="${left?'':'ok'}">${esc(nm(o.id))}</b><span class="chip">${RAR[I[o.id]?.[1]]||''}</span><br><small>Para: ${esc(o.for.slice(0,3).join(', '))}${o.for.length>3?' y '+(o.for.length-3)+' más':''}</small></div>
<span class="q ${left?'':'ok'}">${left?'faltan '+left:'listo'}</span>${ed?`<label class="chk">tengo <input type="number" min="0" value="${+P.have[o.id]||0}" data-have="${o.id}"></label>`:`<span class="mut">${o.have}/${o.need}</span>`}</div>`}).join(''):'<div class="empty">Todavía no hay metas. Marcá “Meta” en las mejoras del taller o misiones de abajo y acá aparece todo lo que hay que juntar.</div>';
h+='<h2>Elegir metas</h2><div class="seg"><button data-sub="h" class="'+(S.sub==='h'?'on':'')+'">Taller</button><button data-sub="q" class="'+(S.sub==='q'?'on':'')+'">Misiones con ítems</button></div>';
if(S.view===2)h+='<p class="sub">Estás viendo a los dos juntos. Para marcar metas elegí a una persona arriba.</p>';
else h+=goals.filter(g=>g.g===S.sub).map(g=>{const dn=P.done[g.k];return `<div class="row">${g.g==='h'?ic('s',g.st):ic('i',g.req[0][0])}<div class="t ${dn?'done':''}"><b>${esc(g.label)}</b><br><small>${g.req.map(([id,q])=>q+'× '+esc(nm(id))).join(', ')}</small></div><label class="chk"><input type="checkbox" data-meta="${g.k}" ${P.act[g.k]?'checked':''}>Meta</label><label class="chk"><input type="checkbox" data-dn="${g.k}" ${dn?'checked':''}>Hecho</label></div>`}).join('');
return h}
function plan(){const N=needs().filter(o=>o.need>o.have);let h=viewSeg();
h+=`<label>Mapa: <select data-map><option value="">Todos</option>${D.maps.map(m=>`<option value="${m.id}" ${S.map===m.id?'selected':''}>${esc(m.name)}</option>`).join('')}</select></label>`;
if(!N.length)return h+'<div class="empty" style="margin-top:12px">No falta nada por ahora. Elegí metas en Objetivos y el planificador te dice a qué ARC cazar y dónde buscar.</div>';
const miss=new Set(N.map(o=>o.id)),bots=D.bots.filter(b=>!S.map||b.maps.includes(S.map)).map(b=>({b,hit:b.drops.filter(d=>miss.has(d))})).filter(x=>x.hit.length).sort((a,b)=>b.hit.length-a.hit.length);
h+='<h2>ARCs para cazar'+(S.map?' en este mapa':'')+'</h2>';
h+=bots.length?bots.map(({b,hit})=>`<div class="card tg">${ic('b',b.id,1)}<div><b>${esc(b.name)}</b><span class="chip">${esc(b.type)}</span><span class="chip">amenaza: ${esc(b.threat)}</span><br>Suelta lo que falta: <b>${hit.map(d=>esc(nm(d))).join(', ')}</b><br><small>Punto débil (en inglés): ${esc(b.weak||'sin dato')}</small></div></div>`).join(''):'<div class="empty">Ningún ARC de este mapa suelta lo que falta. Mirá abajo cómo conseguir cada ítem, o probá con “Todos”.</div>';
h+='<h2>Cómo conseguir cada ítem</h2>';
h+=N.map(o=>`<div class="row">${ic('i',o.id)}<div class="t"><b>${esc(nm(o.id))}</b> <small>faltan ${o.need-o.have}</small><br><small>${where(o.id)}</small></div></div>`).join('');return h}
function eq(){const by={};Object.keys(I).forEach(k=>{if(I[k][2]>0)by[I[k][0]]=k});
const its=S.slots.map(s=>by[s]).filter(Boolean),C=its.reduce((a,k)=>a+I[k][2],0),L=+S.L||0,p=(+S.P||0)/100,ev=p*L-(1-p)*C,be=C+L>0?C/(C+L)*100:0;
let h='<h2>¿Vale la pena llevarlo?</h2><p class="sub">Escribí los ítems que pensás llevar (arma, escudo, curas). Se usa el precio de venta como costo, que es lo que perdés si morís.</p><div class="slots">'+S.slots.map((s,i)=>`<input type="text" list="dl" placeholder="Ítem ${i+1}" value="${esc(s)}" data-slot="${i}">`).join('')+'</div><datalist id="dl">'+Object.keys(by).sort().map(n=>`<option value="${esc(n)}">`).join('')+'</datalist>';
h+=`<div class="slots"><label>Loot que esperás sacar por raid<br><input type="number" min="0" step="100" value="${S.L}" data-L></label><label>Chances de extraer (%)<br><input type="number" min="0" max="100" value="${S.P}" data-P></label></div>`;
h+=`<div>${its.map(k=>`<span class="chip tg" style="display:inline-flex;margin:0 6px 6px 0">${ic('i',k)}${esc(I[k][0])} · ${I[k][2]}</span>`).join('')}</div>`;h+=`<div class="grid"><div class="card"><div class="mut">Costo si morís</div><div class="big">${C.toLocaleString('es-AR')}</div></div><div class="card"><div class="mut">Ganancia media por raid</div><div class="big ${ev>=0?'ok':'bad'}">${Math.round(ev).toLocaleString('es-AR')}</div></div><div class="card"><div class="mut">Extracción mínima para no perder</div><div class="big">${be.toFixed(0)}%</div></div></div>`;
h+=C?`<p>${p*100>=be?`Con ${S.P}% de extracción te conviene: el equipo se paga solo.`:`Con ${S.P}% de extracción perdés plata. Probá con equipo más barato hasta mejorar o subí las chances yendo en dúo.`}</p>`:'<div class="empty">Elegí al menos un ítem de la lista para calcular.</div>';
return h+'<p class="sub">Ganancia = chances × loot − (1 − chances) × costo. Es una estimación: el loot real cambia mucho de un raid a otro.</p>'}

const ic=(t,id,lg)=>`<span class="ic ${t==='i'&&I[id]?'r-'+I[id][1]:''}${lg?' lg':''}"><img src="img/${t}/${id}.webp" alt="" loading="lazy" onerror="this.remove()"></span>`;
const byName=(n,c)=>Object.keys(I).find(k=>I[k][0]===n&&(!c||I[k][6]));
const BN=Object.fromEntries(D.hideout.map(h=>[h.id,h.name]));
const bench=it=>{const b=[].concat(it[7]||[]).map(x=>x==='in_raid'?'en raid':BN[x]||x).join(' / ');return (b||'sin dato')+(it[8]?' · nivel '+it[8]:'')+(it[9]?' · requiere plano':'')};
const haveOf=id=>who().reduce((a,i)=>a+(+S.p[i].have[id]||0),0);
function where(id){const it=I[id],src=Object.keys(I).filter(k=>I[k][5]&&I[k][5][id]).sort((a,b)=>I[a][2]-I[b][2]).slice(0,3),tr=D.trades.filter(t=>t[0]===id),dr=D.bots.filter(b=>b.drops.includes(id)).map(b=>b.name),bits=[];
if(it&&it[4])bits.push('Se encuentra en zonas: '+esc(it[4]));if(dr.length)bits.push('Lo sueltan: '+esc(dr.join(', ')));if(src.length)bits.push('Sale de reciclar: '+src.map(s=>esc(nm(s))).join(', '));if(tr.length)bits.push('Comprable a '+esc(tr[0][1])+' por '+tr[0][3]+'× '+esc(nm(tr[0][2])));return bits.join(' · ')||'Sin datos de origen: probá reciclando o revisando cajas.'}
function craft(){const ed=S.view<2,P=S.p[S.view]||S.p[0],T=P.targets||[],K=Object.keys(I),cr=K.filter(k=>I[k][6]);let h=viewSeg();
if(!ed)h+='<p class="sub">Estás viendo a los dos juntos: se suman los alijos. Para editar elegí a una persona.</p>';
h+='<h2>Qué querés craftear</h2><p class="sub">Elegí un ítem con receta. Ves qué te falta y dónde conseguirlo, y lo que falte pasa a la lista de farmeo.</p>';
if(ed){h+=`<input type="text" list="dc" placeholder="Buscá un ítem con receta" data-tgt style="width:100%"><datalist id="dc">${cr.map(k=>`<option value="${esc(I[k][0])}">`).join('')}</datalist>`;
h+=T.map((t,n)=>{const it=I[t.id];return `<div class="card"><div class="tg">${ic('i',t.id,1)}<div style="flex:1"><b>${esc(it[0])}</b><br><small>${esc(bench(it))}</small></div><label class="chk">cantidad <input type="number" min="1" value="${t.q}" data-tq="${n}"></label><button data-rm="${n}">Quitar</button></div>`+Object.entries(it[6]).map(([id,q])=>{const need=q*t.q,hv=haveOf(id),left=Math.max(0,need-hv);return `<div class="row">${ic('i',id)}<div class="t"><b class="${left?'':'ok'}">${esc(nm(id))}</b> <small>necesitás ${need}</small>${left?`<br><small>${where(id)}</small>`:''}</div><span class="q ${left?'bad':'ok'}">${left?'faltan '+left:'listo'}</span><label class="chk">tengo <input type="number" min="0" value="${hv}" data-have="${id}"></label></div>`}).join('')+'</div>'}).join('');
h+='<h2>Mi alijo</h2><p class="sub">Cargá lo que tenés. Es el mismo conteo que el “tengo” de Objetivos.</p>'+`<input type="text" list="da" placeholder="Agregar un ítem al alijo" data-add style="width:100%"><datalist id="da">${K.map(k=>`<option value="${esc(I[k][0])}">`).join('')}</datalist>`;
const own=K.filter(k=>+P.have[k]>0).sort((a,b)=>I[a][0].localeCompare(I[b][0]));
h+=own.length?own.map(k=>`<div class="row">${ic('i',k)}<div class="t"><b>${esc(I[k][0])}</b></div><input type="number" min="0" value="${P.have[k]}" data-have="${k}" aria-label="Cantidad de ${esc(I[k][0])}"></div>`).join(''):'<div class="empty" style="margin-top:10px">Todavía no cargaste nada. Agregá ítems arriba y el resto se calcula solo.</div>'}
const now=cr.map(k=>[k,Math.min(...Object.entries(I[k][6]).map(([id,q])=>Math.floor(haveOf(id)/q)))]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,30);
h+='<h2>Con tu alijo ya podés craftear</h2>'+(now.length?'<p class="sub">Cuenta solo materiales: revisá si tenés el plano y el nivel del banco.</p>'+now.map(([k,c])=>`<div class="row">${ic('i',k)}<div class="t"><b>${esc(I[k][0])}</b><br><small>${esc(bench(I[k]))}</small></div><span class="q ok">×${c}</span></div>`).join(''):'<div class="empty">Cuando cargues materiales, acá aparece lo que ya alcanza para craftear.</div>');
return h}
function render(){head();$('#app').innerHTML=S.tab==='obj'?obj():S.tab==='plan'?plan():S.tab==='craft'?craft():eq()}
document.addEventListener('click',e=>{const t=e.target.closest('[data-tab],[data-view],[data-sub],[data-rm]');if(!t)return;const d=t.dataset;if(d.rm!==undefined)((S.p[S.view]||S.p[0]).targets||[]).splice(+d.rm,1);if(d.tab)S.tab=d.tab;if(d.view)S.view=+d.view;if(d.sub)S.sub=d.sub;save();render()});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset,P=S.p[S.view]||S.p[0];
if(d.name!==undefined)S.names[+d.name]=t.value||('Jugador '+(+d.name+1));
else if(d.meta)P.act[d.meta]=t.checked;else if(d.dn){P.done[d.dn]=t.checked;if(t.checked)P.act[d.dn]=false}
else if(d.have!==undefined)P.have[d.have]=Math.max(0,+t.value||0);
else if(d.tgt!==undefined){const id=byName(t.value,1);if(id)(P.targets=P.targets||[]).push({id,q:1})}
else if(d.tq!==undefined)P.targets[+d.tq].q=Math.max(1,+t.value||1);
else if(d.add!==undefined){const id=byName(t.value);if(id&&!P.have[id])P.have[id]=1}
else if(d.map!==undefined)S.map=t.value;else if(d.slot!==undefined)S.slots[+d.slot]=t.value;
else if(d.l!==undefined)S.L=t.value;else if(d.p!==undefined)S.P=Math.min(100,Math.max(0,+t.value||0));
save();render()});
const P0=()=>S.view<2?S.view:0;
$('#exp').onclick=async()=>{const i=P0(),c=btoa(unescape(encodeURIComponent(JSON.stringify({n:S.names[i],p:S.p[i]}))));try{await navigator.clipboard.writeText(c);alert('Copiado. Pasale el código a tu compañero.')}catch(e){prompt('Copiá este código y pasalo:',c)}};
$('#imp').onclick=()=>{const c=prompt('Pegá el código de tu compañero:');if(!c)return;try{const o=JSON.parse(decodeURIComponent(escape(atob(c.trim()))));if(!o.p||!o.n)throw 0;let i=S.names.indexOf(o.n);if(i<0)i=S.view===0?1:0;if(!confirm('¿Reemplazar los datos de “'+S.names[i]+'” por los de “'+o.n+'”?'))return;S.names[i]=o.n;S.p[i]=o.p;save();render()}catch(e){alert('Ese código no es válido.')}};
render();

}).catch(e=>{console.error(e);document.querySelector('#app').innerHTML='<div class="empty">No se pudieron cargar los datos del juego. Corré <code>python tools/build_data.py</code> y volvé a subir la carpeta <code>data</code>.</div>'});
