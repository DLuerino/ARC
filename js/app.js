fetch('data/game.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(D=>{
'use strict';const mt=document.querySelector('#meta');if(mt&&D.meta)mt.textContent=' Datos del '+D.meta.fecha+' ('+D.meta.fuente+').';
const I=D.items,RAR={Common:'Común',Uncommon:'Poco común',Rare:'Raro',Epic:'Épico',Legendary:'Legendario'};
const nm=id=>I[id]?I[id][0]:id, $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let S={names:['Yo','Amigo'],p:[{done:{},act:{},have:{}},{done:{},act:{},have:{}}],view:0,map:'dam_battlegrounds',tab:'obj',sub:'h',slots:['','','','','',''],L:2000,P:50,flt:'all',q:'',vd:'',rk:'kg',nd:false,sq:'',sc:'mine',sort:'rec',ft:'',fr:'',fn:false};
try{const r=localStorage.getItem('arcduo');if(r)S=Object.assign(S,JSON.parse(r))}catch(e){}
const save=()=>{try{localStorage.setItem('arcduo',JSON.stringify(S))}catch(e){}};
const goals=[];
D.hideout.forEach(h=>h.levels.forEach(l=>{if(l.req.length)goals.push({k:'h:'+h.id+':'+l.l,g:'h',st:h.id,label:h.name+' · nivel '+l.l,sub:h.name,req:l.req})}));
D.quests.forEach(q=>{if(q.req.length)goals.push({k:'q:'+q.id,g:'q',label:q.name,sub:q.trader+(q.map?' · '+q.map:''),req:q.req})});
(D.projects||[]).forEach(p=>p.phases.forEach(f=>{if(f.req.length)goals.push({k:'p:'+p.id+':'+f.n,g:'p',label:p.name+' · fase '+f.n,sub:p.name,req:f.req})}));
const who=()=>S.view===2?[0,1]:[S.view];
function needs(){const m={};who().forEach(i=>{const P=S.p[i];goals.forEach(g=>{if(P.act[g.k]&&!P.done[g.k])g.req.forEach(([id,q])=>{const o=m[id]||(m[id]={id,need:0,have:0,for:[]});o.need+=q;if(!o.for.includes(g.label))o.for.push(g.label)})});(P.targets||[]).forEach(t=>Object.entries(I[t.id][6]||{}).forEach(([id,q])=>{const o=m[id]||(m[id]={id,need:0,have:0,for:[]});o.need+=q*t.q;const l='Craftear '+I[t.id][0];if(!o.for.includes(l))o.for.push(l)}));});
Object.values(m).forEach(o=>who().forEach(i=>o.have+=+S.p[i].have[o.id]||0));return Object.values(m).sort((a,b)=>nm(a.id).localeCompare(nm(b.id)))}
const tabs={obj:'Objetivos',plan:'Planificador',alijo:'Alijo',craft:'Crafteo',dec:'Guardar o vender',raid:'Qué levantar',eq:'Equipo'};
function head(){$('#names').innerHTML=S.names.map((n,i)=>`<input type="text" aria-label="Nombre ${i+1}" value="${esc(n)}" data-name="${i}">`).join('');
$('#nav').innerHTML=Object.entries(tabs).map(([k,v])=>`<button data-tab="${k}" class="${S.tab===k?'on':''}">${v}</button>`).join('')}
const viewSeg=()=>`<div class="seg" role="group" aria-label="Ver de quién">${[0,1,2].map(i=>`<button data-view="${i}" class="${S.view===i?'on':''}">${i<2?esc(S.names[i]):'Los dos'}</button>`).join('')}</div>`;
function obj(){const N=needs(),ed=S.view<2,P=S.p[S.view]||S.p[0];
let h=viewSeg()+'<h2>Lista de farmeo</h2>';
h+=N.length?N.map(o=>{const left=Math.max(0,o.need-o.have);return `<div class="row">${ic('i',o.id)}<div class="t"><b class="${left?'':'ok'}">${esc(nm(o.id))}</b><span class="chip">${RAR[I[o.id]?.[1]]||''}</span><br><small>Para: ${esc(o.for.slice(0,3).join(', '))}${o.for.length>3?' y '+(o.for.length-3)+' más':''}</small></div>
<span class="q ${left?'':'ok'}">${left?'faltan '+left:'listo'}</span>${ed?`<label class="chk">tengo <input type="number" min="0" value="${+P.have[o.id]||0}" data-have="${o.id}"></label>`:`<span class="mut">${o.have}/${o.need}</span>`}</div>`}).join(''):'<div class="empty">Todavía no hay metas. Marcá “Meta” en las mejoras del taller o misiones de abajo y acá aparece todo lo que hay que juntar.</div>';
h+='<h2>Elegir metas</h2><div class="seg"><button data-sub="h" class="'+(S.sub==='h'?'on':'')+'">Taller</button><button data-sub="q" class="'+(S.sub==='q'?'on':'')+'">Misiones con ítems</button><button data-sub="p" class="'+(S.sub==='p'?'on':'')+'">Proyectos</button></div>';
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
h+='<p class="sub">El alijo se carga en la pestaña Alijo.</p>'}
const now=cr.map(k=>[k,Math.min(...Object.entries(I[k][6]).map(([id,q])=>Math.floor(haveOf(id)/q)))]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,30);
h+='<h2>Con tu alijo ya podés craftear</h2>'+(now.length?'<p class="sub">Cuenta solo materiales: revisá si tenés el plano y el nivel del banco.</p>'+now.map(([k,c])=>`<div class="row">${ic('i',k)}<div class="t"><b>${esc(I[k][0])}</b><br><small>${esc(bench(I[k]))}</small></div><span class="q ok">×${c}</span></div>`).join(''):'<div class="empty">Cuando cargues materiales, acá aparece lo que ya alcanza para craftear.</div>');
return h}

