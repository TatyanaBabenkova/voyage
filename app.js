(() => {
 'use strict';
 const app=document.getElementById('app'), dialog=document.getElementById('dialog');
 const names=['Знакомые силуэты','Новые горизонты','Любопытный взгляд','Тайные адреса','Настоящий знаток'];
 const byId=Object.fromEntries([...ANSWERS,...PLACES].map(p=>[Number(p.id),{...p,id:Number(p.id)}]));
 const places=PLACES.map(p=>byId[Number(p.id)]), options=Object.values(byId), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const src=(id,size='play')=>`images/${size}/${String(id).padStart(3,'0')}.webp`;
 const info=id=>window.IMAGE_INFO?.[String(id).padStart(3,'0')]||{};
 const portrait=id=>info(id).height>info(id).width*1.1;
 const stageName=g=>g.practice?'Повторяем ошибки':g.free?'Свободное путешествие':names[g.level];
 const count=g=>(g.practice?g.index:g.free?g.total:g.level*10+g.index)+(g.phase==='reveal'?1:0);
 const warm=new Set();
 function preloadNext(){const g=game();if(view!=='game'||!g||navigator.connection?.saveData)return;const id=g.route[(g.free||g.practice?0:g.level*10)+g.index+1];if(!id||warm.has(id))return;const load=()=>{if(warm.has(id))return;warm.add(id);const image=new Image();image.fetchPriority='low';image.src=src(id);};const currentImage=app.querySelector('.photo-viewport>img');if(currentImage&&!currentImage.complete)currentImage.addEventListener('load',load,{once:true});else load();}

 const paths={more:'M5 11h.01v.01H5zM12 11h.01v.01H12zM19 11h.01v.01H19z',arrow:'M4 12h15m-6-6 6 6-6 6',back:'M20 12H5m6-6-6 6 6 6',check:'m5 12 4 4L19 6',heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',lock:'M6 10h12v11H6z M8 10V6a4 4 0 0 1 8 0v4',pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z M12 7v6m-3-3h6',album:'M4 3h16v18H4z M8 3v18m3-12h6m-6 4h6',close:'m6 6 12 12M18 6 6 18',expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',globe:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z',home:'m3 11 9-8 9 8M6 9v12h12V9',zoom:'M15 15l6 6M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM6 10h8m-4-4v8'};
 const icon=(n,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]||paths.pin}"/></svg>`;
 const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 const empty=()=>({version:3,mode:'russia',games:{},tours:{},discovered:[],firstCorrect:[],best:{}});
 const STORAGE_KEY='places-journey-v3';
 let storageOK=true,store=empty(),view='home',albumPage=0,practice=null,albumCollection='russia';
 function loadStore(){
  const fresh=empty();
  try{const raw=localStorage.getItem(STORAGE_KEY);if(!raw)return fresh;const saved=JSON.parse(raw);if(saved.version!==3)return fresh;
   const ids=a=>Array.isArray(a)?[...new Set(a.filter(id=>Number.isInteger(id)&&places.some(p=>p.id===id)))]:[];
   fresh.mode=saved.mode==='world'?'world':'russia';fresh.discovered=ids(saved.discovered);fresh.firstCorrect=ids(saved.firstCorrect).filter(id=>fresh.discovered.includes(id));
   fresh.tours=saved.tours&&typeof saved.tours==='object'?saved.tours:{}; // Dormant until tourist routes return.
   for(const key of ['games'])for(const [name,g] of Object.entries(saved[key]||{})){
    if(!['russia','world'].includes(name)||!g||typeof g!=='object')continue;
    const tour=false,pool=LEVEL_POOLS[name].flat();
    if(!Array.isArray(g.route)||!g.route.length||g.route.some(id=>!pool.includes(id))||new Set(g.route).size!==g.route.length)continue;
    if(!['question','reveal','checkpoint','finished','gameover'].includes(g.phase)||!Number.isInteger(g.index)||g.index<0||g.index>(tour?10:9)||!Number.isInteger(g.level)||g.level<0||(!g.free&&g.level>5)||!Number.isInteger(g.lives)||g.lives<0||g.lives>5)continue;
    if(g.route.length!==(tour||g.free?10:50)|| (tour&&g.index===10&&g.phase!=='finished') || (!tour&&!g.free&&g.level===5&&g.phase!=='finished'))continue;
    if(!tour&&!g.free&&g.route.some((id,i)=>!LEVEL_POOLS[name][Math.floor(i/10)].includes(id)))continue;
    if(g.free&&(!Number.isInteger(g.total)||g.total<50||!Number.isInteger(g.stageStart)||g.stageStart<50))continue;
    const results=a=>Array.isArray(a)?a.filter(r=>r&&pool.includes(r.id)&&typeof r.firstCorrect==='boolean').map(r=>({id:r.id,firstCorrect:r.firstCorrect})):[];
    fresh[key][name]={route:g.route,level:g.level,index:g.index,lives:g.lives,phase:g.phase,choices:[],wrong:[],results:results(g.results).slice(0,10),lastResults:results(g.lastResults).slice(0,10),history:results(g.history).slice(-1000),...(tour?{tour:name}:{}),...(g.free?{free:true,total:g.total,stageStart:g.stageStart,seen:ids(g.seen)}:{})};
    const clean=fresh[key][name],id=clean.route[(tour||g.free?0:g.level*10)+g.index];
    if(['question','reveal'].includes(g.phase)&&(!id||(!tour&&g.lives===0))){delete fresh[key][name];continue;}
    if(Array.isArray(g.choices)&&g.choices.length===3&&new Set(g.choices).size===3&&g.choices.includes(id)&&g.choices.every(n=>byId[n]&&byId[n].category===byId[id]?.category)){
     clean.choices=g.choices;clean.wrong=Array.isArray(g.wrong)?g.wrong.filter(n=>g.choices.includes(n)&&n!==id):[];
    }
   }
   for(const [k,v] of Object.entries(saved.best||{}))if(/^(russia|world):[0-9]+$/.test(k)||['golden','karelia','baltic'].includes(k))if(Number.isInteger(v)&&v>=0&&v<=10)fresh.best[k]=v;
   return fresh;
  }catch{storageOK=false;return fresh;}
 }
 function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(store));storageOK=true;}catch{storageOK=false;}}
 store=loadStore();
 window.addEventListener('pageshow',event=>{if(event.persisted){store=loadStore();view='home';practice=null;warm.clear();if(dialog.open)dialog.close();render();}});
 const modeName=()=>store.mode==='russia'?'Россия':'Мир';
 const game=()=>practice||store.games[store.mode];
 const current=()=>byId[game()?.route[(game().free||game().practice?0:game().level*10)+game().index]];
 function pickBatch(pool,previous=[]){
  const fresh=shuffle(pool.filter(id=>!previous.includes(id)));
  const picked=[...fresh,...shuffle(pool.filter(id=>previous.includes(id)))].slice(0,10);
  // Even a small future pool must not restart with the same opening photo.
  if(picked.length>1&&picked[0]===previous[0])picked.push(picked.shift());
  return picked;
 }
 function newGame(){
  const route=LEVEL_POOLS[store.mode].flatMap(pool=>pickBatch(pool));
  store.games[store.mode]={route,level:0,index:0,lives:5,phase:'question',choices:[],wrong:[],results:[],history:[]};
 }
 function retryLevel(){const g=game();
  if(g.free){const previous=[...g.route],pool=LEVEL_POOLS[store.mode].flat();const unseen=pool.filter(id=>!g.seen.includes(id)&&!previous.includes(id));
   const rest=pool.filter(id=>!previous.includes(id)&&!unseen.includes(id));g.route=[...shuffle(unseen),...shuffle(rest)].slice(0,10);g.seen=[...new Set([...g.seen,...g.route])];g.total=g.stageStart;
  }else{const start=g.level*10,previous=g.route.slice(start,start+10);g.route.splice(start,10,...pickBatch(LEVEL_POOLS[store.mode][g.level],previous));}
  Object.assign(g,{index:0,lives:5,choices:[],wrong:[],results:[],phase:'question'});
 }
 function extendJourney(){const g=game();if(!g.free){g.seen=[...g.route];g.total=50;g.free=true;g.level=5;}
  const pool=LEVEL_POOLS[store.mode].flat();let unseen=shuffle(pool.filter(id=>!g.seen.includes(id)));const route=[];
  while(route.length<10){if(!unseen.length){g.seen=[];unseen=shuffle(pool.filter(id=>!route.includes(id)));}const id=unseen.pop();route.push(id);g.seen.push(id);}
  Object.assign(g,{route,index:0,lives:5,choices:[],wrong:[],phase:'question',stageStart:g.total,results:[]});
 }
 function prepare(){const g=game(),p=current();if(g.choices.length===3&&new Set(g.choices).size===3&&g.choices.includes(p.id)&&g.choices.every(id=>byId[id]&&byId[id].category===p.category&&(id===p.id||(!(p.excludeIds||[]).includes(id)&&!(p.excludeAnswers||[]).includes(byId[id].name)))))return;
   const allowed=x=>x.name!==p.name&&!(p.excludeAnswers||[]).includes(x.name)&&!(p.excludeIds||[]).includes(x.id);
   const all=places.filter(x=>!x.tourOnly&&x.id!==p.id&&x.category===p.category&&allowed(x));
   const extras=ANSWERS.filter(x=>x.category===p.category&&x.region===store.mode&&allowed(x)&&!all.some(a=>a.name===x.name));
   const local=all.filter(x=>x.region===store.mode);
   const pool=['bridge','station','water','stairs'].includes(p.category)?[...shuffle([...local,...extras]),...shuffle(all.filter(x=>x.region!==store.mode))]:[...shuffle(local),...shuffle(extras),...shuffle(all.filter(x=>x.region!==store.mode))];
   const unique=pool.filter((p,i)=>pool.findIndex(x=>x.name===p.name)===i);
   if(unique.length<2)throw Error(`Не хватает похожих вариантов: ${p.category}`);
   g.choices=shuffle([p.id,...unique.slice(0,2).map(x=>x.id)]);g.wrong=[];
 }
 const button=(action,text,cls='btn',extra='')=>`<button class="${cls}" data-action="${action}" ${extra}>${text}</button>`;
 function header(){return `<header class="topbar"><div class="header-left">${view!=='home'?button('home',icon('home')+'<span>Главная</span>','nav-btn'):'<span class="edition">ИГРА В ПУТЕШЕСТВИЯ</span>'}</div><nav aria-label="Навигация">${view==='album'&&game()?button('play',icon('arrow')+'<span>К игре</span>','nav-btn'):''}${button('rules','<span>Как играть</span>','nav-btn')}${button('album',icon('album')+'<span>Альбом</span>'+(view==='home'?'':'<b class="count">'+store.discovered.filter(id=>LEVEL_POOLS.russia.flat().includes(id)||LEVEL_POOLS.world.flat().includes(id)).length+'</b>'),'nav-btn')}${view==='game'?button('menu',icon('more'),'nav-btn game-menu','aria-label="Меню игры"'):''}</nav></header>`;}
 function home(){const g=game();const ids=store.mode==='russia'?[1,26,39,28,5]:[101,176,194,223,228].filter(id=>byId[id]);return `<main class="home"><section class="hero-copy"><div class="eyebrow">Игра для любопытных</div><h1>Места<br><span>знакомые.</span></h1><p class="intro">Узнавайте места по фотографиям.<br> Открывайте те, где ещё не были.</p><div class="mode-picker" role="group" aria-label="Выберите маршрут">${['russia','world'].map(m=>button('mode',icon(m==='world'?'globe':'pin')+(m==='russia'?'Россия':'Мир'),'mode-btn '+(store.mode===m?'selected':''),`data-mode="${m}" aria-pressed="${store.mode===m}"`)).join('')}</div><p class="mode-note">${store.mode==='russia'?'От знакомых столиц до неожиданных адресов.':'Знаменитые места и открытия за пределами России.'}</p>${button('play',(g?'Продолжить путешествие':'Начать путешествие')+icon('arrow'),'btn primary start')}${g?button('new','Начать заново','restart-link'):''}${!storageOK?'<p class="storage-note">Браузер не разрешает сохранение. Прогресс доступен до закрытия страницы.</p>':''}<div class="home-details"><span>5 уровней</span><i></i><span>Дальше — без границ</span></div></section><div class="photo-wall" aria-label="Коллаж достопримечательностей">${ids.map((id,i)=>`<div class="postcard card-${i}"><span class="tape"></span><img src="${src(id,'thumb')}" decoding="async" alt="${esc(byId[id]?.name||'Достопримечательность')}"><div>${esc(byId[id]?.location||'Место для открытия')}</div></div>`).join('')}<span class="wall-note">Собирайте впечатления,<br>а не километры.</span><svg class="doodle" viewBox="0 0 160 80" aria-hidden="true"><path d="M4 8c80 0 20 60 90 40 20-6 26-20 10-22s-25 36 40 40m-15-12 17 12-20 2"/></svg></div><section class="route-strip" aria-label="Уровни маршрута">${names.map((n,i)=>`<div class="route-step ${g&&i<g.level?'complete':i===(g?.level||0)?'active':''}"><span>${g&&i<g.level?icon('check'):String(i+1).padStart(2,'0')}</span><div><small>Уровень ${i+1}</small><b>${n}</b></div>${i>(g?.level||0)?icon('lock'):''}</div>`).join('')}</section></main>`;}
 function status(){const g=game();if(g.practice)return `<div class="journey-bar"><div class="level-label"><span class="level-token">↻</span><div><small>Без расходования попыток</small><b>Повторяем ошибки</b></div></div><span>${g.index+1} / ${g.route.length}</span></div>`;return `<div class="journey-bar"><div class="level-label"><span class="level-token">${g.free?'∞':g.level+1}</span><div><small>${modeName()} · ${g.free?'Этап '+(g.level+1):'Уровень '+(g.level+1)+' из 5'}</small><b>${stageName(g)}</b></div></div><div class="lives" aria-label="Попыток: ${g.lives} из 5"><span>Попытки <b>${g.lives}/5</b></span><div>${Array.from({length:5},(_,i)=>icon('pin',i>=g.lives?'lost':'')).join('')}</div></div></div>`;}
 function progress(){const g=game(),n=count(g);if(g.practice)return `<section class="progress-panel tour-progress"><div class="progress-text"><b>${n}<small> / ${g.route.length}</small></b></div><span>Вспоминаем знакомые места</span></section>`;if(g.free)return `<section class="progress-panel free-progress" aria-label="Свободное путешествие"><div class="progress-text"><span>УЗНАНО МЕСТ</span><b>${n}</b></div><div class="free-track"><span>Путешествие продолжается</span><div class="segments">${Array.from({length:10},(_,i)=>`<i class="${i<g.index+(g.phase==='reveal'?1:0)?'done':''}"></i>`).join('')}</div></div><b class="infinity">∞</b></section>`;return `<section class="progress-panel" aria-label="Прогресс путешествия"><div class="progress-text"><span>ВАШ МАРШРУТ</span><b>${n}<small> / 50</small></b></div><div class="progress-track"><div class="route-stages">${names.map((name,level)=>`<div class="route-stage ${n>=(level+1)*10?'complete':g.level===level?'active':''}" aria-label="Уровень ${level+1}: ${name}"><div class="stage-heading"><span>Этап ${level+1}</span><b>${(level+1)*10}</b></div><div class="segments">${Array.from({length:10},(_,i)=>`<i class="${level*10+i<n?'done':level*10+i===n?'now':''}"></i>`).join('')}</div></div>`).join('')}</div><div class="progress-labels"><span>${n*2}% пути пройдено</span><span>Место ${Math.min(g.index+1,10)} из 10 на уровне</span></div></div></section>`;}
 function frame(p,revealed=false,miss=false){return `<div class="photo-frame ${portrait(p.id)?'is-portrait':''}"><div class="photo-mat"><button type="button" class="photo-viewport" data-action="photo" data-id="${p.id}" data-photo="${p.id}" aria-label="Увеличить фотографию${revealed?': '+esc(p.name):''}"><img draggable="false" decoding="async" fetchpriority="high" src="${src(p.id)}" alt="${revealed?esc(p.name):'Достопримечательность, которую нужно угадать'}"><span class="photo-open-icon">${icon('zoom')}</span></button></div>${revealed?'<span class="photo-stamp">'+icon('check')+(miss?' Открыли!':' Узнали!')+'</span>':''}</div>`;}
 function question(){prepare();const g=game(),p=current();return `<main class="game-screen">${status()}<section class="play-layout">${frame(p)}<div class="answer-panel"><div class="eyebrow">Узнаёте этот силуэт?</div><h1>Что на фотографии?</h1><p class="question-hint">Выберите один из трёх вариантов</p><div class="choices">${g.choices.map((id,i)=>button('answer',`<span class="choice-key">${g.wrong.includes(id)?'×':i+1}</span><span>${esc(byId[id].answerLabel||byId[id].name)}</span>`,'choice '+(g.wrong.includes(id)?'wrong':''),`data-id="${id}" ${g.wrong.includes(id)?'disabled':''}`)).join('')}</div><div class="feedback ${g.wrong.length?'error':''}" role="status">${g.wrong.length?'Пока не угадали. Попробуйте ещё!':''}</div></div></section>${progress()}</main>`;}
 function reveal(){const g=game(),p=current(),miss=(g.practice)&&g.results.at(-1)?.firstCorrect===false;return `<main class="game-screen reveal ${miss?'tour-miss':''}">${status()}<section class="play-layout">${frame(p,true,miss)}<div class="answer-panel reveal-copy"><div class="success-label"><span class="success-check">${icon('check')}</span><div><b>${miss?'Новое открытие!':'Верно!'}</b><span>${miss?'Запомним это место':'Ещё одно место в вашем альбоме'}</span></div></div><h1>${esc(p.name)}</h1><div class="location">${icon('pin')}${esc(p.location)}</div><p class="description">${esc(p.description)}</p><span class="saved-label">${icon('album')} Добавлено в альбом открытий</span>${button('next',(g.index===(g.practice?g.route.length-1:9)?'Завершить этап':'Следующее место')+icon('arrow'),'btn primary next')}</div></section>${progress()}</main>`;}
 function summary(){
  const g=game();
  if(g.practice)return practiceSummary();
  const lost=g.phase==='gameover';
  const results=lost?g.results:g.lastResults;
  const score=results.filter(result=>result.firstCorrect).length;
  const errors=mistakes(g).length;
  let title, description, action, label;
  if(lost){
   title='Попытки закончились';
   description=`На фотографии — ${esc(current().name)}. При повторе вас ждут десять других мест.`;
   action='retry';
   label=g.free?'Повторить этап':`Повторить уровень ${g.level+1}`;
  }else if(g.free){
   title='Ещё 10 мест пройдено';
   description='Продолжайте свободное путешествие. На следующие десять мест у вас пять попыток.';
   action='continue';
   label='Перейти к следующим 10 местам';
  }else if(g.phase==='finished'){
   title='Уровень 5 пройден';
   description='Вы прошли все пять уровней. Дальше можно играть по десять мест в свободном путешествии.';
   action='endless';
   label='Начать свободное путешествие';
  }else{
   title=`Уровень ${g.level} пройден`;
   description=`Дальше — «${names[g.level]}». Вас ждут десять новых мест и пять попыток.`;
   action='continue';
   label=`Перейти на уровень ${g.level+1}`;
  }
  return `<main class="summary level-result"><section class="result-body">
   <div class="result-heading"><div class="result-mode">${modeName()}</div><h1>${title}</h1><p>${description}</p></div>
   <div class="result-controls">
    <div class="summary-stats"><div><b>${score} / ${results.length}</b><span>с первой попытки</span></div><div><b>${count(g)}</b><span>мест пройдено</span></div></div>
    ${button(action,label+icon('arrow'),'btn primary result-next')}
    ${errors?button('practice',`Повторить ошибки · ${errors}`,'btn secondary result-practice'):''}
   </div>
   ${nextRoutes()}
  </section></main>`;
 }
 const pageSize=()=>innerWidth<600?4:innerHeight<550?4:8;
 function album(){
  const pool=LEVEL_POOLS[albumCollection].flat(),opened=pool.filter(id=>store.discovered.includes(id)),ids=opened;
  const size=pageSize(),total=Math.max(1,Math.ceil(ids.length/size));albumPage=Math.max(0,Math.min(albumPage,total-1));
  return `<main class="album-screen collections-screen"><div class="album-heading"><div><div class="eyebrow">Коллекции на этом устройстве</div><h1>Альбом открытий</h1></div>${button('reset','Сбросить достижения','reset-link')}</div><nav class="collection-tabs" aria-label="Коллекция">${['russia','world'].map(key=>{const items=LEVEL_POOLS[key].flat(),n=items.filter(id=>store.discovered.includes(id)).length;return button('collection',`<b>${key==='russia'?'Россия':'Мир'}</b><span>${n} / ${items.length}</span>`,'collection-tab '+(key===albumCollection?'selected':''),`data-collection="${key}" aria-pressed="${key===albumCollection}"`)}).join('')}</nav><div class="collection-caption"><span class="album-total">Открыто ${opened.length} из ${pool.length}</span><span>С первого раза: ${pool.filter(id=>store.firstCorrect.includes(id)).length}${bestLabel(albumCollection)}</span></div><div class="gallery">${ids.length?ids.slice(albumPage*size,(albumPage+1)*size).map(id=>{if(!store.discovered.includes(id))return `<div class="gallery-card locked-card"><div class="thumb">${icon('lock')}</div><b>Новое открытие</b><span>Узнайте место в игре</span></div>`;const p=byId[id];return button('photo',`<div class="thumb"><img src="${src(id,'thumb')}" decoding="async" alt="${esc(p.name)}"></div><b>${esc(p.name)}</b><span>${esc(p.location)}</span>`,'gallery-card',`data-id="${id}"`)}).join(''):'<div class="collection-empty"><h2>Начнём коллекцию?</h2><p>Открытые места появятся здесь.</p></div>'}</div><div class="collection-bottom">${button('collect',opened.length===pool.length?'Сыграть ещё раз':'Продолжить собирать','btn primary')}<div class="pagination">${button('album-prev',icon('back'),'btn secondary',albumPage===0?'disabled aria-label="Предыдущая страница"':'aria-label="Предыдущая страница"')}<span>${albumPage+1} / ${total}</span>${button('album-next',icon('arrow'),'btn secondary',albumPage===total-1?'disabled aria-label="Следующая страница"':'aria-label="Следующая страница"')}</div></div></main>`;
 }
 function bestLabel(key){const scores=Array.from({length:5},(_,i)=>store.best[key+':'+i]);return scores.some(n=>n!==undefined)?' · Лучшие уровни: '+scores.map(n=>n===undefined?'—':n+'/10').join(' · '):'';}
 function mistakes(g){return [...new Set((g.phase==='gameover'?g.results:g.lastResults||[]).filter(r=>!r.firstCorrect).map(r=>r.id))];}
 function nextRoutes(){
  const other=store.mode==='russia'?'world':'russia';
  const name=other==='world'?'Мир':'Россия';
  return `<div class="result-links">${button('switch-mode',`В раздел «${name}»`,'result-link',`data-mode="${other}"`)}${button('home','На главную','result-link')}</div>`;
 }
 function practiceSummary(){const g=practice,score=g.results.filter(r=>r.firstCorrect).length;return `<main class="summary practice-summary"><div class="eyebrow">Повторение завершено</div><h1>Теперь знакомее.</h1><p>Узнали ${score} из ${g.route.length} мест. Результат основной игры и её попытки не изменились.</p><div class="summary-actions">${button('practice-back','К итогам маршрута '+icon('arrow'),'btn primary')}${g.results.some(r=>!r.firstCorrect)?button('practice-again','Повторить оставшиеся ошибки','btn secondary'):''}</div></main>`;}
 function beginPractice(ids){practice={practice:true,route:shuffle(ids),index:0,level:0,lives:5,phase:'question',choices:[],wrong:[],results:[],history:[]};view='game';}
 function rememberBest(g){if(g.practice)return;const key=store.mode+':'+g.level;store.best[key]=Math.max(store.best[key]||0,g.results.filter(r=>r.firstCorrect).length);}
 function render(focus=false){save();app.innerHTML=`<div class="app-shell ${view==='home'?'is-home':view==='game'?'is-game':''}">${header()}${view==='home'?home():view==='album'?album():game().phase==='question'?question():game().phase==='reveal'?reveal():summary()}<footer><span>Места знакомые <i>·</i> В своём ритме</span>${view==='game'&&!practice?button('new','Новый маршрут','footer-btn'):button('rules','Правила игры','footer-btn')}</footer></div>`;fitPhotos();preloadNext();if(focus){const h=app.querySelector('h1');if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}}
 function modal(content,cls=''){dialog.className=cls;dialog.innerHTML=`${button('close',icon('close'),'close', 'aria-label="Закрыть"')}${content}`;dialog.showModal();}
 function answer(id){const g=game();if(view!=='game'||g.phase!=='question'||!g.choices.includes(id)||g.wrong.includes(id))return;
  const p=current(),correct=id===p.id;
  if(!g.wrong.length){const result={id:p.id,firstCorrect:correct};g.results.push(result);g.history.push(result);}
  if(g.practice||correct){g.phase='reveal';if(!store.discovered.includes(p.id))store.discovered.push(p.id);if(!g.practice&&g.results.at(-1)?.firstCorrect&&!store.firstCorrect.includes(p.id))store.firstCorrect.push(p.id);}else{g.wrong.push(id);g.lives--;if(!g.lives)g.phase='gameover';}
  render(correct||g.practice||!g.lives);document.getElementById('announcement').textContent=correct?'Верный ответ!':g.practice?'Откроем новое место: '+p.name:`Неверно. Осталось попыток: ${g.lives}.`;if(g.phase==='question')app.querySelector('.choice:not(:disabled)')?.focus({preventScroll:true});
 }
 function action(a,b){const g=game();
  if(a==='practice'){const ids=mistakes(g);if(ids.length)beginPractice(ids);render(true);return;}
  if(a==='practice-again'){beginPractice(g.results.filter(r=>!r.firstCorrect).map(r=>r.id));render(true);return;}
  if(a==='practice-back'){if(dialog.open)dialog.close();practice=null;view='game';render(true);return;}
  if(a==='collection'){albumCollection=b.dataset.collection;albumPage=0;render();return;}
  if(a==='collect'){practice=null;store.mode=albumCollection;if(!game())newGame();view='game';render(true);return;}
  if(a==='switch-mode'){
   practice=null;
   store.mode=b.dataset.mode==='world'?'world':'russia';
   if(!game())newGame();
   view='game';
   render(true);
   return;
  }
  if(a==='reset'){modal(`<h2 id="dialog-title">Сбросить достижения?</h2><p>Альбом, результаты и незавершённые игры будут удалены только на этом устройстве. Начать новую партию можно и без удаления альбома.</p><div class="dialog-actions">${button('close','Оставить','btn secondary')}${button('confirm-reset','Удалить мои достижения','btn primary')}</div>`);return;}
  if(a==='confirm-reset'){store=empty();practice=null;view='home';albumPage=0;dialog.close();render(true);return;}
  if(a==='answer')return answer(Number(b.dataset.id));
  if(a==='close'){dialog.close();return;}
  if(a==='menu'){modal(`<h2 id="dialog-title">Меню путешествия</h2><div class="menu-actions">${button('rules','Как играть','btn secondary')}${practice?button('practice-back','К итогам маршрута','btn secondary'):button('new','Начать новый маршрут','btn secondary')}${button('close','Вернуться к игре','btn primary')}</div>`);return;}
  if(a==='rules'){if(dialog.open)dialog.close();modal(`<h2 id="dialog-title">Ваше маленькое путешествие</h2><ul><li>Выберите Россию или мир. Сначала — пять уровней по десять вопросов. После 50 мест можно продолжить без ограничения длины маршрута. В свободном путешествии новые места идут без повторов до конца игровой подборки, затем начинается новый круг.</li><li>На каждом новом уровне места становятся менее известными.</li><li>В России и мире у вас пять попыток на уровень. При повторе уровня фотографии меняются. Ошибка забирает одну, верный ответ открывает историю места.</li><li>Нажмите на фотографию или значок лупы справа сверху, чтобы открыть снимок целиком.</li><li>Альбом, результаты и партии сохраняются в этом браузере. При входе открывается главная: можно продолжить игру или начать заново, сохранив альбом. Для общего устройства удалите достижения кнопкой в альбоме. Если сохранение запрещено браузером, данные доступны только до закрытия страницы.</li><li>«Повторить ошибки» — отдельное упражнение без расходования попыток и изменения результата основной партии. В коллекциях отдельно считаются открытые места и угаданные с первого раза.</li></ul><p>На клавиатуре отвечайте цифрами 1, 2, 3. Чтобы увеличить фото, выберите его клавишей Tab и нажмите Enter. Escape закрывает снимок.</p>${button('close','Отлично, поехали','btn primary')}`);return;}
  if(a==='photo'){const p=byId[b.dataset.id];if(!p)return;const known=view==='album'||g?.phase==='reveal';modal(`<h2 id="dialog-title">${known?esc(p.name):'Рассмотрите детали'}</h2><div class="full-image"><img src="${src(p.id,'large')}" decoding="async" alt="${known?esc(p.name):'Фотография загадки'}"></div>${known?`<p><b>${esc(p.location)}</b> · ${esc(p.description)}</p>`:''}`,'full-photo');return;}
  if(a==='new'){if(dialog.open)dialog.close();if(g&&g.phase!=='finished'){modal(`<h2 id="dialog-title">Отправиться другим маршрутом?</h2><p>Текущая партия «${modeName()}» начнётся заново с новым набором мест. Альбом открытий сохранится.</p><div class="dialog-actions">${button('close','Остаться','btn secondary')}${button('confirm-new','Новый маршрут','btn primary')}</div>`);return;}newGame();view='game';}
  if(a==='confirm-new'){newGame();view='game';dialog.close();}
  if(a==='mode'){store.mode=b.dataset.mode==='world'?'world':'russia';}
  if(a==='home'){practice=null;view='home';}
  if(a==='album'){view='album';albumCollection=store.mode;albumPage=0;}
  if(a==='album-prev')albumPage--;
  if(a==='album-next')albumPage++;
  if(a==='play'){if(!g)newGame();view='game';}
  if(a==='endless'&&g?.phase==='finished'){extendJourney();view='game';}
  if(a==='continue'&&g?.phase==='checkpoint'){if(g.free)extendJourney();else{g.phase='question';g.results=[];}}
  if(a==='retry'&&g?.phase==='gameover')retryLevel();
  if(a==='next'&&g?.phase==='reveal'){if(g.practice){g.index++;g.choices=[];g.wrong=[];g.phase=g.index===g.route.length?'finished':'question';render(true);return;}if(g.free)g.total++;g.index++;g.choices=[];g.wrong=[];g.phase='question';if(g.index===10){rememberBest(g);g.lastResults=[...g.results];g.level++;g.index=0;g.lives=5;g.phase=!g.free&&g.level===5?'finished':'checkpoint';}}
  render(!['mode','album-prev','album-next'].includes(a));
 }
 [app,dialog].forEach(el=>el.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(b&&!b.disabled)action(b.dataset.action,b);}));
 function fitPhotos(){app.querySelectorAll('.photo-viewport>img').forEach(img=>{const fit=()=>{const r=img.parentElement.getBoundingClientRect();if(!img.naturalWidth||!r.height)return;const a=r.width/r.height,b=img.naturalWidth/img.naturalHeight;img.style.objectFit=byId[img.parentElement.dataset.photo]?.fit==='contain'||b<.9?'contain':'cover';img.parentElement.classList.add('loaded');};img.onerror=()=>{img.parentElement.classList.add('load-failed');img.parentElement.setAttribute('aria-label','Фото не загрузилось. Нажмите, чтобы открыть крупную версию');};if(img.complete)fit();else img.onload=fit;});}
 document.addEventListener('keydown',e=>{if(dialog.open)return;if(view==='game'&&game().phase==='question'&&['1','2','3'].includes(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat){e.preventDefault();answer(game().choices[Number(e.key)-1]);}});
 let resizeTimer;window.addEventListener('resize',()=>{fitPhotos();if(view==='album'){clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>render(),120);}});
 render();
})();
