const Iron = (() => {
  const base=[190,140,225], names=['Присед','Жим лёжа','Становая классика'];
  const blocks=['Накопление','Накопление','Накопление','Разгрузка','Интенсификация','Интенсификация','Интенсификация','Разгрузка','Реализация','Пик','Пик','Разгрузка'];
  // repetitions, fraction of training max, target RIR, number of back-offs, back-off repetitions
  const weeks=[[5,.75,3,3,5],[5,.775,2,3,5],[5,.80,2,4,5],[4,.625,4,1,4],[3,.825,3,3,4],[3,.85,2,3,3],[2,.875,2,3,3],[3,.65,4,1,3],[2,.90,1,2,3],[1,.925,1,2,2],[1,.95,1,1,2],[3,.60,4,1,3]];
  const main=[0,1,2], days=['Присед и объёмный жим','Жим и присед с паузой','Классика и лёгкий жим'];
  const accessories=[['Тяга с опорой грудью',8,40],['Вертикальная тяга',8,50],['Горизонтальный блок',10,45]];
  const extras=[['Жим узким хватом',6,70],['Сгибание ног',10,30],['Паллоф-пресс · на сторону',10,10]];
  const round=n=>Math.round(n/2.5)*2.5;
  const state=()=>S.training??=( {week:1,day:1,cycle:1,maxima:[...base],sessions:{},closed:{},bar:20,collar:0,end:0} );
  const key=()=>[state().cycle,state().week,state().day].join('.');
  const weekKey=()=>[state().cycle,state().week].join('.');
  const q=id=>document.getElementById(id);
  const button=(label,cmd,cl='')=>'<button class="'+cl+'" onclick="Iron.'+cmd+'">'+label+'</button>';
  const view=html=>{q('view').innerHTML=html;};
  function plan(){
    const s=state(), d=s.day-1, w=s.week-1, [reps,p,rir,count,backReps]=weeks[w], light=blocks[w]==='Разгрузка', lift=main[d], top=round(s.maxima[lift]*p), rows=[];
    const add=(name,kind,kg,reps,rir,lift=-1)=>rows.push({name,kind,kg,reps,rir,lift,done:false});
    add(names[lift],'Топ-сет',top,reps,rir,lift);
    const backCount=d===2?Math.max(1,count-1):count;
    for(let i=0;i<backCount;i++)add(names[lift],'Back-off',round(top*(w>=8?.87:.91)),backReps,Math.min(4,rir+1),lift);
    const secondary=d===1?'Присед с паузой':names[1], secLift=d===1?0:1;
    for(let i=0;i<(light?2:w>=9?2:3);i++)add(secondary,'Объём',round(s.maxima[secLift]*(light?.54:d===0?.69:d===1?.62:.60)),light?4:d===0?6:d===1?4:5,3,d===1?-1:1);
    for(const [name,r,kg] of [accessories[d],extras[d]])for(let i=0;i<(light||w>=9?1: d===2?2:3);i++)add(name,'Подсобка',kg,r,3);
    return {rows,prep:{},warm:{},finished:false,date:'',light:false};
  }
  const session=()=>state().sessions[key()]||plan();
  const edit=()=>state().sessions[key()]??=plan();
  const locked=()=>!!state().closed[weekKey()]||session().finished;
  function active(){const s=state(),m=session(),r=m.rows[0];return {...Object.fromEntries(['week','day','cycle'].map(k=>[k,s[k]])),title:days[s.day-1],phase:blocks[s.week-1],kg:r.kg,reps:r.reps,done:m.rows.filter(x=>x.done).length,total:m.rows.length};}
  function allRows(){return Object.values(state().sessions).flatMap(s=>s.rows.filter(r=>r.done));}
  function estimate(r){return Math.round(10*r.kg*(1+(r.reps+r.rir-1)/30))/10;}
  const validEstimate=r=>r.done&&r.lift>=0&&r.reps+r.rir<=10&&r.rir<=3;
  function series(lift){return allRows().filter(r=>r.lift===lift&&validEstimate(r)).sort((a,b)=>a.at-b.at).map(estimate);}
  function lifts(){return names.map((_,i)=>series(i).at(-1)??base[i]);}
  function bestLifts(){return names.map((_,i)=>series(i).reduce((largest,v)=>Math.max(largest,v),base[i]));}
  function stats(){return {sessions:Object.values(state().sessions).filter(x=>x.finished).length,cycles:Object.keys(state().closed).filter(k=>k.endsWith('.12')&&Array.from({length:12},(_,i)=>state().closed[k.split('.')[0]+'.'+(i+1)]).every(Boolean)).length};}
  const fmt=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:1});
  function nav(){const s=state();return '<div class="ironNav"><label>Неделя цикла<select onchange="Iron.selectWeek(+this.value)">'+weeks.map((_,i)=>'<option value="'+(i+1)+'" '+(s.week===i+1?'selected':'')+'>'+String(i+1).padStart(2,'0')+' / 12 · '+blocks[i]+'</option>').join('')+'</select></label><div class="ironTabs">'+days.map((_,i)=>button(['Пн','Ср','Пт'][i],'selectDay('+(i+1)+')',s.day===i+1?'chosen':'')).join('')+'</div></div>';}
  let expanded=0, plateWeight=null,ctx,wake=null,wantWake=false;
  function selectDay(day){state().day=day;expanded=0;plateWeight=null;save();train();}
  function selectWeek(week){state().week=week;expanded=0;plateWeight=null;save();train();}
  function warmup(target){
    const s=state(), unloaded=s.bar+s.collar;
    const loads=[s.bar,...[.40,.58,.73,.86].map(p=>Math.max(unloaded,round(target*p)))];
    return [...new Set(loads)].filter(v=>v<target).map((kg,i)=>({kg,reps:[8,5,3,2,1][i]}));
  }
  const discs=[25,20,15,10,5,2.5,1.25], colors=['#ae4c41','#4676ab','#cda94b','#4f8767','#d4d7cd','#42464a','#9d9e99'];
  function plates(weight,bar,collar){let left=(weight-bar-collar)/2;if(left<0||Math.abs(left/1.25-Math.round(left/1.25))>1e-6)return null;return discs.map(v=>{let n=Math.floor(left/v);left-=v*n;return n;});}
  function barArt(ns,collars){
    let stack=[],x=0;ns.forEach((n,i)=>{for(let j=0;j<n;j++){stack.push({x,w:[9,8,7,6,5,4,3][i],h:[42,41,40,34,26,19,14][i],color:colors[i]});x+=stack.at(-1).w+1;}});
    const clamp=collars?'<g transform="translate('+x+' 0)"><rect y="-12" width="10" height="24" rx="2" fill="url(#ironSteel)"/><path d="M3 -10v20m4-20v20" stroke="#566366"/></g>':'';
    const half=Math.max(178,80+x),side=stack.map(o=>'<g transform="translate('+o.x+' 0)"><rect y="'+(-o.h)+'" width="'+o.w+'" height="'+(2*o.h)+'" rx="2" fill="'+o.color+'"/><path d="M2 '+(2-o.h)+'v'+(o.h*2-4)+'" stroke="#fff" opacity=".26"/></g>').join('')+clamp;
    return '<svg viewBox="'+(-half)+' -52 '+(half*2)+' 104" role="img" aria-label="Симметричная раскладка штанги"><defs><linearGradient id="ironSteel" x2="0" y2="1"><stop stop-color="#626a70"/><stop offset=".4" stop-color="#e0e5e6"/><stop offset="1" stop-color="#4b5256"/></linearGradient></defs><path d="M-'+(half-5)+' 0H'+(half-5)+'" stroke="url(#ironSteel)" stroke-width="8"/><path d="M-48 0H48" stroke="#aeb4b6" stroke-width="4"/><g transform="translate(56 0)">'+side+'</g><g transform="scale(-1 1) translate(56 0)">'+side+'</g></svg>';
  }
  function platePanel(kg){const s=state(),ns=plates(kg,s.bar,kg===s.bar?0:s.collar);return '<div class="ironPlates"><div class="row"><strong>Раскладка дисков</strong><b>'+fmt(kg)+' кг</b></div>'+barArt(ns||discs.map(()=>0),ns&&s.collar&&kg!==s.bar)+'<p class="muted">'+(ns?(kg===s.bar?'Пустой гриф · ':'На сторону · ')+(ns.some(Boolean)?ns.map((n,i)=>n?discs[i]+' × '+n:'').filter(Boolean).join('　'):'без дисков'):'Вес недоступен с выбранным грифом и замками')+'</p><div class="ironFields"><label>Вес, кг<input type="number" min="15" max="650" step="2.5" value="'+kg+'" onchange="Iron.changePlate(this)"></label><label>Гриф<select onchange="Iron.equip(\'bar\',+this.value)">'+[20,15].map(n=>'<option '+(s.bar===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Замки<select onchange="Iron.equip(\'collar\',+this.value)">'+[0,5].map(n=>'<option value="'+n+'" '+(s.collar===n?'selected':'')+'>'+(n?'2 × 2,5':'Без замков')+'</option>').join('')+'</select></label></div></div>';}
  function equip(k,v){state()[k]=v;save();train();}
  function changePlate(el){if(!el.checkValidity()||el.value===''){el.reportValidity();return;}plateWeight=+el.value;train();}
  const speed=['Взрыв','Быстро','Ровно','Тяжело','Гринд'];
  function rowEditor(r,i){
    return '<div class="ironEditor"><div class="ironFields"><label>Вес, кг<input id="setKg" type="number" min="2.5" max="650" step="2.5" value="'+r.kg+'" onchange="Iron.adjust('+i+',\'kg\',this)"></label><label>Повторы<input type="number" min="1" max="50" step="1" value="'+r.reps+'" onchange="Iron.adjust('+i+',\'reps\',this)"></label><label>Запас RIR<select onchange="Iron.adjust('+i+',\'rir\',this)">'+[0,1,2,3,4,5].map(n=>'<option '+(n===r.rir?'selected':'')+'>'+n+'</option>').join('')+'</select></label></div><p class="muted">Отметить подход · скорость штанги</p><div class="ironSpeed">'+speed.map((v,n)=>button(v,'record('+i+','+n+')')).join('')+'</div></div>';
  }
  function adjust(i,k,el){if(!el.checkValidity()||el.value===''){el.reportValidity();return;}if(locked())return;const m=edit(),r=m.rows[i];r[k]=+el.value;if(i===0&&k==='kg')for(const b of m.rows)if(b.kind==='Back-off'&&!b.done)b.kg=round(r.kg*(state().week>=9?.87:.91));plateWeight=r.kg;save();train();}
  function record(i,n){if(locked())return;let m=edit(),r=m.rows[i];if(r.done)return;Object.assign(r,{done:true,speed:n,at:Date.now()});m.date=today();if(validEstimate(r))toast('Подход записан · e1RM '+fmt(estimate(r))+' кг');start(r.kind==='Топ-сет'?300:r.kind==='Подсобка'?90:180);expanded=m.rows.findIndex(x=>!x.done);plateWeight=null;save();train();}
  function undo(i){if(locked())return;const r=edit().rows[i];r.done=false;delete r.speed;delete r.at;expanded=i;save();train();}
  function expand(i){expanded=expanded===i?-1:i;plateWeight=null;train();}
  const prepNames=['Голеностоп · перекаты у опоры','Таз · повороты 90/90','Грудной отдел · раскрытия','После нагрузки · спокойная ходьба','После нагрузки · дыхание лёжа'];
  function prep(i){if(locked())return;let m=edit();m.prep[i]=!m.prep[i];if(m.prep[i])start(i<3?30:60);save();train();}
  function warmed(i,kg){if(locked())return;let m=edit();m.warm[i]=!m.warm[i];if(m.warm[i])start(75);plateWeight=kg;save();train();}
  function finish(){const m=edit();if(m.rows.every(r=>r.done)&&!locked()){m.finished=true;m.date=today();save();train();}}
  function lighten(){if(locked())return toast('Сессия закрыта');const m=edit();if(m.light)return toast('Снижение уже применено');m.light=true;for(const r of m.rows)if(!r.done&&r.kind!=='Подсобка')r.kg=Math.max(state().bar,round(r.kg*.95));const backs=m.rows.filter(r=>r.kind==='Back-off'&&!r.done);if(backs.length>1)m.rows.splice(m.rows.indexOf(backs.at(-1)),1);expanded=Math.max(0,m.rows.findIndex(r=>!r.done));save();toast('Рабочие веса снижены на 5%');if(q('ironWorkout'))train();}
  function train(){
    const s=state(),m=session(),a=active(),r=m.rows[expanded]||m.rows[0],lock=locked();
    const opened=Array.from(document.querySelectorAll('#ironWorkout details')).map(d=>d.open);
    view('<section id="ironWorkout"><p class="eyebrow">Цикл '+String(s.cycle).padStart(2,'0')+' / Тренировки</p><h1>Тренировочный пульт</h1>'+nav()+'<div class="card"><div class="row"><span class="eyebrow">День 0'+s.day+'</span><span>'+a.done+' / '+a.total+'</span></div><h2>'+a.title+'</h2><progress max="'+a.total+'" value="'+a.done+'"></progress><p class="muted">'+a.phase+' · топ-сет с запасом '+weeks[s.week-1][2]+' повт.'+(m.light?' · сниженная нагрузка':'')+'</p></div><details class="card"><summary>Мобилизация и восстановление</summary>'+prepNames.map((v,i)=>button((m.prep[i]?'✓　':'')+v,'prep('+i+')','ironLine')).join('')+'</details><details class="card"><summary>Подводящие подходы</summary>'+warmup(m.rows[0].kg).map((w,i)=>button((m.warm[i]?'✓　':'')+fmt(w.kg)+' кг × '+w.reps,'warmed('+i+','+w.kg+')','ironWarm')).join('')+'</details><div class="card"><h2>Рабочие подходы</h2>'+m.rows.map((r,i)=>'<div class="ironSet">'+button('<span>'+String(i+1).padStart(2,'0')+'</span><span><strong>'+r.name+'</strong><small>'+r.kind+(r.done?' · '+speed[r.speed]:' · RIR '+r.rir)+'</small></span><b>'+fmt(r.kg)+' × '+r.reps+(r.done?' ✓':'')+'</b>','expand('+i+')','ironSetHead')+(i===expanded?(r.done&&!lock?button('Снять отметку','undo('+i+')'):!lock?rowEditor(r,i):''):'')+'</div>').join('')+(m.finished?'<p>Тренировка закрыта</p>':a.done===a.total&&!lock?button('Закрыть тренировку','finish()','primary'):'')+'</div><div class="card">'+platePanel(plateWeight??r.kg)+'</div><div class="card ironClock"><div class="row"><strong>Отдых</strong><b class="ironTime">00:00</b></div>'+button('+30 с','addTime()')+button('Стоп','stop()')+button(wake?'Экран включён':('wakeLock' in navigator?'Держать экран включённым':'Wake Lock недоступен'),'screen()')+'</div><details class="card"><summary>Методика цикла</summary><p>Понедельник — тяжёлый присед, среда — тяжёлый жим, пятница — классическая тяга. Жим трижды в неделю. Горизонтальные тяги с опорой дают объём спине и разгружают поясницу.</p><p>На неделях 1–3 растёт объём, на 5–7 — интенсивность. Недели 9–11 выводят к двойке и контролируемым синглам. На 4, 8 и 12 неделях сокращаются веса и подходы. Вес подсобки в первой сессии подберите под RIR 3.</p><p>После фактического топ-сета сбросьте 9% (13% с 9-й недели). Если скорость падает и запас меньше цели, снизьте вес следующего подхода. Разворот стоп и стиль классики сохраняются.</p></details></section>');
    const clockPanel=document.querySelector('.ironClock');
    if(clockPanel)document.querySelector('.ironNav').after(clockPanel);
    document.querySelectorAll('#ironWorkout details').forEach((d,i)=>d.open=!!opened[i]);
    tick();
  }
  function audioOn(){try{ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume().catch(()=>{});}catch{}}
  function beep(){try{navigator.vibrate?.([160,80,160]);if(!ctx)return;const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=740;g.gain.setValueAtTime(.09,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.36);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.37);}catch{}}
  function start(sec){audioOn();state().end=Date.now()+sec*1000;save();tick();}
  function addTime(){start(Math.max(0,(state().end-Date.now())/1000)+30);}
  function stop(){state().end=0;save();tick();}
  function tick(){if(typeof S==='undefined'||!S.training)return;const s=state(),sec=Math.max(0,Math.ceil((s.end-Date.now())/1000));if(s.end&&!sec){s.end=0;save();beep();toast('Отдых завершён');}document.querySelectorAll('.ironTime').forEach(el=>{el.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');el.closest('.ironClock')?.classList.toggle('running',sec>0);});}
  async function acquire(){try{const h=await navigator.wakeLock.request('screen');wake=h;h.addEventListener('release',()=>{if(wake===h)wake=null;if(q('ironWorkout'))train();});}catch{wantWake=false;toast('Браузер не разрешил удержание экрана');}}
  async function screen(){if(!navigator.wakeLock)return toast('Удержание экрана недоступно');if(wake){wantWake=false;await wake.release();}else{wantWake=true;await acquire();}if(q('ironWorkout'))train();}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();if(wantWake&&!wake)acquire().then(()=>{if(q('ironWorkout'))train();});}});setInterval(tick,500);
  function dots(sum,kg){const d=-.000001093*kg**4+.0007391293*kg**3-.1918759221*kg**2+24.0900756*kg-307.75076;return (kg>=40&&kg<=210)?sum*500/d:NaN;}
  const weekSessions=()=>Object.entries(state().sessions).filter(([k])=>k.startsWith(weekKey()+'.')).map(([,v])=>v);
  function weekData(){const sessions=weekSessions(),rows=sessions.flatMap(s=>s.rows.filter(r=>r.done));const best=names.map((_,i)=>rows.filter(r=>r.lift===i).sort((a,b)=>estimate(b)-estimate(a))[0]);
    const next=state().maxima.map((tm,i)=>{const vals=rows.filter(r=>r.lift===i&&r.kind==='Топ-сет'&&validEstimate(r)).map(estimate);if(!vals.length)return tm;let median=vals.sort((a,b)=>a-b)[Math.floor(vals.length/2)];return Math.max(20,round(tm+Math.min(i===1?2.5:5,Math.max(-5,(median-tm)*.4))));});
    return {sessions,rows,best,next,tons:rows.reduce((v,r)=>v+r.kg*r.reps,0)};
  }
  function weekMeans(){const dates=weekData().rows.map(r=>new Date(r.at)).sort((a,b)=>a-b);if(!dates.length)return '';const monday=new Date(dates[0]);monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);const end=new Date(monday);end.setDate(end.getDate()+7);const inside=d=>new Date(d+'T12:00:00')>=monday&&new Date(d+'T12:00:00')<end;const check=Object.entries(S.checkins||{}).filter(([d])=>inside(d)).map(([,v])=>v);const foods=typeof foodHistory==='function'?foodHistory().filter(v=>inside(v.date)):[];const avg=v=>v.length?fmt(v.reduce((a,b)=>a+b,0)/v.length):'—';return 'Сон '+avg(check.map(v=>+v.sleep))+' ч · пульс '+avg(check.map(v=>+v.pulse))+' · питание '+avg(foods.map(v=>100*v.ratio))+'%';}
  const report=()=>{const w=weekData();return 'Цикл '+state().cycle+' · неделя '+state().week+'\nПодходы '+w.rows.length+' · тоннаж '+fmt(w.tons)+' кг\n'+weekMeans()+'\n'+names.map((n,i)=>n+' · '+(w.best[i]?fmt(w.best[i].kg)+' × '+w.best[i].reps:'—')).join('\n')+'\n'+(state().notes?.[weekKey()]||'');};
  function closeWeek(){const w=weekData(),s=state();if(s.closed[weekKey()]||w.sessions.filter(x=>x.finished).length!==3)return;s.closed[weekKey()]={maxima:[...w.next],report:report()};s.maxima=w.next;if(s.week===12&&Array.from({length:12},(_,i)=>s.closed[s.cycle+'.'+(i+1)]).every(Boolean)){s.week=1;s.cycle++;}else s.week=Math.min(12,s.week+1);s.day=1;save();strength();toast('Неделя закрыта');}
  async function copy(){try{await navigator.clipboard.writeText(report());toast('Отчёт скопирован');}catch{q('ironReport').hidden=false;q('ironReport').value=report();q('ironReport').select();}}
  function setMax(i,el){if(!el.checkValidity()||el.value===''){el.reportValidity();return;}state().maxima[i]=+el.value;save();strength();}
  function note(el){(state().notes??={})[weekKey()]=el.value;save();}
  function historyWeek(k){let [c,w]=k.split('.').map(Number);state().cycle=c;state().week=w;state().day=1;save();strength();}
  function strength(){
    const s=state(),w=weekData(),es=lifts(),sum=es.reduce((a,b)=>a+b),kg=typeof currentWeight==='function'?currentWeight():95;
    const cycleMax=Math.max(s.cycle,...Object.keys(s.closed).map(k=>+k.split('.')[0]+(k.endsWith('.12')?1:0)));
    view('<p class="eyebrow">Силовая аналитика</p><h1>Прогресс силы</h1><div class="card"><span class="eyebrow">Расчётная сумма</span><div class="stat">'+fmt(sum)+' кг</div><p>DOTS · '+(Number.isFinite(dots(sum,kg))?fmt(dots(sum,kg)):'вне диапазона')+' при '+fmt(kg)+' кг</p></div>'+names.map((n,i)=>{const vals=series(i);return '<div class="card"><div class="row"><h2>'+n+'</h2><b>'+fmt(es[i])+' кг</b></div>'+chart([base[i],...vals])+'<p class="muted">e1RM · '+vals.length+' оценок после исходного результата</p><label>Рабочий максимум, кг<input type="number" min="20" max="650" step="2.5" value="'+s.maxima[i]+'" onchange="Iron.setMax('+i+',this)"></label></div>';}).join('')+'<div class="card"><span class="eyebrow">Итоги недели</span><h2>Недельный отчёт</h2><select aria-label="Неделя отчёта" onchange="Iron.historyWeek(this.value)">'+Array.from({length:cycleMax},(_,c)=>weeks.map((_,i)=>'<option value="'+(c+1)+'.'+(i+1)+'" '+(s.week===i+1&&s.cycle===c+1?'selected':'')+'>Цикл '+(c+1)+' · неделя '+(i+1)+'</option>').join('')).join('')+'</select><p>'+w.rows.length+' подходов · '+fmt(w.tons)+' кг</p><p>'+weekMeans()+'</p><table><thead><tr><th>Лучший подход</th><th>кг × повт.</th></tr></thead><tbody>'+names.map((n,i)=>'<tr><td>'+n+'</td><td>'+(w.best[i]?fmt(w.best[i].kg)+' × '+w.best[i].reps:'—')+'</td></tr>').join('')+'</tbody></table><label>Заметка недели<textarea maxlength="3000" onchange="Iron.note(this)" '+(s.closed[weekKey()]?'disabled':'')+'>'+esc(s.notes?.[weekKey()]||'')+'</textarea></label><p>Максимумы после закрытия · '+(s.closed[weekKey()]?.maxima||w.next).map(fmt).join(' / ')+' кг</p>'+button('Скопировать отчёт','copy()')+'<textarea id="ironReport" readonly hidden></textarea><button class="primary" onclick="Iron.closeWeek()" '+(s.closed[weekKey()]||w.sessions.filter(v=>v.finished).length<3?'disabled':'')+'>'+(s.closed[weekKey()]?'Неделя закрыта':'Закрыть неделю · '+w.sessions.filter(v=>v.finished).length+'/3')+'</button></div>');
  }
  return {active,stats,lifts,bestLifts,train,strength,lighten,selectWeek,selectDay,expand,adjust,record,undo,finish,warmed,prep,equip,changePlate,addTime,stop,screen,closeWeek,copy,note,setMax,historyWeek,plates,estimate,dots};
})();
function train(){Iron.train();}
function strength(){Iron.strength();}
function lifts(){return Iron.lifts();}
function validateTraining(t){
  if(t==null)return true;
  const num=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b, integer=(v,a,b)=>Number.isInteger(v)&&num(v,a,b), obj=v=>v&&typeof v==='object'&&!Array.isArray(v),maxes=v=>Array.isArray(v)&&v.length===3&&v.every(n=>num(n,20,650)&&n%2.5===0);
  return obj(t)&&integer(t.week,1,12)&&integer(t.day,1,3)&&integer(t.cycle,1,999)&&maxes(t.maxima)&&[15,20].includes(t.bar)&&[0,5].includes(t.collar)&&num(t.end,0,1e14)&&obj(t.sessions)&&obj(t.closed)&&Object.entries(t.closed).every(([k,v])=>/^\d{1,3}\.(?:[1-9]|1[0-2])$/.test(k)&&obj(v)&&maxes(v.maxima)&&typeof v.report==='string')&&Object.entries(t.sessions).every(([k,m])=>/^\d{1,3}\.(?:[1-9]|1[0-2])\.[1-3]$/.test(k)&&obj(m)&&obj(m.warm)&&obj(m.prep)&&Array.isArray(m.rows)&&m.rows.length>0&&m.rows.length<40&&m.rows.every(r=>obj(r)&&typeof r.name==='string'&&['Присед','Жим лёжа','Становая классика','Присед с паузой','Тяга с опорой грудью','Вертикальная тяга','Горизонтальный блок','Жим узким хватом','Сгибание ног','Паллоф-пресс · на сторону'].includes(r.name)&&['Топ-сет','Back-off','Объём','Подсобка'].includes(r.kind)&&num(r.kg,2.5,650)&&r.kg%2.5===0&&integer(r.reps,1,50)&&integer(r.rir,0,5)&&integer(r.lift,-1,2)&&typeof r.done==='boolean'&&(!r.done||integer(r.speed,0,4)&&num(r.at,1,1e14))))&&(!t.notes||obj(t.notes)&&Object.values(t.notes).every(n=>typeof n==='string'&&n.length<=3000));
}
