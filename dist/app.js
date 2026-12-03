import {attachRecorder,elapsedLabel} from './recorder.js';
import {listRecordings,readRecording} from './recording-store.js';
import { icon, fillIcons } from './icons.js';
import { land, animateSea } from './motion.js';
import { kinds, towns, titleCase, dayKey, fullDate, validItems, applyPlacement, reportSentence } from './board-model.js';

const $=id=>document.getElementById(id);
const surface=$('map-surface'), mapWindow=$('map-window'), tokens=$('tokens');
const journal=$('journal'), presenter=$('presenter'), palette=$('palette');
const draftPrefix='rawafid-weather.draft.v1.', reportPrefix='rawafid-weather.report.v1.';
let day=dayKey(), items=[], history=[], selected=null, menuId=null, gesture=null;
let toastTimer, storageFailed=false, lastTouchClick=0;
fillIcons();

function toast(message) {
  $('toast').textContent=message;
  $('toast').hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').hidden=true,3200);
}
function storageError() {
  if(!storageFailed) toast('This browser could not save your work on this device.');
  storageFailed=true;
}
function load(key) {
  try { return validItems(JSON.parse(localStorage.getItem(key)||'[]')); }
  catch { return []; }
}
function save(key,value) {
  try { localStorage.setItem(key,JSON.stringify(value));storageFailed=false;return true; }
  catch { storageError();return false; }
}
function hint(message) {
  $('map-hint').lastElementChild.textContent=message || (items.length ? 'Tap a friend to move or remove it.' : 'Drag a weather friend onto the map.');
}
function syncDay() {
  const next=dayKey();
  if(day!==next) {
    recorder.endDay();
    day=next;items=load(draftPrefix+day);history=[];
    dismissSelection();
    renderBoard();
    if(journal.open) renderJournal();
  }
  if($('today').dateTime!==day) {
    $('today').dateTime=day;
    $('today').textContent=fullDate(day);
  }
}
function friendImage(kind) {
  const img=document.createElement('img');
  img.src='./assets/'+kind+'.webp';img.alt='';img.draggable=false;
  return img;
}
function paintPalette(container, compact=false) {
  kinds.forEach(kind=>{
    const button=document.createElement('button');
    button.type='button';button.className='friend';button.dataset.kind=kind;
    button.setAttribute('aria-label','Choose '+kind+' weather');button.setAttribute('aria-pressed','false');
    const label=document.createElement('strong');label.textContent=titleCase(kind);
    const grip=document.createElement('span');grip.className='grip';grip.ariaHidden='true';
    button.append(friendImage(kind),label);
    if(!compact) button.append(grip);
    button.addEventListener('pointerdown',e=>startGesture(e,{kind}));
    button.addEventListener('click',e=>{if(ignoreClick(e)) return;pickFriend(kind);});
    container.append(button);
  });
}
function paintTowns() {
  towns.forEach(town=>{
    const anchor=document.createElement('div');
    const west=['tripoli','byblos','beirut','sidon','tyre'].includes(town.id);
    anchor.className='town town-'+town.id+(west?' west':'');
    xy(anchor,town);
    const button=document.createElement('button');
    button.type='button';button.className='town-button';button.dataset.town=town.id;
    button.setAttribute('aria-label',town.id==='school'?'Rawafid School, Rafide, Rashaya District, Bekaa':town.name);
    if(town.id==='school') button.innerHTML=icon('school')+'<span>Rawafid School<small>Rafide · Bekaa</small></span>';
    else button.textContent=town.name;
    anchor.append(button);$('towns').append(anchor);
  });
}
function xy(el,point) {
  el.style.left=(point.x/760*100)+'%';
  el.style.top=(point.y/510*100)+'%';
}
function renderBoard(animatedId=null) {
  tokens.replaceChildren();
  for(const item of items) {
    const b=document.createElement('button');
    const place=towns.find(t=>t.id===item.town)?.name||'this spot';
    b.type='button';b.className='token';b.dataset.id=item.id;
    if(item.town) b.dataset.place=item.town;
    b.setAttribute('aria-label',titleCase(item.kind)+' at '+place+', move or remove');
    b.setAttribute('aria-pressed',String(menuId===item.id||selected?.id===item.id));
    xy(b,item);b.append(friendImage(item.kind));
    b.addEventListener('pointerdown',e=>startGesture(e,{kind:item.kind,id:item.id}));
    tokens.append(b);
    if(item.id===animatedId) land(b,tokens,Math.round(item.x*13+item.y));
  }
  $('undo').disabled=!history.length;
  hint();
}
function selectStyle() {
  document.querySelectorAll('.friend').forEach(b=>{
    b.setAttribute('aria-pressed',String(!selected?.id && selected?.kind===b.dataset.kind));
  });
  surface.classList.toggle('picking',Boolean(selected));
  tokens.querySelectorAll('.token').forEach(b=>b.setAttribute('aria-pressed',String(menuId===b.dataset.id||selected?.id===b.dataset.id)));
}
function closeMenu() { menuId=null;$('token-menu').hidden=true; }
function dismissSelection() { selected=null;closeMenu();selectStyle();hint(); }
function pickFriend(kind) {
  syncDay();closeMenu();
  selected=selected?.kind===kind&&!selected?.id?null:{kind};selectStyle();
  hint(selected?'Tap a town or a spot for your '+kind+' friend.':null);
  if(selected && mapWindow.getBoundingClientRect().bottom<window.innerHeight*.43) mapWindow.scrollIntoView({block:'center',behavior:'instant'});
}
function remember(next,animatedId=null) {
  history.push(items);if(history.length>40) history.shift();
  items=next;dismissSelection();save(draftPrefix+day,items);renderBoard(animatedId);
}
function newId() { return globalThis.crypto?.randomUUID?.()||'w-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2); }
function place(pick,point,town) {
  const applied=applyPlacement(items,pick,point,town,newId());
  remember(applied.items,applied.token.id);
  hint(titleCase(pick.kind)+(town?' at '+town.name:' on your map')+'.');
}
function pointAt(x,y) {
  const rect=surface.getBoundingClientRect();
  return {x:Math.max(0,Math.min(760,(x-rect.left)*760/rect.width)),y:Math.max(0,Math.min(510,(y-rect.top)*510/rect.height))};
}
function nearTown(point,element,allowToken=false) {
  const named=element?.closest('[data-town]')?.dataset.town;
  if(named) return towns.find(t=>t.id===named);
  if(allowToken) {
    const hit=items.find(i=>i.id===element?.closest('.token')?.dataset.id);
    if(hit?.town) return towns.find(t=>t.id===hit.town);
  }
  const rect=surface.getBoundingClientRect();
  const dist=t=>Math.hypot((t.x-point.x)*rect.width/760,(t.y-point.y)*rect.height/510);
  const nearest=towns.reduce((a,b)=>dist(a)<dist(b)?a:b);
  return dist(nearest)<=17?nearest:null;
}
function tokenOptions(id) {
  const item=items.find(i=>i.id===id);if(!item) return;
  selected=null;menuId=id;selectStyle();$('token-title').textContent=titleCase(item.kind);
  $('token-menu').hidden=false;$('move-token').focus({preventScroll:true});
}
function ignoreClick(e) { return e.detail!==0 && performance.now()<lastTouchClick; }
surface.addEventListener('click',e=>{
  if(ignoreClick(e)) return;
  syncDay();
  const target=e.target.closest('.token'),townButton=e.target.closest('[data-town]');
  if(selected) {
    if(target && selected.id===target.dataset.id) {tokenOptions(target.dataset.id);return;}
    const point=pointAt(e.clientX,e.clientY);
    const town=nearTown(point,e.target,true);
    place(selected,point,town);return;
  }
  if(target) {tokenOptions(target.dataset.id);return;}
  if(townButton) {
    const present=items.find(i=>i.town===townButton.dataset.town);
    if(present) {tokenOptions(present.id);return;}
    const name=towns.find(t=>t.id===townButton.dataset.town)?.name;
    hint('Pick a weather friend, then tap '+name+'.');
  }else dismissSelection();
});
$('move-token').onclick=()=>{
  const item=items.find(i=>i.id===menuId);if(!item) return;
  closeMenu();selected={kind:item.kind,id:item.id};selectStyle();
  hint('Tap a new spot for your '+item.kind+' friend.');
  $('towns').querySelector('button')?.focus({preventScroll:true});
};
$('remove-token').onclick=()=>{
  const focusTarget=items.find(i=>i.id===menuId)?.town;
  remember(items.filter(i=>i.id!==menuId));
  const anchor=focusTarget?$('towns').querySelector('[data-town="'+focusTarget+'"]'):palette.querySelector('button');
  anchor?.focus({preventScroll:true});
};
$('close-token').onclick=()=>{const id=menuId;dismissSelection();tokens.querySelector('[data-id="'+id+'"]')?.focus();};
$('undo').onclick=()=>{syncDay();if(!history.length) return;items=history.pop();dismissSelection();save(draftPrefix+day,items);renderBoard();hint('Last change undone.');};

function startGesture(e,pick) {
  if(e.button!==0||!e.isPrimary||gesture) return;
  syncDay();
  gesture={pick,day,x:e.clientX,y:e.clientY,pointer:e.pointerId,origin:e.currentTarget,ghost:null};
  e.currentTarget.setPointerCapture?.(e.pointerId);
}
window.addEventListener('pointermove',e=>{
  if(!gesture||gesture.pointer!==e.pointerId) return;
  if(!gesture.ghost && Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<6) return;
  if(!gesture.ghost) {
    closeMenu();const image=friendImage(gesture.pick.kind);image.className='drag-ghost';
    document.body.append(image);gesture.ghost=image;
  }
  gesture.ghost.style.left=e.clientX+'px';gesture.ghost.style.top=e.clientY+'px';
  if(e.cancelable) e.preventDefault();
},{passive:false});
function endGesture(e,cancel=false) {
  if(!gesture||gesture.pointer!==e.pointerId) return;
  const drag=gesture;gesture=null;
  if(!drag.ghost) return;
  drag.ghost.remove();lastTouchClick=performance.now()+450;
  if(cancel) return;
  syncDay();if(day!==drag.day) return;
  const hit=document.elementFromPoint(e.clientX,e.clientY);
  if(!hit || !surface.contains(hit)) {hint('Drop your friend inside the map.');return;}
  const point=pointAt(e.clientX,e.clientY);
  place(drag.pick,point,nearTown(point,hit,!drag.pick.id));
}
window.addEventListener('pointerup',e=>endGesture(e));
window.addEventListener('pointercancel',e=>endGesture(e,true));

function expandMap(force) {
  const card=$('map-card'),expanded=force??!card.classList.contains('expanded');
  card.classList.toggle('expanded',expanded);document.body.classList.toggle('map-expanded',expanded);
  $('mini-palette').hidden=!expanded;
  const btn=$('expand-map');btn.innerHTML=icon(expanded?'shrink':'expand');
  btn.title=expanded?'Close expanded map':'Expand map';btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-expanded',String(expanded));
  document.querySelector('.hero').inert=expanded;document.querySelector('.topbar').inert=expanded;document.querySelector('.palette-card').inert=expanded;
  btn.focus({preventScroll:true});
}
$('expand-map').onclick=()=>expandMap();
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||presenter.open||journal.open) return;
  if(menuId || selected){dismissSelection();return;}
  if($('map-card').classList.contains('expanded')) expandMap(false);
});

