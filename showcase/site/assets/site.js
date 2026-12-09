'use strict';
const data=window.GEOMINE_DATA;
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const navToggle=$('#nav-toggle'),nav=$('#site-nav');
function closeNav(){nav.classList.remove('open');navToggle.setAttribute('aria-expanded','false');}
navToggle.addEventListener('click',()=>{const isOpen=nav.classList.toggle('open');navToggle.setAttribute('aria-expanded',String(isOpen));});
nav.addEventListener('click',e=>{if(e.target.closest('a'))closeNav();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){closeNav();navToggle.focus();}});
const layerInfo={score:['COMBINED RESPONSE','Relative prospectivity','Four component maxima are combined with a geometric mean. A genuine zero in any component makes the score zero.'],source:['MINERAL-SYSTEM COMPONENT 01','Source','Maximum normalized response from AusLAMP mantle conductivity (S6) and Solid Geology source proxy (S2).'],energy:['MINERAL-SYSTEM COMPONENT 02','Energy','Maximum normalized response from AusREM crustal tomography (D3) and Solid Geology (D1a).'],pathway:['MINERAL-SYSTEM COMPONENT 03','Pathway','Maximum normalized response from AusREM mantle Vsv gradient (P3) and AusLAMP crustal conductivity (P4).'],deposition:['MINERAL-SYSTEM COMPONENT 04','Deposition','Maximum normalized response from magnetite/hematite inversion criteria T1b1 and T1c4. A zero deposition response makes the E2 score zero.']};
function setPressed(nodes,attr,value){nodes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[attr]===String(value))));}
function setMap(img,k){img.src=`assets/layer-${k}.png`;img.alt=`Recorded ${k==='score'?'E2 prospectivity':k+' component'} grid, EPSG:3577`;img.classList.remove('map-in');void img.offsetWidth;img.classList.add('map-in');}
$$('[data-story]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.story,d=layerInfo[k];setPressed($$('[data-story]'),'story',k);setMap($('#story-map'),k);$('#story-map-label').textContent=k==='score'?'Prospectivity · E2':cap(k)+' component';$('#story-scale').textContent=k==='score'?'0–100':'0–1';$('#story-description').innerHTML=`<p class="eyebrow">${d[0]}</p><h3>${d[1]}</h3><p>${d[2]}</p>`;}));
const galleryInfo={map:['Regional map','Actual GeoMine regional map'],'target-selected':['Candidate list','Actual GeoMine candidate list and selected target'],'cell-evidence':['Inspect panel','Actual GeoMine cell inspection and component evidence'],analyst:['Analyst panel','Actual GeoMine Analyst and deterministic evidence response']};
$$('[data-gallery]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.gallery,d=galleryInfo[k];setPressed($$('[data-gallery]'),'gallery',k);$('#gallery-image').src=`assets/${k}.webp`;$('#gallery-image').alt=d[1];$('#gallery-link').href=`assets/${k}.webp`;$('#gallery-caption').textContent=`${d[0]} · local Chromium, 5 Dec 2026 · recorded application capture.`;}));
const cellSelect=$('#cell-select');
if(cellSelect&&data){
 const markers=$('#markers');let firstCellRender=true;
 data.examples.forEach(x=>{const b=document.createElement('button');b.className='map-pin '+(x.kind==='review'?'review':'');b.type='button';b.dataset.cell=x.id;b.title=x.name+' · '+x.id;b.setAttribute('aria-label','Inspect '+x.name+' '+x.id);b.setAttribute('aria-pressed','false');b.style.left=x.pos[0]+'%';b.style.top=x.pos[1]+'%';b.addEventListener('click',()=>renderCell(x.id));markers.append(b);});
 function renderCell(id){const x=data.examples.find(x=>x.id===id);if(!x)return;cellSelect.value=id;setPressed($$('[data-cell]'),'cell',id);const min=Math.min(...Object.values(x.components));const components=Object.entries(x.components).map(([k,v])=>`<div class="component"><span>${cap(k)}</span><div class="track" aria-hidden="true"><i class="${v===min?'limit':''}" style="width:${v*100}%"></i></div><b>${v.toFixed(3)}</b></div>`).join('');const more=x.criteria?`<details><summary>Eight recorded criterion values</summary><div class="criteria-list">${Object.entries(x.criteria).map(([k,v])=>`<span>${esc(k)}</span><b>${v.toFixed(2)}</b>`).join('')}</div><p class="small">Complete recorded input coverage; coverage is not confidence.</p></details>`:'';$('#cell-detail').innerHTML=`<div class="cell-title"><h3>${esc(x.name)}</h3><p>${esc(x.id)} · ${x.lat.toFixed(4)}°, ${x.lon.toFixed(4)}°</p></div><div class="score-line"><strong>${x.score.toFixed(2)}</strong><small>/ 100 relative score</small></div>${x.distance!==undefined?`<p class="small">${x.distance.toFixed(2)} km to nearest coordinate-valid workbook deposit record</p>`:'<p class="small">Genuine zero response · not mineral absence</p>'}<h3 style="font-size:1rem;margin-top:18px">Geological components</h3>${components}<p class="cell-reason"><strong>Recorded explanation:</strong> ${esc(x.reason)}</p>${more}`;if(firstCellRender){firstCellRender=false;animateNumber($('#cell-detail .score-line strong'),x.score,2);}}
 cellSelect.addEventListener('change',()=>renderCell(cellSelect.value));renderCell(data.examples[0].id);
 $$('[data-case-layer]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.caseLayer;setPressed($$('[data-case-layer]'),'caseLayer',k);setMap($('#case-map'),k);$('#case-scale').textContent=k==='score'?'0–100':'0–1';}));
}
if($('#answer-detail')&&data){
 function renderAnswer(id){const q=data.questions.find(q=>q.id===Number(id));if(!q)return;setPressed($$('[data-question]'),'question',id);$('#question-select').value=String(id);const tool=q.tools.map(t=>`<div class="tool-record"><b>${esc(t.name)}</b><pre>${esc(JSON.stringify(t.result,null,2))}</pre></div>`).join('');const facts=q.facts.map(f=>`<li>${esc(f.text)}</li>`).join('');$('#answer-detail').innerHTML=`<div class="answer-body"><div class="question-echo"><p class="eyebrow">EXPLORATION QUESTION ${String(q.id).padStart(2,'0')}</p><p>${esc(q.question)}</p></div><div class="answer-status"><span class="status-tag ${q.verdict==='BLOCKED'?'blocked':''}">Evaluation: ${esc(q.verdict)}</span><span class="status-tag">${q.grounding.passed?'Grounding check passed':'Grounding check not passed'}</span><span class="status-tag">${q.status==='unsupported'?'Unsupported request':'Recorded answer'}</span></div><h3>Verified evidence response</h3><div class="answer-text">${esc(q.answer)}</div><details><summary>Inspect ${q.facts.length} recorded evidence facts</summary><ol class="facts">${facts}</ol></details><details><summary>Inspect recorded tool call${q.tools.length===1?'':'s'}</summary>${tool}</details><p class="small" style="margin-top:18px;overflow-wrap:anywhere">Source: ${esc(q.source)}</p></div>`;}
 $$('[data-question]').forEach(b=>b.addEventListener('click',()=>renderAnswer(b.dataset.question)));$('#question-select').addEventListener('change',e=>renderAnswer(e.target.value));renderAnswer(1);
}
$$('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{const text=document.getElementById(b.dataset.copy).textContent;try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text);}else{const el=document.createElement('textarea');el.value=text;el.style.position='fixed';el.style.opacity='0';document.body.append(el);el.select();const ok=document.execCommand('copy');el.remove();if(!ok)throw Error('Copy unavailable');}b.textContent='Copied';}catch{b.textContent='Select text to copy';}setTimeout(()=>{b.textContent='Copy';},2200);}));

function cycleTabs(selector,delay=4500){
 const buttons=$$(selector);if(buttons.length<2||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const group=buttons[0].closest('.tablist');if(!group)return;let index=buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true'),timer;
 const stop=()=>clearInterval(timer),start=()=>{stop();timer=setInterval(()=>{index=(index+1)%buttons.length;buttons[index].click();},delay);};
 buttons.forEach((button,i)=>button.addEventListener('click',()=>{index=i;}));
 group.addEventListener('pointerenter',stop);group.addEventListener('pointerleave',start);group.addEventListener('focusin',stop);
 group.addEventListener('focusout',event=>{if(!group.contains(event.relatedTarget))start();});start();
}
cycleTabs('[data-story]');
cycleTabs('[data-gallery]');
cycleTabs('[data-case-layer]');

function animateNumber(node,target,decimals=0,suffix=''){
 const format=value=>new Intl.NumberFormat('en-AU',{minimumFractionDigits:decimals,maximumFractionDigits:decimals}).format(value)+suffix;
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){node.textContent=format(target);return;}
 const start=performance.now(),duration=1300;node.textContent=format(0);
 const frame=now=>{const progress=Math.min((now-start)/duration,1),eased=1-Math.pow(1-progress,3);node.textContent=format(target*eased);if(progress<1)requestAnimationFrame(frame);else node.textContent=format(target);};
 requestAnimationFrame(frame);
}
function animateCounters(){
 if(location.pathname.endsWith('/evidence.html'))return;
 $$('.stats strong').forEach(node=>{
  const match=node.textContent.trim().match(/^([\d,]+(?:\.\d+)?)(.*)$/);if(!match)return;
  animateNumber(node,Number(match[1].replaceAll(',','')),(match[1].split('.')[1]||'').length,match[2]);
 });
}
animateCounters();

$$('.bar-row i').forEach(bar=>requestAnimationFrame(()=>bar.closest('.bar-row').classList.add('chart-revealed')));