const LBL={keep:'Guardar',recycle:'Reciclar',sell:'Vender'};
const TIERS={S:['Guardar ya','Lo piden tus metas activas o es de misión'],A:['Guardar','Se pide más adelante o sirve para craftear y mejorar'],B:['Reciclar','Rinde más que venderlo o te da lo que falta'],C:['Vender','Se paga mejor vendido o no sirve para tus metas']};
const craftUse={},upgUse={};
Object.keys(I).forEach(k=>{Object.keys(I[k][6]||{}).forEach(i=>(craftUse[i]=craftUse[i]||[]).push(k));Object.keys(I[k][12]||{}).forEach(i=>(upgUse[i]=upgUse[i]||[]).push(k))});
const valOf=o=>Object.entries(o||{}).reduce((a,[k,q])=>a+(I[k]?I[k][2]:0)*q,0);
const pendNeed=id=>who().reduce((a,i)=>a+goals.reduce((s,g)=>s+(S.p[i].done[g.k]?0:(g.req.find(r=>r[0]===id)||[0,0])[1]),0)+(S.p[i].targets||[]).reduce((s,t)=>s+((I[t.id][6]||{})[id]||0)*t.q,0),0);
function verdict(id,NM){const it=I[id],v=it[2],rc=it[5]||{},R=valOf(rc),w=[];
const act=goals.filter(g=>who().some(i=>S.p[i].act[g.k]&&!S.p[i].done[g.k])&&g.req.some(r=>r[0]===id)),
pen=goals.filter(g=>who().some(i=>!S.p[i].done[g.k])&&g.req.some(r=>r[0]===id)&&!act.includes(g)),
cu=(craftUse[id]||[]).length+(upgUse[id]||[]).length,n=NM[id],need=n&&n.need>n.have?n.need-n.have:0,
outN=Object.keys(rc).filter(o=>NM[o]&&NM[o].need>NM[o].have);
const L=a=>esc(a.slice(0,3).map(g=>g.label).join(', '))+(a.length>3?' y '+(a.length-3)+' más':'');
if(it[11]){w.push('Es un ítem de misión: no lo vendas ni lo recicles.');return{t:'keep',tier:'S',why:w}}
const K=pendNeed(id),hv=haveOf(id),buf=cu>=3?Math.ceil(K*.5):0;
if(K>0&&hv>K+buf){const ex=hv-K-buf,rec=R>0&&R>v*1.15;w.push('Tus metas pendientes piden '+K+(buf?' (más '+buf+' de colchón para crafteos)':'')+' y tenés '+hv+': te sobran '+ex+'.');w.push(rec?'Los '+ex+' de más conviene reciclarlos: cada uno rinde ~'+R+' en materiales contra '+v+' de venderlo.':(v>0?'Los '+ex+' de más conviene venderlos a '+v+' cada uno.':'Los de más no valen nada: ignoralos.'));return{t:rec?'recycle':'sell',tier:rec?'B':'C',why:w,split:'Guardá '+(K+buf)+' · '+(rec?'reciclá ':'vendé ')+ex}}
if(act.length){w.push('Lo piden tus metas activas: '+L(act)+'.');if(need)w.push('Todavía te faltan '+need+'.');return{t:'keep',tier:'S',why:w}}
if(it[3]==='Blueprint'){w.push('Es un plano: usalo para aprender la receta antes de pensar en venderlo.');return{t:'keep',tier:'A',why:w}}
if(pen.length){w.push('Lo piden más adelante: '+L(pen)+'. Si no tenés apuro, guardalo.');return{t:'keep',tier:'A',why:w}}
if(cu>=3){w.push('Es ingrediente de '+cu+' recetas o mejoras.');return{t:'keep',tier:'A',why:w}}
if(outN.length){w.push('Al reciclarlo obtenés '+esc(outN.map(nm).join(', '))+', que te falta para tus metas.');return{t:'recycle',tier:'B',why:w}}
const cu_=o=>(craftUse[o]||[]).length+(upgUse[o]||[]).length,sc=o=>haveOf(o)<pendNeed(o)*1.5+(cu_(o)>=3?50:0),
Re=Object.entries(rc).reduce((x,[o,q])=>x+(I[o]?I[o][2]:0)*q*(sc(o)?2:1),0),sm=Object.keys(rc).filter(sc).map(nm);
if(Re>0&&Re>v*1.15){w.push(sm.length?'Reciclarlo te da materiales que te faltan ('+esc(sm.slice(0,3).join(', '))+'). Contándolos al doble, rinde ~'+Re+' contra '+v+' de venderlo.':'Reciclarlo rinde ~'+R+' en materiales, más que los '+v+' de venderlo.');return{t:'recycle',tier:'B',why:w}}
w.push(v>0?'Vendido paga '+v+'.'+(R?' Reciclarlo rinde ~'+R+', no mejora.':''):'No tiene valor ni se recicla: vendelo o ignoralo.');
if(cu)w.push('Ojo: también sirve para '+cu+' receta(s) o mejora(s), por si te falta.');
return{t:'sell',tier:'C',why:w}}
function dec(){const NM=Object.fromEntries(needs().map(o=>[o.id,o])),K=Object.keys(I);let h=viewSeg();
h+='<h2>¿Qué hago con este ítem?</h2><p class="sub">Escribí un ítem y te digo si conviene guardarlo, reciclarlo o venderlo, con las cuentas a la vista. Es una guía automática según tus metas, no una verdad absoluta.</p>';
h+=`<input type="text" list="dv" placeholder="Buscá un ítem" data-vd style="width:100%"><datalist id="dv">${K.map(k=>`<option value="${esc(I[k][0])}">`).join('')}</datalist><div id="vd">`;
if(S.vd&&I[S.vd]){const id=S.vd,it=I[id],v=verdict(id,NM),rc=Object.entries(it[5]||{}),sv=Object.entries(it[10]||{}),us=(craftUse[id]||[]).map(k=>I[k][0]),ug=(upgUse[id]||[]).map(k=>I[k][0]);
const out=o=>o.map(([k,q])=>`<span class="chip tg" style="display:inline-flex">${ic('i',k)}${q}× ${esc(nm(k))}</span>`).join(' ');
h+=`<div class="card"><div class="tg">${ic('i',id,1)}<div style="flex:1"><b>${esc(it[0])}</b><span class="chip">${RAR[it[1]]||''}</span><span class="chip">${esc(it[3])}</span><br><small>Vale ${it[2]} · en el alijo: ${haveOf(id)}</small></div><div class="vd-big k-${v.t}${v.split?' sm':''}">${esc(v.split||LBL[v.t])}</div></div><ul>${v.why.map(x=>`<li>${x}</li>`).join('')}</ul>`+(rc.length?`<p><b>Reciclar da:</b> ${out(rc)}</p>`:'')+(sv.length?`<p><b>Desmontar en raid da (rinde menos):</b> ${out(sv)}</p>`:'')+(us.length?`<p><small>Se usa para craftear: ${esc(us.slice(0,8).join(', '))}${us.length>8?'…':''}</small></p>`:'')+(ug.length?`<p><small>Se usa para mejorar: ${esc(ug.slice(0,6).join(', '))}</small></p>`:'')+'</div>'}
h+='</div><h2>Tier list de decisión</h2><p class="sub">Todos los ítems según qué conviene hacer con ellos. Tocá uno para ver las cuentas. Se reordena con tus metas.</p>';
h+=`<div class="seg">${[['all','Todos'],['mine','Solo mi alijo']].map(([k,l])=>`<button data-flt="${k}" class="${S.flt===k?'on':''}">${l}</button>`).join('')}</div><input type="text" placeholder="Filtrar por nombre" value="${esc(S.q)}" data-q>`;
const q=S.q.trim().toLowerCase(),T={S:[],A:[],B:[],C:[]};
K.forEach(k=>{if(S.flt==='mine'&&!haveOf(k))return;if(q&&!I[k][0].toLowerCase().includes(q))return;T[verdict(k,NM).tier].push(k)});
return h+Object.keys(T).map(t=>`<div class="tier t-${t}"><div class="tl"><b>${t}</b><span>${TIERS[t][0]}</span></div><div><p class="mut">${TIERS[t][1]} · ${T[t].length}</p><div class="tiles">${T[t].sort((a,b)=>I[b][2]-I[a][2]).map(k=>`<button class="tile" data-pick="${k}" title="${esc(I[k][0])}">${ic('i',k)}${haveOf(k)?`<i>${haveOf(k)}</i>`:''}</button>`).join('')||'<span class="mut">Nada por acá.</span>'}</div></div></div>`).join('')}
const WT=new Set(['Assault Rifle','SMG','Pistol','Shotgun','Battle Rifle','Sniper Rifle','LMG','Hand Cannon','Blueprint','Key']);
function raid(){const NM=Object.fromEntries(needs().map(o=>[o.id,o])),fm=x=>Math.round(x).toLocaleString('es-AR'),
M={kg:['Valor por kg',it=>it[13]>0?it[2]/it[13]:0,x=>fm(x)+' /kg'],slot:['Valor por slot',it=>it[2]*(it[14]||1),x=>fm(x)+' /slot'],sell:['Precio de venta',it=>it[2],x=>fm(x)]},m=M[S.rk]||M.kg;
let h=viewSeg()+'<h2>Qué levantar en raid</h2><p class="sub">Qué ítems rinden más por el lugar y el peso que ocupan, para decidir qué llevarte cuando la mochila se llena. Usa el precio de venta, sin contar reciclaje, y deja afuera armas, planos y llaves.</p>';
h+=`<div class="seg">${Object.entries(M).map(([k,v])=>`<button data-rk="${k}" class="${S.rk===k?'on':''}">${v[0]}</button>`).join('')}</div><div class="seg"><button data-nd="${S.nd?0:1}" class="${S.nd?'on':''}">Solo lo que me falta</button></div>`;
const L=Object.keys(I).filter(k=>I[k][2]>0&&!WT.has(I[k][3])&&!(S.nd&&!(NM[k]&&NM[k].need>NM[k].have))).map(k=>[k,m[1](I[k])]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,60);
h+=L.length?L.map(([k,x],n)=>{const it=I[k],o=NM[k],f=o&&o.need>o.have;return `<div class="row"><span class="q mut">${n+1}</span>${ic('i',k)}<div class="t"><b>${esc(it[0])}</b>${f?`<span class="chip">te faltan ${o.need-o.have}</span>`:''}<br><small>Vale ${it[2]} · ${it[13]||'?'} kg · pila de ${it[14]||1}</small></div><span class="q">${m[2](x)}</span></div>`}).join(''):'<div class="empty">No hay ítems con este filtro. Marcá metas en Objetivos o apagá “Solo lo que me falta”.</div>';
return h+'<p class="sub">Peso y tamaño de pila vienen de los datos del juego. Los ítems sin peso no aparecen en “por kg”.</p>'}