function activateNav(showJournal) {
  $('journal-nav').toggleAttribute('aria-current',showJournal);
  $('board-nav').toggleAttribute('aria-current',!showJournal);
  $(showJournal?'journal-nav':'board-nav').setAttribute('aria-current','page');
}
function closeModal(dialog) { if(dialog.open) dialog.close(); }
document.querySelectorAll('.close-dialog').forEach(button=>button.onclick=()=>button.closest('dialog').close());
[journal,presenter].forEach(dialog=>dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom) dialog.close();}}));
journal.addEventListener('close',()=>activateNav(false));
let playbackURL=null,viewGeneration=0,journalGeneration=0;
function releasePlayback() {
  const player=$('report-content').querySelector('audio');
  if(player) {player.pause();player.removeAttribute('src');player.load();}
  if(playbackURL) URL.revokeObjectURL(playbackURL);
  playbackURL=null;
}
presenter.addEventListener('close',()=>{viewGeneration++;releasePlayback();});
$('board-nav').onclick=()=>{closeModal(journal);closeModal(presenter);document.querySelector('.map-heading').scrollIntoView({block:'nearest'});};
$('journal-nav').onclick=()=>{syncDay();activateNav(true);journal.showModal();renderJournal();};

const clockFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Beirut',hour:'numeric',minute:'2-digit',hour12:true});
function openJournal() {closeModal(presenter);$('journal-nav').click();}
function reportEntry(report) {
  const button=document.createElement('button');button.className='journal-entry';
  button.append(friendImage(report.items[0]?.kind||'sunny'));
  const text=document.createElement('span'),date=document.createElement('b'),detail=document.createElement('small');
  date.textContent=fullDate(report.day);
  detail.textContent=report.id?'Voice report · '+clockFormat.format(report.startedAt)+' · '+elapsedLabel(report.duration):'Weather map · '+report.items.length+' weather '+(report.items.length===1?'friend':'friends');
  text.append(date,detail);button.append(text);button.insertAdjacentHTML('beforeend',icon('right'));
  button.onclick=()=>{journal.close();showSavedReport(report);};
  return button;
}
async function renderJournal() {
  const host=$('journal-body'),generation=++journalGeneration;
  const reports=[];
  let failed=false;
  try {
    for(const k of Object.keys(localStorage)) {
      if(!k.startsWith(reportPrefix)) continue;
      const key=k.slice(reportPrefix.length),observations=load(k);
      if(/^\d{4}-\d{2}-\d{2}$/.test(key)&&observations.length) reports.push({day:key,items:observations});
    }
  } catch {failed=true;}
  try {reports.push(...await listRecordings());} catch {failed=true;}
  if(generation!==journalGeneration||!journal.open) return;
  reports.sort((a,b)=>b.day.localeCompare(a.day)||(b.startedAt||0)-(a.startedAt||0));
  host.replaceChildren();
  if(failed) {
    const warning=document.createElement('p');warning.className='journal-info';warning.textContent='Some saved reports could not be opened on this device.';host.append(warning);
  }
  if(!reports.length) {
    const empty=document.createElement('div');empty.className='journal-empty';
    empty.innerHTML='<img src="./assets/cloudy.webp" alt=""><h3>Your first weather report</h3><p>Choose “Record my report” on the map. Tell us what you see, then stop and save your voice.</p>';
    const back=document.createElement('button');back.className='secondary';back.textContent='Back to my board';back.onclick=()=>journal.close();
    empty.append(back);host.append(empty);return;
  }
  const intro=document.createElement('p');intro.className='journal-info';intro.textContent='Your class reports on this device.';
  const list=document.createElement('div');list.className='journal-list';
  for(const report of reports) list.append(reportEntry(report));
  host.append(intro,list);
}
async function showSavedReport(report) {
  releasePlayback();
  const generation=++viewGeneration,host=$('report-content');host.replaceChildren();
  const body=document.createElement('div');body.className='saved-report';
  const title=document.createElement('h3');title.textContent=fullDate(report.day);body.append(title);
  if(report.id) {
    const time=document.createElement('p');time.textContent='Voice report · '+clockFormat.format(report.startedAt)+' · '+elapsedLabel(report.duration);body.append(time);
  }
  const audioSpace=document.createElement('div');body.append(audioSpace);
  if(report.items.length) {
    const list=document.createElement('ul');list.className='journal-observations';
    report.items.forEach(item=>{const li=document.createElement('li');li.textContent=reportSentence(item);list.append(li);});
    body.append(list);
  }
  const back=document.createElement('button');back.className='secondary';back.textContent='Back to journal';back.onclick=openJournal;
  body.append(back);host.append(body);presenter.showModal();
  if(!report.id) return;
  audioSpace.textContent='Loading your recording…';
  try {
    const blob=await readRecording(report.id);
    if(!presenter.open||generation!==viewGeneration) return;
    if(!blob?.size) throw new Error('Audio missing');
    playbackURL=URL.createObjectURL(blob);
    const audio=document.createElement('audio');audio.controls=true;audio.className='saved-audio';audio.src=playbackURL;
    audio.setAttribute('aria-label','Play saved weather report');
    audioSpace.replaceChildren(audio);
  } catch {
    if(presenter.open&&generation===viewGeneration) audioSpace.textContent='This recording could not be played on this device.';
  }
}

const recorder=attachRecorder({
  snapshot:()=>({day,items:items.map(item=>({...item}))}),
  onBusy:busy=>{$('journal-nav').disabled=busy;},
  onSaved:()=>{if(journal.open) renderJournal();}
});
const mini=document.createElement('div');mini.id='mini-palette';mini.hidden=true;mini.setAttribute('aria-label','Weather friends');
$('map-card').insertBefore(mini,document.querySelector('.map-foot'));
paintPalette(palette);paintPalette(mini,true);paintTowns();
items=load(draftPrefix+day);syncDay();renderBoard();
animateSea($('sea-motion'));
window.addEventListener('focus',syncDay);
document.addEventListener('visibilitychange',()=>{if(!document.hidden) syncDay();});
setInterval(syncDay,1000);
window.addEventListener('storage',e=>{
  syncDay();
  if(e.key===draftPrefix+day || e.key===null) {items=load(draftPrefix+day);history=[];dismissSelection();renderBoard();}
  if(journal.open) renderJournal();
});
