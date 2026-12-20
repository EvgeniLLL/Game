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
    mentality: {label:'Менталитет', options:['Глубокая оборона','Осторожный','Сбалансированный','Атакующий','Все в атаку']},
    press: {label:'Прессинг', options:['Низкий блок','Средний блок','Высокий прессинг']},
    tempo: {label:'Темп игры', options:['Медленный','Стандартный','Быстрый']},
    passing: {label:'Розыгрыш мяча', options:['Короткий пас','Смешанный','Вертикально','Длинные передачи']},
    width: {label:'Ширина атаки', options:['Узко','Стандарт','Широко']},
    line: {label:'Линия обороны', options:['Низкая','Стандарт','Высокая']},
    counter: {label:'Переход в атаку', options:['Сохранять мяч','Контратаковать']},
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
  const DEFAULT_TACTICS={mentality:2,press:1,tempo:1,passing:1,width:1,line:1,counter:0};
  const state = {club:null,opponent:null,formation:'4-3-3',lineup:[],tactics:{...DEFAULT_TACTICS},match:null,timer:null,speed:1,pickerSlot:null,toastTimer:null};

  function makePlayer(pos,level=65){
    const overall=clamp(rnd(level-9,level+8),45,88),group=GROUP[pos];
    const attr=(bias=0,spread=12)=>clamp(overall+bias+rnd(-spread,spread),25,96);
    return {
      id:Math.random().toString(36).slice(2,10),name:`${choose(FIRST)} ${choose(LAST)}`,pos,age:rnd(18,34),overall,
      stamina:100,goals:0,assists:0,rating:6.0,played:false,yellows:0,sentOff:false,injured:false,
      shooting:attr(group==='FWD'?10:group==='MID'?0:-16),finishing:attr(group==='FWD'?13:group==='MID'?-3:-18),
      passing:attr(group==='MID'?9:group==='DEF'?1:-5),vision:attr(group==='MID'?10:group==='FWD'?3:-8),
      dribbling:attr(group==='FWD'?9:group==='MID'?5:-10),defending:attr(group==='DEF'?12:group==='MID'?0:-17),
      tackling:attr(group==='DEF'?13:group==='MID'?2:-18),pace:attr(group==='FWD'?7:group==='DEF'?0:-4),
      strength:attr(group==='DEF'?7:group==='MID'?1:-5),aerial:attr(group==='DEF'?9:pos==='ST'?5:-10),
      goalkeeping:group==='GK'?attr(20):attr(-35,8),
    };
  }
  function makeClub(name=choose(CLUBS),level=rnd(62,78)){
    const positions=['GK','GK','LB','LB','CB','CB','CB','RB','RB','CDM','CM','CM','CM','CAM','LM','RM','LW','RW','ST','ST'];
    return {name,color:choose(COLORS),level,record:{w:0,d:0,l:0},squad:positions.map(pos=>makePlayer(pos,level))};
  }
  function rating(p,slot){
    if(!p)return 0;
    if(p.pos===slot)return p.overall;
    if(GROUP[p.pos]==='GK'||GROUP[slot]==='GK')return p.overall-35;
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
  function getBench(){return state.club.squad.filter(p=>!state.lineup.includes(p)&&!p.sentOff);}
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
        state.club=data.club;state.club.squad=state.club.squad.map(p=>({...makePlayer(p.pos,state.club.level||65),...p}));state.formation=FORMATIONS[data.formation]?data.formation:'4-3-3';
        state.tactics={...DEFAULT_TACTICS,...data.tactics};
        state.club.record={w:0,d:0,l:0,...state.club.record};
        state.lineup=autoPick(state.club.squad,state.formation);
        return true;
      }
    }catch(_){}
    return false;
  }
  function createCareer(){
    state.club=makeClub();state.formation='4-3-3';state.tactics={...DEFAULT_TACTICS};
    state.lineup=autoPick(state.club.squad,state.formation);state.opponent=makeOpponent();safeSave();
  }
  function makeOpponent(){
    const level=clamp(state.club.level+rnd(-8,8),54,86);
    const club=makeClub(choose(OPPONENTS),level);
    return {...club,formation:choose(Object.keys(FORMATIONS)),tactics:{mentality:rnd(1,3),press:rnd(0,2),tempo:rnd(0,2),passing:rnd(0,3),width:rnd(0,2),line:rnd(0,2),counter:rnd(0,1)}};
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
    $('#squad-table').innerHTML=`<table class="squad-table"><thead><tr><th>Игрок</th><th>Поз.</th><th>Возраст</th><th>ОЦ</th><th>Зав./ВР</th><th>Пас</th><th>Отбор/ВР</th><th>Скорость</th></tr></thead><tbody>${[...club.squad].sort((a,b)=>b.overall-a.overall).map(p=>`<tr><td>${escapeHTML(p.name)} ${state.lineup.includes(p)?'<span style="color:var(--green)">●</span>':''}</td><td><span class="position-tag">${POS_RU[p.pos]}</span></td><td>${p.age}</td><td class="rating">${p.overall}</td><td class="skill">${p.pos==='GK'?p.goalkeeping:p.finishing}</td><td class="skill">${p.passing}</td><td class="skill">${p.pos==='GK'?p.goalkeeping:p.tackling}</td><td class="skill">${p.pace}</td></tr>`).join('')}</tbody></table>`;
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
  function freshStats(){return {shots:0,on:0,xg:0,fouls:0,corners:0,offsides:0,passes:0,accurate:0,tackles:0,tacklesWon:0,interceptions:0};}
  function newMatchState(){
    const awayLineup=autoPick(state.opponent.squad,state.opponent.formation);
    const home={lineup:[...state.lineup],formation:state.formation,tactics:{...state.tactics},bench:state.club.squad.filter(p=>!state.lineup.includes(p)),redCards:0,subs:0};
    const away={lineup:awayLineup,formation:state.opponent.formation,tactics:{...DEFAULT_TACTICS,...state.opponent.tactics},bench:state.opponent.squad.filter(p=>!awayLineup.includes(p)),redCards:0,subs:0};
    state.match={minute:0,half:1,stoppage1:rnd(1,3),stoppage2:rnd(2,5),halftimeReached:false,score:{H:0,A:0},stats:{H:freshStats(),A:freshStats()},possession:{H:0,A:0},events:[],subs:0,windows:0,windowOpen:false,paused:false,pausedBeforeWindow:false,over:false,phase:'Начальный розыгрыш',possessionSide:'H',lastPasser:null,ball:{x:35,y:50},liveMessage:'Команды выходят на поле',home,away};
    state.club.squad.forEach(p=>resetMatchPlayer(p,home.lineup.includes(p)));
    state.opponent.squad.forEach(p=>resetMatchPlayer(p,away.lineup.includes(p)));
    addEvent(`Стартовый свисток! ${state.club.name} принимает ${state.opponent.name}.`,'info');
  }
  function resetMatchPlayer(p,played){p.stamina=100;p.goals=0;p.assists=0;p.rating=6;p.played=played;p.yellows=0;p.sentOff=false;p.injured=false;p.matchStats={shots:0,on:0,goals:0,assists:0,passes:0,accurate:0,tackles:0,interceptions:0,saves:0,keyPasses:0};}
  function startMatch(){
    if(!validLineup())return;
    newMatchState();state.speed=1;$('#speed-match').dataset.speed='1';$('#speed-match').textContent='Скорость 1×';$('#pause-match').textContent='Пауза';
    $('#match-home-name').textContent=state.club.name;$('#match-away-name').textContent=state.opponent.name;
    $('#live-formation').innerHTML=Object.keys(FORMATIONS).map(f=>`<option ${f===state.formation?'selected':''}>${f}</option>`).join('');
    renderTactics('#live-tactics',state.match.home.tactics,true);renderMatch();showScreen('match-screen');
    state.timer=setInterval(tick,1050);
  }
  function addEvent(text,type='info'){
    const m=state.match;m.events.unshift({minute:m.minute,half:m.half,text,type});
    if(m.events.length>100)m.events.pop();
  }
  function teamFor(side){return side==='H'?state.match.home:state.match.away;}
  function rosterFor(side){return side==='H'?state.club:state.opponent;}
  function teamName(side){return rosterFor(side).name;}
  function activePlayers(team){return team.lineup.filter(p=>p&&!p.sentOff);}
  function averageSkill(team,key,includeKeeper=false){
    const all=team.lineup.map((p,i)=>({p,i})).filter(x=>x.p&&!x.p.sentOff&&x.p.pos!=='GK');
    if(includeKeeper){const keeper=team.lineup[0];if(keeper&&!keeper.sentOff)all.push({p:keeper,i:0});}
    if(!all.length)return 45;
    return all.reduce((sum,{p})=>sum+(p[key]||p.overall)*(.76+.24*(p.stamina||100)/100)*(p.injured?.72:1),0)/all.length;
  }
  function possessionChance(){
    const h=state.match.home,a=state.match.away;
    const diff=(averageSkill(h,'passing')-averageSkill(a,'passing'))*.0025+(averageSkill(h,'vision')-averageSkill(a,'vision'))*.0015;
    const tactical=(h.tactics.press-a.tactics.press)*.014+(h.tactics.mentality-a.tactics.mentality)*.012+(h.tactics.counter-a.tactics.counter)*-.012;
    return clamp(.5+diff+tactical,.34,.66);
  }
  function moveBall(side,zone='mid'){
    const m=state.match,forward=side==='H';
    const zones=zone==='box'?[82,94]:zone==='final'?[66,85]:zone==='middle'?[42,63]:[22,48];
    m.ball.x=forward?rnd(zones[0],zones[1]):100-rnd(zones[0],zones[1]);
    const width=teamFor(side).tactics.width;
    m.ball.y=width===0?rnd(38,62):width===1?rnd(18,82):rnd(7,93);
  }
  function tick(){
    const m=state.match;if(!m||m.over||m.paused)return;
    m.minute++;
    [m.home,m.away].forEach(team=>{
      const drain=.13+team.tactics.press*.075+team.tactics.tempo*.045+(team.tactics.line===2?.025:0);
      activePlayers(team).forEach(p=>p.stamina=clamp(p.stamina-drain-rnd(0,3)/100,34,100));
    });
    m.inFinalThird=false;m.inBox=false;
    const side=Math.random()<possessionChance()?'H':'A';
    m.possession[side]++;m.possessionSide=side;
    resolvePossession(side);
    maybeFoul(side);maybeInjury();
    if((m.minute===60||m.minute===75)&&!m.over)opponentDecision();
    if(m.minute>=45+m.stoppage1&&m.half===1&&!m.halftimeReached){
      m.halftimeReached=true;m.paused=true;clearInterval(state.timer);state.timer=null;
      state.club.squad.forEach(p=>{if(p.played&&!p.sentOff)p.stamina=clamp(p.stamina+7,0,100)});
      $('#halftime-score').textContent=`${m.score.H} : ${m.score.A}`;
      $('#halftime-text').textContent=`Перерыв · ${state.club.name} — ${m.stats.H.shots} ударов, ${Math.round(100*m.possession.H/Math.max(1,m.possession.H+m.possession.A))}% владения. Можно поменять план и состав.`;
      $('#halftime-modal').classList.add('open');renderMatch();return;
    }
    if(m.minute>=90+m.stoppage2&&m.half===2){renderMatch();finishMatch();return;}
    renderMatch();
  }
  function resolvePossession(side){
    const m=state.match,attack=teamFor(side),defend=teamFor(side==='H'?'A':'H'),stat=m.stats[side];
    const attackers=activePlayers(attack).filter(p=>p.pos!=='GK'),defenders=activePlayers(defend).filter(p=>p.pos!=='GK');
    if(!attackers.length||!defenders.length)return;
    const shortPass=attack.tactics.passing===0,direct=attack.tactics.passing>=2;
    const count=clamp(rnd(2,4)+(shortPass?1:0)+(attack.tactics.passing===3?-1:0)+(attack.tactics.counter===1?-1:0),1,6);
    let completed=0,turnover=false,lastPasser=null;
    for(let i=0;i<count;i++){
      const passer=choose(attackers),receiver=choose(attackers.filter(p=>p!==passer).length?attackers.filter(p=>p!==passer):attackers);
      stat.passes++;passer.matchStats.passes++;
      const accuracy=clamp(.77+(passer.passing-65)*.004+(shortPass?.08:0)-(defend.tactics.press*.035)-(attack.tactics.tempo*.025)-(attack.tactics.passing===3?.08:0),.48,.96);
      if(Math.random()>accuracy){
        const tackler=choose(defenders);stat.interceptions++;tackler.matchStats.interceptions++;tackler.rating+=.035;
        if(Math.random()<.42){stat.tackles++;stat.tacklesWon++;tackler.matchStats.tackles++;}
        turnover=true;m.phase='Потеря мяча';m.liveMessage=`${tackler.name} читает передачу — мяч переходит к ${teamName(side==='H'?'A':'H')}`;moveBall(side==='H'?'A':'H','middle');
        if(Math.random()<.48)addEvent(`Перехват ${tackler.name}. ${teamName(side==='H'?'A':'H')} начинает переход в атаку.`,'attack');
        break;
      }
      completed++;stat.accurate++;passer.matchStats.accurate++;passer.rating+=.006;lastPasser=passer;
      if(Math.random()<.12)receiver.rating+=.015;
    }
    if(turnover)return;
    m.lastPasser=lastPasser;
    const entry=clamp(.49+(averageSkill(attack,'vision')-65)*.0035+(averageSkill(attack,'dribbling')-65)*.0015+(averageSkill(attack,'pace')-65)*.001+(attack.tactics.mentality-2)*.035+(direct?.10:0)+(attack.tactics.width===2?.035:0)+(defend.tactics.line===2?.025:0)+(attack.tactics.counter===1?.065:0),.16,.68);
    const beforeEntry=completed/count;
    if(direct&&Math.random()<(.035+(defend.tactics.line===2?.055:0))){stat.offsides++;m.phase='Офсайд';m.liveMessage=`Офсайд у ${teamName(side)}`;addEvent(`Офсайд у ${teamName(side)} — защитная линия соперника сработала.`,'info');return;}
    if(Math.random()>entry*beforeEntry){
      m.phase=completed>=count-1?'Контроль в середине поля':'Розыгрыш сзади';m.liveMessage=`${teamName(side)} контролирует мяч · ${completed}/${count} точных передач`;moveBall(side,'middle');
      if(Math.random()<.08)addEvent(`${teamName(side)} терпеливо разыгрывает мяч через центр.`,'info');
      return;
    }
    m.phase='Атака в последней трети';m.inFinalThird=true;
    const chanceToShoot=clamp(.56+(attack.tactics.mentality-2)*.07+(direct?.07:0)+(attack.tactics.width===2?.04:0)-(defend.tactics.line===0?.04:0),.16,.68);
    moveBall(side,'final');
    m.liveMessage=`${teamName(side)} входит в финальную треть поля`;
    if(Math.random()<chanceToShoot){
      const shooter=choose(attackers.filter(p=>['ST','LW','RW','CAM'].includes(p.pos)).length?attackers.filter(p=>['ST','LW','RW','CAM'].includes(p.pos)):attackers);
      const inBox=Math.random()<.66;m.inBox=inBox;
      moveBall(side,inBox?'box':'final');
      if(lastPasser&&lastPasser!==shooter){lastPasser.matchStats.keyPasses++;lastPasser.rating+=.08;}
      resolveShot(side,attack,defend,shooter,inBox,lastPasser);
    }else if(Math.random()<.42){
      stat.corners++;m.phase='Подача / стандарт';m.liveMessage=`Подача ${teamName(side)} — мяч уходит за лицевую линию`;
      addEvent(`Угловой в пользу ${teamName(side)}.`,'chance');moveBall(side,'box');
      if(Math.random()<.22){const target=choose(attackers.filter(p=>p.pos==='ST'||GROUP[p.pos]==='DEF'));resolveShot(side,attack,defend,target,true,lastPasser,true);}
    }else{
      m.phase='Оборона соперника';m.liveMessage=`${teamName(side)} ищет пространство, но защита держит линию`;
      const defender=choose(defenders);defender.rating+=.025;
      if(Math.random()<.3)addEvent(`${defender.name} блокирует прострел и снимает напряжение.`,'attack');
    }
  }
  function resolveShot(side,attack,defend,shooter,inBox,assister=null,header=false){
    if(!shooter)return;
    const stat=state.match.stats[side],keeper=defend.lineup[0];stat.shots++;shooter.matchStats.shots++;
    const finishing=(header?shooter.aerial:shooter.finishing)*(shooter.injured?.78:1);
    const keeperSkill=keeper&&!keeper.sentOff?keeper.goalkeeping:42;
    const xg=clamp((inBox?.095:.025)+(finishing-65)*.0025+(shooter.shooting-65)*.001-(attack.tactics.mentality-2)*-.009-(keeperSkill-65)*.001-(averageSkill(defend,'defending')-65)*.0005,.015,.62);
    stat.xg+=xg;
    const targetChance=clamp(.43+(shooter.shooting-65)*.004+(inBox?.12:0),.22,.82),onTarget=Math.random()<targetChance;
    if(!onTarget){shooter.rating-=.015;state.match.phase='Удар мимо';state.match.liveMessage=`Удар ${shooter.name} проходит рядом со штангой`;addEvent(`${shooter.name} бьёт мимо ворот.`,'chance');if(Math.random()<.18)stat.corners++;return;}
    stat.on++;shooter.matchStats.on++;
    if(Math.random()<clamp(xg/targetChance,0,.98)){
      state.match.score[side]++;shooter.goals++;shooter.matchStats.goals++;shooter.rating+=.8;
      if(assister&&assister!==shooter){assister.assists++;assister.matchStats.assists++;assister.rating+=.3;}
      addEvent(`⚽ ГОЛ! ${shooter.name}${assister&&assister!==shooter?` после передачи ${assister.name}`:''}. ${state.match.score.H}:${state.match.score.A}.`,'goal');
      state.match.phase='ГОЛ';state.match.liveMessage=`Гол ${teamName(side)}!`;
    }else{
      if(keeper&&!keeper.sentOff){keeper.matchStats.saves++;keeper.rating+=.18;}
      shooter.rating-=.015;state.match.phase='Сейв вратаря';state.match.liveMessage=`Вратарь отражает опасный удар ${shooter.name}`;
      addEvent(`${shooter.name} бьёт в створ — ${keeper?.name||'вратарь'} спасает команду!`,'chance');
      if(Math.random()<.2)stat.corners++;
    }
  }
  function maybeFoul(side){
    const m=state.match,defSide=side==='H'?'A':'H',defend=teamFor(defSide),players=activePlayers(defend).filter(p=>p.pos!=='GK');
    const foulChance=.04+defend.tactics.press*.012+(defend.tactics.line===2?.008:0)+(68-averageSkill(defend,'tackling'))*.00035;
    if(!players.length||Math.random()>foulChance)return;
    const fouler=choose(players);m.stats[defSide].fouls++;fouler.rating-=.035;
    if(Math.random()<.55)addEvent(`Фол ${fouler.name}. Судья останавливает игру.`,'info');
    if(Math.random()<.19){
      fouler.yellows++;
      if(fouler.yellows>=2){sendOff(defSide,fouler,true);return;}
      addEvent(`🟨 Жёлтая карточка ${fouler.name} (${teamName(defSide)}).`,'card');
    }else if(Math.random()<.009){sendOff(defSide,fouler,false);return;}
    if(m.inFinalThird&&Math.random()<.075){addEvent(`ПЕНАЛЬТИ! Фол в штрафной площади ${teamName(defSide)}.`,'chance');takePenalty(side);}
  }
  function sendOff(side,player,secondYellow){
    const tm=teamFor(side),idx=tm.lineup.indexOf(player);if(idx<0)return;
    player.sentOff=true;player.played=true;tm.lineup[idx]=null;tm.redCards++;
    addEvent(`🟥 ${secondYellow?'Вторая жёлтая и красная':'Прямая красная'}! ${player.name} удалён. ${teamName(side)} остаётся вдесятером.`,'warning');
  }
  function takePenalty(side){
    const team=teamFor(side),opponent=teamFor(side==='H'?'A':'H'),shooters=activePlayers(team).filter(p=>p.pos!=='GK');
    if(!shooters.length)return;
    const shooter=choose(shooters.filter(p=>GROUP[p.pos]==='FWD').length?shooters.filter(p=>GROUP[p.pos]==='FWD'):shooters),keeper=opponent.lineup[0];
    const saveChance=clamp(.24+(keeper&&!keeper.sentOff?(keeper.goalkeeping-65)*.0035:0),.08,.42);
    state.match.stats[side].shots++;state.match.stats[side].on++;state.match.stats[side].xg+=.76;shooter.matchStats.shots++;shooter.matchStats.on++;
    if(Math.random()>saveChance){state.match.score[side]++;shooter.goals++;shooter.matchStats.goals++;shooter.rating+=.65;addEvent(`⚽ ${shooter.name} реализует пенальти! ${state.match.score.H}:${state.match.score.A}.`,'goal');}
    else{if(keeper)keeper.matchStats.saves++;addEvent(`${keeper?.name||'Вратарь'} отражает пенальти ${shooter.name}!`,'chance');}
  }
  function maybeInjury(){
    const m=state.match;if(Math.random()>.0009)return;
    const side=Math.random()<.5?'H':'A',tm=teamFor(side),candidates=activePlayers(tm).filter(p=>p.pos!=='GK'&&!p.injured&&p.stamina<70);
    if(!candidates.length)return;
    const player=choose(candidates);player.injured=true;player.rating-=.15;
    addEvent(`🚑 ${player.name} получил повреждение. Он может продолжить, но потерял скорость.`,'warning');
  }
  function opponentDecision(){
    const m=state.match,tm=m.away,losing=m.score.A<m.score.H;
    if(tm.subs<3&&tm.bench.length){
      const tired=tm.lineup.filter(p=>p&&!p.sentOff&&p.pos!=='GK').sort((a,b)=>a.stamina-b.stamina)[0];
      const replacement=tm.bench.find(p=>GROUP[p.pos]===GROUP[tired?.pos])||tm.bench[0];
      if(tired&&replacement){const idx=tm.lineup.indexOf(tired);tm.lineup[idx]=replacement;tm.bench=tm.bench.filter(p=>p!==replacement);tm.subs++;replacement.played=true;addEvent(`🔁 ${teamName('A')} меняет ${tired.name} на ${replacement.name}.`,'sub');}
    }
    if(losing&&tm.tactics.mentality<4){tm.tactics.mentality=Math.min(4,tm.tactics.mentality+1);tm.tactics.tempo=2;addEvent(`${teamName('A')} идёт вперёд: соперник повышает темп и риск.`,'attack');}
  }
  function clockText(m){
    if(m.half===1&&m.minute>45)return `45+${m.minute-45}′ · 1-й тайм`;
    if(m.half===2&&m.minute>90)return `90+${m.minute-90}′ · 2-й тайм`;
    return `${m.minute}′ · ${m.half===1?'1-й тайм':'2-й тайм'}`;
  }
  function eventMinute(e){if(e.half===1&&e.minute>45)return `45+${e.minute-45}′`;if(e.half===2&&e.minute>90)return `90+${e.minute-90}′`;return `${e.minute}′`;}
  function renderMatch(){
    const m=state.match;if(!m)return;
    $('#score').textContent=`${m.score.H} : ${m.score.A}`;$('#clock').textContent=clockText(m);$('#live-message').textContent=m.liveMessage;
    const homePlayers=m.home.lineup.map((p,i)=>{const pos=FORMATIONS[m.home.formation][i],coord=slotCoords(m.home.formation,i);return `<div class="player-token ${p?'':'empty'} ${p?.sentOff?'sent-off':''}" style="grid-column:${coord.col};grid-row:${coord.row}" title="${p?escapeHTML(p.name):'Позиция свободна'}"><span class="shirt"></span><span class="pos">${POS_RU[pos]}</span><span class="pname">${escapeHTML(lastName(p?.name||'—'))}</span></div>`}).join('');
    const awayPlayers=m.away.lineup.map((p,i)=>{const pos=FORMATIONS[m.away.formation][i],coord=slotCoords(m.away.formation,i);return `<div class="player-token away-token ${p?'':'empty'} ${p?.sentOff?'sent-off':''}" style="grid-column:${9-coord.col};grid-row:${coord.row}" title="${p?escapeHTML(p.name):'Позиция свободна'}"><span class="shirt"></span><span class="pos">${POS_RU[pos]}</span><span class="pname">${escapeHTML(lastName(p?.name||'—'))}</span></div>`}).join('');
    $('#match-pitch').innerHTML=homePlayers+awayPlayers+`<span class="match-ball" style="left:${m.ball.x}%;top:${m.ball.y}%">⚽</span>`;
    $('#event-count').textContent=`${m.events.length} событий`;
    const commentary=$('#commentary'),wasAtTop=commentary.scrollTop<12,oldHeight=commentary.scrollHeight,oldTop=commentary.scrollTop;commentary.innerHTML=m.events.map(e=>`<div class="event ${e.type}"><span class="event-min">${e.minute===0?'СТАРТ':eventMinute(e)}</span><span>${escapeHTML(e.text)}</span></div>`).join('');commentary.scrollTop=wasAtTop?0:oldTop+(commentary.scrollHeight-oldHeight);
    const totalPoss=m.possession.H+m.possession.A||1,homePct=Math.round(m.possession.H/totalPoss*100),awayPct=100-homePct;
    const passH=pct(m.stats.H.accurate,m.stats.H.passes-m.stats.H.accurate),passA=pct(m.stats.A.accurate,m.stats.A.passes-m.stats.A.accurate);
    const statPairs=[['Владение',`${homePct}%`,`${awayPct}%`,homePct],['Удары',m.stats.H.shots,m.stats.A.shots,pct(m.stats.H.shots,m.stats.A.shots)],['В створ',m.stats.H.on,m.stats.A.on,pct(m.stats.H.on,m.stats.A.on)],['Точность паса',`${passH}%`,`${passA}%`,passH],['Отборы',m.stats.H.tacklesWon,m.stats.A.tacklesWon,pct(m.stats.H.tacklesWon,m.stats.A.tacklesWon)],['Угловые',m.stats.H.corners,m.stats.A.corners,pct(m.stats.H.corners,m.stats.A.corners)]];
    $('#match-stats').innerHTML=statPairs.map(([label,h,a,p])=>`<div><div class="statline-wrap"><b>${h}</b><span class="subtle">${label}</span><b style="text-align:right">${a}</b></div><div class="bar"><div class="bar-home" style="width:${p}%"></div><div class="bar-away" style="width:${100-p}%"></div></div></div>`).join('')+`<div class="metric"><span>xG</span><b>${m.stats.H.xg.toFixed(2)} : ${m.stats.A.xg.toFixed(2)}</b></div><div class="metric"><span>Фолы</span><b>${m.stats.H.fouls} : ${m.stats.A.fouls}</b></div><div class="metric"><span>Офсайды</span><b>${m.stats.H.offsides} : ${m.stats.A.offsides}</b></div><div class="metric"><span>Удаления</span><b>${m.home.redCards} : ${m.away.redCards}</b></div>`;
    $('#subs-left').textContent=`${m.subs}/5 замен · ${m.windows}/3 игровых окон`;$('#sub-window').textContent=m.windowOpen?'Закрыть окно и продолжить':`Открыть окно замен (${m.windows}/3)`;$('#sub-window').disabled=!m.windowOpen&&m.windows>=3;$('#pause-match').disabled=m.windowOpen;$('#pause-match').textContent=m.windowOpen?'Окно замен':m.paused?'Продолжить':'Пауза';
    const on=m.home.lineup.filter(Boolean),bench=m.home.bench.filter(p=>!p.sentOff);
    const updateSelect=(selector,list)=>{const control=$(selector),previous=control.value;control.innerHTML=list.map(p=>`<option value="${p.id}">${escapeHTML(p.name)} · ${POS_RU[p.pos]} · ${p.stamina}%</option>`).join('');if(list.some(p=>p.id===previous))control.value=previous;};
    updateSelect('#sub-out',on);updateSelect('#sub-in',bench);
    $('#make-sub').disabled=m.subs>=5||!m.windowOpen||!bench.length;
    updateSelect('#halftime-out',on);updateSelect('#halftime-in',bench);
    $('#halftime-sub').disabled=m.subs>=5||!bench.length;
    const played=state.club.squad.filter(p=>p.played).sort((a,b)=>b.stamina-a.stamina);
    $('#player-status').innerHTML=played.map(p=>{const tone=p.stamina<50?'critical':p.stamina<70?'tired':'';return `<div class="player-status-row ${p.sentOff?'sent-off':''}"><span class="name">${escapeHTML(lastName(p.name))} ${p.yellows?'<span class="card-dot">🟨</span>':''}${p.sentOff?' 🟥':p.injured?' 🚑':''}</span><b>${Math.round(p.stamina)}%</b><div class="condition-bar"><div class="condition-fill ${tone}" style="width:${p.stamina}%"></div></div></div>`}).join('')||'<div class="subtle">Нет игроков на поле</div>';
    $$('.quick-plans [data-plan]').forEach(b=>b.classList.toggle('active',b.dataset.plan===m.activePlan));
  }
  function pct(a,b){return a+b?Math.round(a/(a+b)*100):50;}
  function makeSub(fromHalfTime=false){
    const m=state.match;if(!m||m.subs>=5)return showToast('Использованы все пять замен.');if(!fromHalfTime&&!m.windowOpen)return showToast('Сначала открой игровое окно замен.');
    const outId=fromHalfTime?$('#halftime-out').value:$('#sub-out').value,inId=fromHalfTime?$('#halftime-in').value:$('#sub-in').value;
    const out=m.home.lineup.find(p=>p&&p.id===outId),incoming=m.home.bench.find(p=>p&&p.id===inId);
    if(!out||!incoming)return showToast('Выбери игрока на замену и игрока для выхода.');
    const index=m.home.lineup.indexOf(out);m.home.lineup[index]=incoming;m.home.bench=m.home.bench.filter(p=>p!==incoming);out.subbedOff=true;
    incoming.played=true;incoming.stamina=100;incoming.rating=6;m.subs++;state.lineup=[...m.home.lineup];
    addEvent(`🔁 Замена: ${incoming.name} выходит вместо ${out.name}.`,'sub');m.liveMessage=`${incoming.name} готовится изменить игру`;renderMatch();
  }
  function finishMatch(){
    const m=state.match;if(!m||m.over)return;
    m.over=true;clearInterval(state.timer);state.timer=null;$('#halftime-modal').classList.remove('open');
    const h=m.score.H,a=m.score.A;
    if(h>a)state.club.record.w++;else if(h===a)state.club.record.d++;else state.club.record.l++;
    state.club.squad.filter(p=>p.played).forEach(p=>{p.stamina=clamp(p.stamina,40,100)});
    // Cards and knocks are match-specific in this lightweight career mode.
    state.club.squad.forEach(p=>{p.sentOff=false;p.injured=false;p.yellows=0;});
    safeSave();renderResult();showScreen('result-screen');
  }
  function renderResult(){
    const m=state.match,h=m.score.H,a=m.score.A;
    $('#result-title').textContent=h>a?'Победа! Отличная работа.':h<a?'Сегодня не получилось.':'Боевая ничья.';
    $('#result-score').textContent=`${h} : ${a}`;$('#result-teams').textContent=`${state.club.name} — ${state.opponent.name}`;
    const total=m.possession.H+m.possession.A||1,possH=Math.round(m.possession.H/total*100);
    const passH=pct(m.stats.H.accurate,m.stats.H.passes-m.stats.H.accurate),passA=pct(m.stats.A.accurate,m.stats.A.passes-m.stats.A.accurate);
    const rows=[['Владение',`${possH}%`,`${100-possH}%`],['Удары',m.stats.H.shots,m.stats.A.shots],['В створ',m.stats.H.on,m.stats.A.on],['Точность передач',`${passH}%`,`${passA}%`],['Ожидаемые голы',m.stats.H.xg.toFixed(2),m.stats.A.xg.toFixed(2)],['Угловые',m.stats.H.corners,m.stats.A.corners],['Фолы',m.stats.H.fouls,m.stats.A.fouls],['Отборы выиграны',m.stats.H.tacklesWon,m.stats.A.tacklesWon],['Офсайды',m.stats.H.offsides,m.stats.A.offsides],['Удаления',m.home.redCards,m.away.redCards]];
    $('#result-stats').innerHTML=rows.map(r=>`<div class="result-line"><b>${r[1]}</b><span>${r[0]}</span><b>${r[2]}</b></div>`).join('');
    const stars=state.club.squad.filter(p=>p.played).sort((x,y)=>y.rating-x.rating).slice(0,7);
    $('#result-players').innerHTML=stars.map((p,i)=>`<div class="result-line"><b>${i===0?'★ ':''}${escapeHTML(p.name)}</b><span>${p.goals?`⚽ ${p.goals} · `:''}${p.assists?`🎯 ${p.assists} · `:''}${p.matchStats?.passes||0} пас.</span><b class="rating">${p.rating.toFixed(1)}</b></div>`).join('');
  }
  function resetCareer(){
    if(!window.confirm('Начать новую карьеру? Текущий клуб и результаты будут удалены.'))return;
    clearInterval(state.timer);state.timer=null;localStorage.removeItem(SAVE_KEY);createCareer();renderTeam();showScreen('team-screen');showToast('Новая карьера началась.');
  }
  function toggleSubWindow(){
    const m=state.match;if(!m||m.over)return;
    if(!m.windowOpen){
      if(m.windows>=3)return showToast('Все три игровых окна замен уже использованы.');
      m.pausedBeforeWindow=m.paused;m.windowOpen=true;m.windows++;m.paused=true;clearInterval(state.timer);state.timer=null;
      addEvent('⏸ Игра остановлена для замены. Можно провести несколько замен в этом окне.','sub');m.liveMessage='Окно замен открыто — игра на паузе';
    }else{
      m.windowOpen=false;m.paused=m.pausedBeforeWindow;addEvent('▶ Окно замен закрыто. Игра продолжается.','info');m.liveMessage='Матч возобновлён';
      if(!m.paused&&!m.over)state.timer=setInterval(tick,1050/state.speed);
    }
    renderMatch();
  }
  function applyQuickPlan(name){
    const m=state.match;if(!m||m.over)return;
    const plans={
      protect:{label:'Удержать счёт',values:{mentality:0,press:0,tempo:0,passing:0,width:0,line:0,counter:1}},
      counter:{label:'Контратаки',values:{mentality:1,press:1,tempo:2,passing:2,width:1,line:0,counter:1}},
      press:{label:'Давить выше',values:{mentality:3,press:2,tempo:2,passing:2,width:2,line:2,counter:0}},
      allout:{label:'Все в атаку',values:{mentality:4,press:2,tempo:2,passing:2,width:2,line:2,counter:0}},
    };
    const plan=plans[name];if(!plan)return;
    Object.assign(m.home.tactics,plan.values);m.home.activePlan=name;state.tactics={...m.home.tactics};
    Object.entries(plan.values).forEach(([key,value])=>{const control=$(`#live-${key}`);if(control)control.value=String(value);});
    addEvent(`📋 Команда меняет план: ${plan.label}.`,'attack');m.liveMessage=`План «${plan.label}» активирован`;renderMatch();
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
    $('#second-half').addEventListener('click',()=>{$('#halftime-modal').classList.remove('open');state.match.windowOpen=false;state.match.half=2;state.match.minute=45;state.match.paused=false;state.match.liveMessage='Второй тайм начался';state.timer=setInterval(tick,1050/state.speed);$('#pause-match').textContent='Пауза';renderMatch();});
    $('#halftime-end').addEventListener('click',finishMatch);
    $('#make-sub').addEventListener('click',()=>makeSub(false));$('#halftime-sub').addEventListener('click',()=>makeSub(true));$('#sub-window').addEventListener('click',toggleSubWindow);
    $('#live-tactics').addEventListener('change',e=>{const key=e.target.dataset.tactic;if(key){state.match.home.tactics[key]=Number(e.target.value);state.tactics[key]=Number(e.target.value);state.match.home.activePlan=null;addEvent(`Тактика изменена: ${TACTICS[key].label.toLowerCase()} — ${TACTICS[key].options[e.target.value]}.`,'attack');state.match.liveMessage=`Новая установка: ${TACTICS[key].options[e.target.value]}`;renderMatch();}});
    $('.quick-plans').addEventListener('click',e=>{const button=e.target.closest('[data-plan]');if(button)applyQuickPlan(button.dataset.plan);});
    $('#live-formation').addEventListener('change',e=>{
      const m=state.match,formation=e.target.value;if(!m||!FORMATIONS[formation])return;
      const old=m.home.lineup,used=new Set();m.home.lineup=FORMATIONS[formation].map(pos=>{let p=old.filter(x=>x&&!used.has(x)).sort((a,b)=>rating(b,pos)-rating(a,pos))[0];if(p)used.add(p);return p||null;});
      state.lineup=[...m.home.lineup];m.home.formation=formation;state.formation=formation;addEvent(`Команда перестроилась на схему ${formation}.`,'attack');m.liveMessage=`Новая схема ${formation} вступила в силу`;renderMatch();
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