const TYN={'Basic Material':'Material básico','Recyclable':'Reciclable','Topside Material':'Material de superficie','Refined Material':'Material refinado','Quick Use':'Uso rápido','Modification':'Modificación','Ammunition':'Munición','Augment':'Aumento','Shield':'Escudo','Key':'Llave','Blueprint':'Plano','Trinket':'Baratija','Nature':'Naturaleza','Misc':'Varios','Special':'Especial','Cosmetic':'Cosmético','Assault Rifle':'Fusil de asalto','SMG':'Subfusil','Pistol':'Pistola','Shotgun':'Escopeta','Battle Rifle':'Fusil de batalla','Sniper Rifle':'Fusil de francotirador','LMG':'Ametralladora ligera','Hand Cannon':'Cañón de mano'};
const TYP=t=>TYN[t]||t,ROR=['Common','Uncommon','Rare','Epic','Legendary'];
const SORTS={rec:'Recientes',az:'A–Z',qty:'Cantidad',val:'Valor total',rar:'Rareza',tipo:'Tipo'};
const fmt=x=>Math.round(x).toLocaleString('es-AR');
function stashSum(){const K=Object.keys(I).filter(k=>haveOf(k)>0);return `<b>${K.length}</b> ítems distintos · <b>${fmt(K.reduce((a,k)=>a+haveOf(k),0))}</b> unidades · valor <b>${fmt(K.reduce((a,k)=>a+haveOf(k)*I[k][2],0))}</b> · peso <b>${K.reduce((a,k)=>a+haveOf(k)*(I[k][13]||0),0).toFixed(1)}</b> kg`}
function stashList(ed){const q=S.sq.trim().toLowerCase(),all=S.sc==='all'||q,NMp=Object.fromEntries(needs().map(o=>[o.id,o])),tc=k=>Math.max(0,...who().map(i=>(S.p[i].touch||{})[k]||0)),az=(a,b)=>I[a][0].localeCompare(I[b][0]);
const SO={rec:(a,b)=>tc(b)-tc(a)||az(a,b),az,qty:(a,b)=>haveOf(b)-haveOf(a)||az(a,b),val:(a,b)=>haveOf(b)*I[b][2]-haveOf(a)*I[a][2]||az(a,b),rar:(a,b)=>ROR.indexOf(I[b][1])-ROR.indexOf(I[a][1])||az(a,b),tipo:(a,b)=>TYP(I[a][3]).localeCompare(TYP(I[b][3]))||az(a,b)};
let L=Object.keys(I).filter(k=>(all||haveOf(k)>0)&&(!q||I[k][0].toLowerCase().includes(q))&&(!S.ft||I[k][3]===S.ft)&&(!S.fr||I[k][1]===S.fr)&&(!S.fn||(NMp[k]&&NMp[k].need>NMp[k].have))).sort(SO[S.sort]||SO.rec);
const tot=L.length;if(all)L=L.slice(0,80);
const row=k=>{const it=I[k],h=haveOf(k),o=NMp[k],f=o&&o.need>o.have;return `<div class="row${h?'':' dim'}">${ic('i',k)}<div class="t"><b>${esc(it[0])}</b><span class="chip">${RAR[it[1]]||esc(it[1])}</span><span class="chip">${esc(TYP(it[3]))}</span>${f?`<span class="chip need">te faltan ${o.need-o.have}</span>`:''}<br><small>Vale ${it[2]} · ${it[13]||'?'} kg c/u</small></div>`+(ed?`<div class="step"><button data-st="${k}" data-d="-1" aria-label="Restar 1">−</button><input type="number" min="0" value="${h}" data-hv="${k}" aria-label="Cantidad de ${esc(it[0])}"><button data-st="${k}" data-d="1" aria-label="Sumar 1">+</button><button data-st="${k}" data-d="10" aria-label="Sumar 10">+10</button></div>`:`<span class="q">${h}</span>`)+'</div>'};
return (L.map(row).join('')||`<div class="empty">${all?'Ningún ítem coincide con la búsqueda y los filtros.':'Todavía no cargaste nada, o los filtros no dejan ver nada. Escribí un nombre arriba para buscar y sumar ítems.'}</div>`)+(tot>L.length?`<p class="sub">Mostrando ${L.length} de ${tot}. Afiná la búsqueda o usá los filtros.</p>`:'')}
function stashRefresh(){const l=document.querySelector('#stl');if(l)l.innerHTML=stashList(S.view<2)}
function setHave(id,n,el){const P=S.p[S.view<2?S.view:0];P.have[id]=n;(P.touch=P.touch||{})[id]=Date.now();save();const r=el&&el.closest?el.closest('.row'):null;if(r){const x=r.querySelector('input[type=number]');if(x)x.value=n;r.classList.toggle('dim',!n)}const s=document.querySelector('#sts');if(s)s.innerHTML=stashSum()}
function alijo(){const ed=S.view<2,types=[...new Set(Object.values(I).map(v=>v[3]))].sort((a,b)=>TYP(a).localeCompare(TYP(b))),rars=ROR.filter(r=>Object.values(I).some(v=>v[1]===r));
let h=viewSeg()+'<h2>Alijo</h2><p class="sub">Buscá un ítem por nombre y tocá + para sumarlo. Lo último que tocás queda arriba, así no tenés que andar buscándolo.</p>';
if(!ed)h+='<p class="sub">Estás viendo a los dos juntos. Elegí a una persona para editar.</p>';
h+=`<div id="sts" class="card">${stashSum()}</div><div class="sticky"><input type="text" id="stq" placeholder="Buscar para agregar o editar un ítem" value="${esc(S.sq)}" data-sq autocomplete="off"><div class="filters"><div class="seg">${[['mine','Mi alijo'],['all','Todos los ítems']].map(([k,l])=>`<button data-sc="${k}" class="${S.sc===k?'on':''}">${l}</button>`).join('')}</div><label>Orden <select data-sort>${Object.entries(SORTS).map(([k,l])=>`<option value="${k}" ${S.sort===k?'selected':''}>${l}</option>`).join('')}</select></label><label>Tipo <select data-ft><option value="">Todos</option>${types.map(t=>`<option value="${esc(t)}" ${S.ft===t?'selected':''}>${esc(TYP(t))}</option>`).join('')}</select></label><label>Rareza <select data-fr><option value="">Todas</option>${rars.map(r=>`<option value="${r}" ${S.fr===r?'selected':''}>${RAR[r]}</option>`).join('')}</select></label><label class="chk"><input type="checkbox" data-fn ${S.fn?'checked':''}>Solo lo que me falta</label></div></div><div id="stl">${stashList(ed)}</div>`;
return h+(ed?'<p><button data-clear>Vaciar mi alijo</button></p>':'')}
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.sq!==undefined){S.sq=t.value;save();stashRefresh()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-st]');if(!b)return;const id=b.dataset.st;setHave(id,Math.max(0,(+S.p[S.view<2?S.view:0].have[id]||0)+(+b.dataset.d)),b)});
function render(){head();$('#app').innerHTML=S.tab==='obj'?obj():S.tab==='plan'?plan():S.tab==='alijo'?alijo():S.tab==='craft'?craft():S.tab==='dec'?dec():S.tab==='raid'?raid():eq()}
document.addEventListener('click',e=>{const t=e.target.closest('[data-tab],[data-view],[data-sub],[data-rm],[data-flt],[data-pick],[data-rk],[data-nd],[data-sc],[data-clear]');if(!t)return;const d=t.dataset;if(d.rm!==undefined)((S.p[S.view]||S.p[0]).targets||[]).splice(+d.rm,1);if(d.flt!==undefined)S.flt=d.flt;if(d.rk)S.rk=d.rk;if(d.sc)S.sc=d.sc;if(d.clear!==undefined&&confirm('¿Vaciar todo el alijo de “'+S.names[S.view<2?S.view:0]+'”?')){const Q=S.p[S.view<2?S.view:0];Q.have={};Q.touch={}}if(d.nd!==undefined)S.nd=d.nd==='1';if(d.pick){S.vd=d.pick;setTimeout(()=>{const e=document.querySelector('#vd');if(e&&e.scrollIntoView)e.scrollIntoView({behavior:'smooth'})},0)}if(d.tab)S.tab=d.tab;if(d.view)S.view=+d.view;if(d.sub)S.sub=d.sub;save();render()});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset,P=S.p[S.view]||S.p[0];
if(d.hv!==undefined){setHave(d.hv,Math.max(0,+t.value||0),t);return}
if(d.sq!==undefined)return;
if(d.name!==undefined)S.names[+d.name]=t.value||('Jugador '+(+d.name+1));
else if(d.meta)P.act[d.meta]=t.checked;else if(d.dn){P.done[d.dn]=t.checked;if(t.checked)P.act[d.dn]=false}
else if(d.have!==undefined){P.have[d.have]=Math.max(0,+t.value||0);(P.touch=P.touch||{})[d.have]=Date.now()}
else if(d.tgt!==undefined){const id=byName(t.value,1);if(id)(P.targets=P.targets||[]).push({id,q:1})}
else if(d.tq!==undefined)P.targets[+d.tq].q=Math.max(1,+t.value||1);
else if(d.add!==undefined){const id=byName(t.value);if(id&&!P.have[id])P.have[id]=1}
else if(d.vd!==undefined){const id=byName(t.value);if(id)S.vd=id}
else if(d.q!==undefined)S.q=t.value;
else if(d.sort!==undefined)S.sort=t.value;else if(d.ft!==undefined)S.ft=t.value;else if(d.fr!==undefined)S.fr=t.value;else if(d.fn!==undefined)S.fn=t.checked;
else if(d.map!==undefined)S.map=t.value;else if(d.slot!==undefined)S.slots[+d.slot]=t.value;
else if(d.l!==undefined)S.L=t.value;else if(d.p!==undefined)S.P=Math.min(100,Math.max(0,+t.value||0));
save();render()});
const P0=()=>S.view<2?S.view:0;
$('#exp').onclick=async()=>{const i=P0(),c=btoa(unescape(encodeURIComponent(JSON.stringify({n:S.names[i],p:S.p[i]}))));try{await navigator.clipboard.writeText(c);alert('Copiado. Pasale el código a tu compañero.')}catch(e){prompt('Copiá este código y pasalo:',c)}};
$('#imp').onclick=()=>{const c=prompt('Pegá el código de tu compañero:');if(!c)return;try{const o=JSON.parse(decodeURIComponent(escape(atob(c.trim()))));if(!o.p||!o.n)throw 0;let i=S.names.indexOf(o.n);if(i<0)i=S.view===0?1:0;if(!confirm('¿Reemplazar los datos de “'+S.names[i]+'” por los de “'+o.n+'”?'))return;S.names[i]=o.n;S.p[i]=o.p;save();render()}catch(e){alert('Ese código no es válido.')}};
render();

}).catch(e=>{console.error(e);document.querySelector('#app').innerHTML='<div class="empty">No se pudieron cargar los datos del juego. Corré <code>python tools/build_data.py</code> y volvé a subir la carpeta <code>data</code>.</div>'});
