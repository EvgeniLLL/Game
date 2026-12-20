'use strict';

/* ТРИБУНА — автономный футбольный менеджер на чистом JavaScript. */
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const SAVE_KEY = 'tribuna-career-v1';
  const FORMATIONS = {
    '4-3-3': ['GK','LB','CB','CB','RB','CM','CM','CM','LW','ST','RW'],
    '4-4-2': ['GK','LB','CB','CB','RB','LM','CM','CM','RM','ST','ST'],
    '4-2-3-1': ['GK','LB','CB','CB','RB','CDM','CDM','LM','CAM','RM','ST'],
    '3-5-2': ['GK','CB','CB','CB','LM','CM','CM','RM','CAM','ST','ST'],
  };
  const POS_RU = {GK:'ВР',LB:'ЛЗ',CB:'ЦЗ',RB:'ПЗ',CDM:'ОП',CM:'ЦП',LM:'ЛП',RM:'ПП',CAM:'ЦАП',LW:'ЛН',RW:'ПН',ST:'ЦН'};
  const GROUP = {GK:'GK',LB:'DEF',CB:'DEF',RB:'DEF',CDM:'MID',CM:'MID',LM:'MID',RM:'MID',CAM:'MID',LW:'FWD',RW:'FWD',ST:'FWD'};
  const TACTICS = {
    mentality: {label:'Менталитет', options:['Оборона','Баланс','Атака']},
    press: {label:'Прессинг', options:['Низкий','Средний','Высокий']},
    tempo: {label:'Темп', options:['Медленный','Средний','Быстрый']},
  };
  const CLUBS = ['Северные Волки','Нева','Зелёный Маяк','Балтика','Стальные Лисы','Городские','Метеор','Восход','Ладога','Соколы'];
  const OPPONENTS = ['Атлетик Портовый','ФК Рассвет','Красные Медведи','Олимп','Волжане','Заря','Полярная Звезда','Спартак-Сити','Молния','Смена'];
  const FIRST = ['Артём','Илья','Матвей','Александр','Максим','Даниил','Михаил','Егор','Роман','Кирилл','Никита','Лев','Тимур','Иван','Марк','Денис','Сергей','Антон','Ярослав','Давид','Андрей','Павел','Руслан','Олег'];
  const LAST = ['Соколов','Морозов','Кузнецов','Попов','Волков','Лебедев','Орлов','Фёдоров','Белов','Громов','Зайцев','Ковалёв','Мельников','Ершов','Новиков','Титов','Смирнов','Романов','Крылов','Жуков','Зуев','Петров','Быков','Тарасов'];
  const COLORS = ['#8ed65b','#5b9cf4','#e6ad4e','#db6e73','#a87be6','#4cc9a0','#e2874e','#54b6c5'];
  const rnd = (min,max) => Math.floor(Math.random()*(max-min+1))+min;
  const choose = list => list[Math.floor(Math.random()*list.length)];
  const clamp = (x,min,max) => Math.max(min,Math.min(max,x));
  const escapeHTML = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const state = {club:null,opponent:null,formation:'4-3-3',lineup:[],tactics:{mentality:1,press:1,tempo:1},match:null,timer:null,speed:1,pickerSlot:null,toastTimer:null};

  function makePlayer(pos,level=65){
    const overall=clamp(rnd(level-9,level+8),45,88);
    const player={id:Math.random().toString(36).slice(2,10),name:`${choose(FIRST)} ${choose(LAST)}`,pos,age:rnd(18,34),overall,stamina:100,goals:0,assists:0,rating:6.0,played:false};
    player.shooting=clamp(overall+(GROUP[pos]==='FWD'?rnd(1,9):rnd(-13,4)),35,94);
    player.defending=clamp(overall+(GROUP[pos]==='DEF'?rnd(1,8):rnd(-14,4)),30,94);
    player.passing=clamp(overall+rnd(-7,7),35,94);
    return player;
  }
  function makeClub(name=choose(CLUBS),level=rnd(62,78)){
    const positions=['GK','GK','LB','LB','CB','CB','CB','RB','RB','CDM','CM','CM','CM','CAM','LM','RM','LW','RW','ST','ST'];
    return {name,color:choose(COLORS),level,record:{w:0,d:0,l:0},squad:positions.map(pos=>makePlayer(pos,level))};
  }
  function rating(p,slot){
    if(!p)return 0;
    if(p.pos===slot)return p.overall;
    if(GROUP[p.pos]===GROUP[slot])return p.overall-4;
    return p.overall-12;
  }
  function autoPick(squad,formation){
    const pool=[...squad], slots=FORMATIONS[formation];
    return slots.map(slot=>{
      pool.sort((a,b)=>rating(b,slot)-rating(a,slot));
      return pool.shift()||null;
    });
  }
  function getBench(){return state.club.squad.filter(p=>!state.lineup.includes(p));}
  function validLineup(){return state.lineup.length===11&&state.lineup.every(Boolean)&&new Set(state.lineup).size===11&&GROUP[state.lineup[0]?.pos]==='GK';}
  function safeSave(){
    try{
      localStorage.setItem(SAVE_KEY,JSON.stringify({club:state.club,formation:state.formation,tactics:state.tactics}));
      $('#save-note').textContent='Автосохранение включено';
    }catch(_){$('#save-note').textContent='Сохранение недоступно в этом режиме';}
  }
  function loadCareer(){
    try{
      const data=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
      if(data?.club?.squad?.length>=11){
        state.club=data.club;state.formation=FORMATIONS[data.formation]?data.formation:'4-3-3';
        state.tactics={...state.tactics,...data.tactics};
        state.club.record={w:0,d:0,l:0,...state.club.record};
        state.lineup=autoPick(state.club.squad,state.formation);
        return true;
      }
    }catch(_){}
    return false;
  }
  function createCareer(){
    state.club=makeClub();state.formation='4-3-3';state.tactics={mentality:1,press:1,tempo:1};
    state.lineup=autoPick(state.club.squad,state.formation);state.opponent=makeOpponent();safeSave();
  }
  function makeOpponent(){
    const level=clamp(state.club.level+rnd(-8,8),54,86);
    const club=makeClub(choose(OPPONENTS),level);
    return {...club,formation:choose(Object.keys(FORMATIONS)),tactics:{mentality:rnd(0,2),press:rnd(0,2),tempo:rnd(0,2)}};
  }
  function showScreen(id){
    $$('.screen').forEach(el=>el.classList.toggle('active',el.id===id));
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function showToast(message){
    const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.remove('show'),2200);
  }
  function optionMarkup(options,value){return options.map((text,i)=>`<option value="${i}" ${Number(value)===i?'selected':''}>${text}</option>`).join('');}
  function renderTactics(target,values,live=false){
    $(target).innerHTML=Object.entries(TACTICS).map(([key,t])=>`<div class="tactic-row"><label for="${live?'live-':''}${key}">${t.label}</label><select class="select" id="${live?'live-':''}${key}" data-tactic="${key}">${optionMarkup(t.options,values[key])}</select></div>`).join('');
  }
  function renderTeam(){
    if(!state.opponent)state.opponent=makeOpponent();
    const club=state.club;
    $('#club-name').textContent=club.name;$('#club-meta').textContent=`Рейтинг клуба ${club.level} · Сезон 1`;
    $('#club-crest').textContent=club.name.split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase();$('#club-crest').style.setProperty('--club',club.color);
    $('#record-w').textContent=club.record.w;$('#record-d').textContent=club.record.d;$('#record-l').textContent=club.record.l;
    $('#formation').innerHTML=Object.keys(FORMATIONS).map(f=>`<option ${f===state.formation?'selected':''}>${f}</option>`).join('');
    $('#lineup-summary').textContent=`${club.name} · ${state.formation} · ${validLineup()?'состав готов':'нужно выбрать 11 игроков'}`;
    $('#lineup-pitch').innerHTML=state.lineup.map((p,i)=>{
      const slot=FORMATIONS[state.formation][i],coords=slotCoords(state.formation,i);
      return `<button type="button" class="player-token ${p?'':'empty'}" style="grid-column:${coords.col};grid-row:${coords.row}" data-slot="${i}" title="Нажми, чтобы выбрать игрока"><span class="shirt"></span><span class="pos">${POS_RU[slot]}</span><span class="pname">${p?escapeHTML(lastName(p.name)):'Выбрать'}</span></button>`;
    }).join('');
    const bench=getBench();$('#bench-count').textContent=`(${bench.length})`;
    $('#bench').innerHTML=bench.map(p=>`<button type="button" class="bench-player" data-bench-player="${p.id}" title="Нажми, чтобы назначить на первую подходящую позицию"><b>${p.overall}</b>${escapeHTML(lastName(p.name))} <small>${POS_RU[p.pos]}</small></button>`).join('');
    $('#squad-count').textContent=`${club.squad.length} игроков`;
    $('#squad-table').innerHTML=`<table class="squad-table"><thead><tr><th>Игрок</th><th>Поз.</th><th>Возр.</th><th>Рейт.</th></tr></thead><tbody>${[...club.squad].sort((a,b)=>b.overall-a.overall).map(p=>`<tr><td>${escapeHTML(p.name)} ${state.lineup.includes(p)?'<span style="color:var(--green)">●</span>':''}</td><td><span class="position-tag">${POS_RU[p.pos]}</span></td><td>${p.age}</td><td class="rating">${p.overall}</td></tr>`).join('')}</tbody></table>`;
    renderTactics('#team-tactics',state.tactics);
    const opp=state.opponent;$('#opp-name').textContent=opp.name;$('#opp-meta').textContent=`${opp.formation} · сила ${opp.level}`;$('#opp-rating').textContent=opp.level;$('#opp-badge').textContent=opp.name.split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase();
    $('#start-match').disabled=!validLineup();$('#start-hint').textContent=validLineup()?'Состав готов. Удачи на поле!':'Для начала матча выбери вратаря и ещё 10 игроков.';
  }
  function lastName(name){return name.trim().split(/\s+/).at(-1);}
  function slotCoords(formation,index){
    const slots=FORMATIONS[formation],pos=slots[index];
    const col=pos==='GK'?1:pos==='DEF'?2:pos==='MID'?3:4;
    const groupSlots=slots.map((p,i)=>GROUP[p]===GROUP[pos]?i:-1).filter(i=>i>=0);
    const rank=groupSlots.indexOf(index),count=groupSlots.length;
    const rows=count===1?[3]:count===2?[2,4]:count===3?[1,3,5]:count===4?[1,2,4,5]:count===5?[1,2,3,4,5]:groupSlots.map((_,i)=>1+Math.round(i*4/(count-1)));
    let row=rows[rank]||3;
    // Wingers and fullbacks are naturally wider in their lines.
    if(['LB','LM','LW'].includes(pos))row=1;
    if(['RB','RM','RW'].includes(pos))row=5;
    if(pos==='GK')row=3;
    return {col,row};
  }
  function pickPlayer(slot){
    state.pickerSlot=slot;const wanted=FORMATIONS[state.formation][slot];
    $('#picker-title').textContent=`Игрок на позицию ${POS_RU[wanted]}`;
    $('#picker-description').textContent='Выбери футболиста. Игрок, уже стоящий на другой позиции, поменяется с текущим.';
    const options=state.club.squad.filter(p=>GROUP[p.pos]===(GROUP[wanted])||p.pos===wanted).sort((a,b)=>rating(b,wanted)-rating(a,wanted));
    $('#picker-options').innerHTML=options.map(p=>`<button type="button" class="pick-option" data-pick="${p.id}" style="width:100%;display:flex;justify-content:space-between;padding:11px 12px;margin-top:7px;border:1px solid #ffffff17;border-radius:10px;background:#ffffff08;text-align:left;cursor:pointer"><span>${escapeHTML(p.name)} <small style="color:var(--muted)">${POS_RU[p.pos]}${state.lineup.includes(p)?' · в составе':''}</small></span><b style="color:var(--green)">${rating(p,wanted)}</b></button>`).join('')||'<p class="subtle">Нет подходящих игроков.</p>';
    $('#picker-modal').classList.add('open');
  }
  function assignPlayer(slot,player){
    const current=state.lineup[slot],oldSlot=state.lineup.indexOf(player);
    if(oldSlot>=0)state.lineup[oldSlot]=current||null;
    state.lineup[slot]=player;$('#picker-modal').classList.remove('open');renderTeam();safeSave();
  }
  function setFormation(formation){
    const oldSlots=FORMATIONS[state.formation],oldLineup=state.lineup,used=new Set();
    state.lineup=FORMATIONS[formation].map(pos=>{
      let best=-1,bestScore=-Infinity;
      oldLineup.forEach((p,i)=>{if(p&&!used.has(p)){const score=(p.pos===pos?100:GROUP[p.pos]===GROUP[pos]?50:0)+rating(p,pos);if(score>bestScore){best=i;bestScore=score;}}});
      if(best<0)return null;const p=oldLineup[best];used.add(p);return p;
    });
    state.formation=formation;renderTeam();safeSave();
  }
  function newMatchState(){
    state.match={minute:0,half:1,score:{H:0,A:0},stats:{H:{shots:0,on:0,xg:0,fouls:0,corners:0},A:{shots:0,on:0,xg:0,fouls:0,corners:0}},possession:{H:0,A:0},events:[],subs:0,paused:false,over:false,home:{lineup:[...state.lineup],formation:state.formation,tactics:{...state.tactics}},away:{lineup:autoPick(state.opponent.squad,state.opponent.formation),formation:state.opponent.formation,tactics:{...state.opponent.tactics}}};
    state.club.squad.forEach(p=>{p.stamina=100;p.goals=0;p.assists=0;p.rating=6;p.played=state.lineup.includes(p)});
    state.opponent.squad.forEach(p=>{p.stamina=100;p.goals=0;p.assists=0;p.rating=6;p.played=state.match.away.lineup.includes(p)});
    state.match.events.push({minute:0,text:`Стартовый свисток! ${state.club.name} принимает ${state.opponent.name}.`,type:'info'});
  }
  function startMatch(){
    if(!validLineup())return;
    newMatchState();state.speed=1;$('#speed-match').dataset.speed='1';$('#speed-match').textContent='Скорость 1×';
    $('#match-home-name').textContent=state.club.name;$('#match-away-name').textContent=state.opponent.name;
    $('#live-formation').innerHTML=Object.keys(FORMATIONS).map(f=>`<option ${f===state.formation?'selected':''}>${f}</option>`).join('');
    renderTactics('#live-tactics',state.match.home.tactics,true);renderMatch();showScreen('match-screen');
    state.timer=setInterval(tick,1050);
  }
  function addEvent(text,type='info'){
    state.match.events.unshift({minute:state.match.minute,text,type});
    if(state.match.events.length>80)state.match.events.pop();
  }
  function possessionFor(team){
    const home=state.match.home,away=state.match.away;
    const midRating=t=>t.lineup.reduce((sum,p)=>sum+(p?rating(p,p.pos):0),0)/Math.max(1,t.lineup.length);
    let chance=.5+(midRating(home)-midRating(away))*.004+(home.tactics.mentality-away.tactics.mentality)*.025;
    chance=clamp(chance,.35,.65);return Math.random()<(team==='H'?chance:1-chance);
  }
  function tick(){
    const m=state.match;if(!m||m.over||m.paused)return;
    m.minute++;
    const homeHas=possessionFor('H'),side=homeHas?'H':'A',attack=homeHas?m.home:m.away,defend=homeHas?m.away:m.home;
    m.possession[side]++;
    [m.home,m.away].forEach(tm=>tm.lineup.forEach(p=>{if(p)p.stamina=clamp(p.stamina-(.13+(tm.tactics.press*.045)+(tm.tactics.tempo*.035)),35,100);}));
    const attAvg=attack.lineup.filter(Boolean).reduce((n,p)=>n+rating(p,p.pos),0)/Math.max(1,attack.lineup.filter(Boolean).length);
    const defAvg=defend.lineup.filter(Boolean).reduce((n,p)=>n+rating(p,p.pos),0)/Math.max(1,defend.lineup.filter(Boolean).length);
    const chance=.18+(attack.tactics.tempo*.025)+(attack.tactics.mentality*.025)+(attAvg-defAvg)*.001;
    if(Math.random()<chance)resolveShot(side,attack,defend);
    else if(Math.random()<.035)addEvent(`${side==='H'?state.club.name:state.opponent.name} разыгрывает мяч в центре поля.`);
    if(Math.random()<.012){m.stats[side].fouls++;if(Math.random()<.2)addEvent('Арбитр фиксирует фол в центре поля.','card');}
    if(m.minute===45&&m.half===1){m.half=2;m.paused=true;clearInterval(state.timer);state.timer=null;state.club.squad.forEach(p=>{if(p.played)p.stamina=clamp(p.stamina+10,0,100)});$('#halftime-score').textContent=`${m.score.H} : ${m.score.A}`;$('#halftime-text').textContent=`${state.club.name} · ${m.events.filter(e=>e.type==='goal').length} гол(ов) в первом тайме`;$('#halftime-modal').classList.add('open');}
    if(m.minute>=90){renderMatch();finishMatch();return;}
    renderMatch();
  }
  function resolveShot(side,attack,defend){
    const stats=state.match.stats[side];stats.shots++;
    const shooters=attack.lineup.filter(p=>p&&GROUP[p.pos]==='FWD');const shooter=choose(shooters.length?shooters:attack.lineup.filter(Boolean));
    if(!shooter)return;
    const shotQuality=clamp(.29+(shooter.shooting-65)*.006+(attack.tactics.mentality-1)*.025, .12,.58);
    if(Math.random()<.62){stats.on++;const xg=shotQuality;stats.xg+=xg;
      if(Math.random()<xg){state.match.score[side]++;shooter.goals++;shooter.rating+=.75;addEvent(`⚽ ГОЛ! ${shooter.name} отправляет мяч в сетку. Счёт ${state.match.score.H}:${state.match.score.A}.`,'goal');}
      else{shooter.rating+=.08;addEvent(`${shooter.name} бьёт в створ — вратарь спасает команду!`,'chance');}
    }else{stats.xg+=.04;addEvent(`${shooter.name} пробил мимо ворот.`);}
    if(Math.random()<.12)stats.corners++;
  }
  function renderMatch(){
    const m=state.match;if(!m)return;
    $('#score').textContent=`${m.score.H} : ${m.score.A}`;$('#clock').textContent=`${m.minute}′ · ${m.minute<45?'1-й тайм':'2-й тайм'}`;
    const homePlayers=m.home.lineup.map((p,i)=>{const pos=FORMATIONS[m.home.formation][i],coord=slotCoords(m.home.formation,i);return `<div class="player-token" style="grid-column:${coord.col};grid-row:${coord.row}"><span class="shirt"></span><span class="pos">${POS_RU[pos]}</span><span class="pname">${escapeHTML(lastName(p?.name||'—'))}</span></div>`}).join('');
    const awayPlayers=m.away.lineup.map((p,i)=>{const pos=FORMATIONS[m.away.formation][i],coord=slotCoords(m.away.formation,i);return `<div class="player-token away-token" style="grid-column:${9-coord.col};grid-row:${coord.row}"><span class="shirt"></span><span class="pos">${POS_RU[pos]}</span><span class="pname">${escapeHTML(lastName(p?.name||'—'))}</span></div>`}).join('');
    $('#match-pitch').innerHTML=homePlayers+awayPlayers;
    $('#event-count').textContent=`${m.events.length} событий`;
    $('#commentary').innerHTML=m.events.map(e=>`<div class="event ${e.type}"><span class="event-min">${e.minute===0?'СТАРТ':`${e.minute}′`}</span><span>${escapeHTML(e.text)}</span></div>`).join('');
    $('#commentary').scrollTop=0;
    const homePct=Math.round(m.possession.H/Math.max(1,m.minute)*100),awayPct=100-homePct;
    const statPairs=[['Владение',`${homePct}%`,`${awayPct}%`,homePct],['Удары',m.stats.H.shots,m.stats.A.shots,pct(m.stats.H.shots,m.stats.A.shots)],['В створ',m.stats.H.on,m.stats.A.on,pct(m.stats.H.on,m.stats.A.on)],['Угловые',m.stats.H.corners,m.stats.A.corners,pct(m.stats.H.corners,m.stats.A.corners)]];
    $('#match-stats').innerHTML=statPairs.map(([label,h,a,p])=>`<div><div class="statline-wrap"><b>${h}</b><span class="subtle">${label}</span><b style="text-align:right">${a}</b></div><div class="bar"><div class="bar-home" style="width:${p}%"></div><div class="bar-away" style="width:${100-p}%"></div></div></div>`).join('')+`<div class="metric"><span>Ожидаемые голы (xG)</span><b>${m.stats.H.xg.toFixed(1)} : ${m.stats.A.xg.toFixed(1)}</b></div>`;
    $('#subs-left').textContent=`${5-m.subs} осталось`;
    const on=m.home.lineup.filter(Boolean),bench=state.club.squad.filter(p=>!on.includes(p));
    $('#sub-out').innerHTML=on.map(p=>`<option value="${p.id}">${escapeHTML(p.name)} · ${POS_RU[p.pos]}</option>`).join('');
    $('#sub-in').innerHTML=bench.map(p=>`<option value="${p.id}">${escapeHTML(p.name)} · ${POS_RU[p.pos]}</option>`).join('');
    $('#make-sub').disabled=m.subs>=5||!bench.length;
  }
  function pct(a,b){return a+b?Math.round(a/(a+b)*100):50;}
  function makeSub(){
    const m=state.match;if(!m||m.subs>=5)return showToast('Лимит замен — пять.');
    const out=state.club.squad.find(p=>p.id===$('#sub-out').value),incoming=state.club.squad.find(p=>p.id===$('#sub-in').value);
    if(!out||!incoming||!m.home.lineup.includes(out))return showToast('Выбери игроков для замены.');
    const index=m.home.lineup.indexOf(out);m.home.lineup[index]=incoming;incoming.played=true;incoming.stamina=100;m.subs++;
    addEvent(`🔁 Замена: ${incoming.name} выходит вместо ${out.name}.`,'sub');renderMatch();
  }
  function finishMatch(){
    const m=state.match;if(!m||m.over)return;
    m.over=true;clearInterval(state.timer);state.timer=null;$('#halftime-modal').classList.remove('open');
    const h=m.score.H,a=m.score.A;
    if(h>a)state.club.record.w++;else if(h===a)state.club.record.d++;else state.club.record.l++;
    state.club.squad.filter(p=>p.played).forEach(p=>{p.stamina=clamp(p.stamina,40,100)});
    safeSave();renderResult();showScreen('result-screen');
  }
  function renderResult(){
    const m=state.match,h=m.score.H,a=m.score.A;
    $('#result-title').textContent=h>a?'Победа! Отличная работа.':h<a?'Сегодня не получилось.':'Боевая ничья.';
    $('#result-score').textContent=`${h} : ${a}`;$('#result-teams').textContent=`${state.club.name} — ${state.opponent.name}`;
    const possH=Math.round(m.possession.H/Math.max(1,m.minute)*100);
    const rows=[['Владение',`${possH}%`,`${100-possH}%`],['Удары',m.stats.H.shots,m.stats.A.shots],['В створ',m.stats.H.on,m.stats.A.on],['Ожидаемые голы',m.stats.H.xg.toFixed(2),m.stats.A.xg.toFixed(2)],['Угловые',m.stats.H.corners,m.stats.A.corners],['Фолы',m.stats.H.fouls,m.stats.A.fouls]];
    $('#result-stats').innerHTML=rows.map(r=>`<div class="result-line"><b>${r[1]}</b><span>${r[0]}</span><b>${r[2]}</b></div>`).join('');
    const stars=state.club.squad.filter(p=>p.played).sort((x,y)=>y.rating-x.rating).slice(0,5);
    $('#result-players').innerHTML=stars.map((p,i)=>`<div class="result-line"><b>${i===0?'★ ':''}${escapeHTML(p.name)}</b><span>${POS_RU[p.pos]}</span><b class="rating">${p.rating.toFixed(1)}</b></div>`).join('');
  }
  function resetCareer(){
    if(!window.confirm('Начать новую карьеру? Текущий клуб и результаты будут удалены.'))return;
    clearInterval(state.timer);state.timer=null;localStorage.removeItem(SAVE_KEY);createCareer();renderTeam();showScreen('team-screen');showToast('Новая карьера началась.');
  }
  function bindEvents(){
    $('#formation').addEventListener('change',e=>setFormation(e.target.value));
    $('#auto-lineup').addEventListener('click',()=>{state.lineup=autoPick(state.club.squad,state.formation);renderTeam();safeSave();showToast('Выставлен сильнейший состав.');});
    $('#lineup-pitch').addEventListener('click',e=>{const button=e.target.closest('[data-slot]');if(button)pickPlayer(Number(button.dataset.slot));});
    $('#bench').addEventListener('click',e=>{const button=e.target.closest('[data-bench-player]');if(!button)return;const p=state.club.squad.find(x=>x.id===button.dataset.benchPlayer);const idx=state.lineup.findIndex((x,i)=>!x&&GROUP[FORMATIONS[state.formation][i]]===GROUP[p.pos]);if(idx>=0)assignPlayer(idx,p);else showToast('В составе нет свободной подходящей позиции.');});
    $('#picker-options').addEventListener('click',e=>{const button=e.target.closest('[data-pick]');if(!button)return;const p=state.club.squad.find(x=>x.id===button.dataset.pick);if(p)assignPlayer(state.pickerSlot,p);});
    $('#picker-cancel').addEventListener('click',()=>$('#picker-modal').classList.remove('open'));
    $('#picker-modal').addEventListener('click',e=>{if(e.target.id==='picker-modal')e.currentTarget.classList.remove('open')});
    $('#team-tactics').addEventListener('change',e=>{if(e.target.dataset.tactic){state.tactics[e.target.dataset.tactic]=Number(e.target.value);safeSave();}});
    $('#start-match').addEventListener('click',startMatch);
    $('#new-opponent').addEventListener('click',()=>{state.opponent=makeOpponent();renderTeam();});
    $('#reset-save').addEventListener('click',resetCareer);
    $('#pause-match').addEventListener('click',()=>{const m=state.match;if(!m||m.over)return;m.paused=!m.paused;$('#pause-match').textContent=m.paused?'Продолжить':'Пауза';if(m.paused){clearInterval(state.timer);state.timer=null;}else state.timer=setInterval(tick,1050/state.speed);});
    $('#speed-match').addEventListener('click',()=>{state.speed=state.speed===1?2:state.speed===2?4:1;$('#speed-match').textContent=`Скорость ${state.speed}×`;if(state.timer){clearInterval(state.timer);state.timer=setInterval(tick,1050/state.speed);}});
    $('#end-match').addEventListener('click',()=>{if(state.match&&!state.match.over&&confirm('Завершить матч сейчас? Текущий счёт будет сохранён.'))finishMatch();});
    $('#second-half').addEventListener('click',()=>{$('#halftime-modal').classList.remove('open');state.match.paused=false;state.timer=setInterval(tick,1050/state.speed);$('#pause-match').textContent='Пауза';});
    $('#halftime-end').addEventListener('click',finishMatch);
    $('#make-sub').addEventListener('click',makeSub);
    $('#live-tactics').addEventListener('change',e=>{const key=e.target.dataset.tactic;if(key){state.match.home.tactics[key]=Number(e.target.value);addEvent(`Тактическая установка изменена: ${TACTICS[key].label.toLowerCase()} — ${TACTICS[key].options[e.target.value]}.`);renderMatch();}});
    $('#live-formation').addEventListener('change',e=>{
      const m=state.match,formation=e.target.value;if(!m||!FORMATIONS[formation])return;
      const old=m.home.lineup,used=new Set();m.home.lineup=FORMATIONS[formation].map(pos=>{let p=old.filter(x=>x&&!used.has(x)).sort((a,b)=>rating(b,pos)-rating(a,pos))[0];if(p)used.add(p);return p||null;});
      state.lineup=[...m.home.lineup];m.home.formation=formation;state.formation=formation;addEvent(`Команда перестроилась на схему ${formation}.`);renderMatch();
    });
    $('#next-match').addEventListener('click',()=>{state.lineup=autoPick(state.club.squad,state.formation);state.opponent=makeOpponent();renderTeam();showScreen('team-screen');});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('#picker-modal').classList.remove('open');}});
  }
  function init(){
    if(!loadCareer())createCareer();if(!state.opponent)state.opponent=makeOpponent();
    Object.keys(FORMATIONS).forEach(f=>$('#formation').insertAdjacentHTML('beforeend',`<option>${f}</option>`));
    bindEvents();renderTeam();
  }
  init();
})();
