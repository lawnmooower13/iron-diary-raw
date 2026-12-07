/* Body composition scenario and nutrition journal. All food weights are edible weights. */
(() => {
  const el = id => document.getElementById(id);
  const state = () => S.body ??= {goal:125, days:{}, supplements:[], measurements:[112,38,64]};
  const dateKey = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const daily = () => state().days[today()] ??= {meals:[null,null,null,null], appetite:[0,0,0,0], water:0, checks:{}};
  const round = Math.round;
  const decimal = n => n.toLocaleString('ru-RU',{maximumFractionDigits:1});
  // Portions at the starting body weight. Nutrients in grams per 100 g (P/F/C).
  const menu = [
    ['Завтрак','Овсянка с йогуртом',[['Хлопья, сухие',95,13,7,62],['Йогурт греческий',220,9,3,4],['Банан',130,1.1,.3,23],['Грецкий орех',25,15,65,14]]],
    ['Обед','Рис с курицей',[['Рис, сухой',115,7,1,78],['Бедро куриное без кожи, сырое',180,19,8,0],['Овощи',180,2,.3,7],['Масло оливковое',12,0,100,0]]],
    ['Перекус','Молочный коктейль',[['Молоко',350,3.2,3.2,4.8],['Творог',120,17,5,3],['Банан',140,1.1,.3,23],['Арахисовая паста',25,25,50,20],['Хлопья, сухие',45,13,7,62]]],
    ['Ужин','Лосось с картофелем',[['Картофель, сырой',450,2,.1,17],['Лосось, сырой',180,20,13,0],['Овощи',170,2,.3,7],['Хлеб ржаной',70,8,2,42],['Масло оливковое',8,0,100,0]]]
  ];
  function meals(goal,weight) {
    const scale = (weight + .16*Math.max(0,goal-weight))/95;
    return menu.map(([time,name,items])=>{
      const macros=[0,0,0];
      const grams=items.map(([,base,...per100])=>{
        const g=Math.max(1,round(base*scale));
        per100.forEach((v,i)=>macros[i]+=v*g/100);
        return g;
      });
      const [p,f,c]=macros;
      return {time,name,grams,macros,kcal:4*p+9*f+4*c};
    });
  }
  function totals(list) {
    return list.filter(Boolean).reduce((a,m)=>[a[0]+m.kcal,...m.macros.map((v,i)=>v+a[i+1])],[0,0,0,0]);
  }
  window.foodHistory=()=>Object.entries(state().days).map(([date,d])=>{
    const ratio=d.meals.filter(Boolean).length/4;
    return {date,complete:ratio===1,ratio};
  });
  window.foodStreak=()=>{
    const dates=new Set(foodHistory().filter(d=>d.complete).map(d=>d.date));
    const cursor=new Date(today()+'T12:00:00');
    if(!dates.has(dateKey(cursor)))cursor.setDate(cursor.getDate()-1);
    let streak=0;
    while(dates.has(dateKey(cursor))){streak++;cursor.setDate(cursor.getDate()-1);}
    return streak;
  };
  const athleteHalf='M0 13 Q9 12 10 22 L9 32 6 39 7 43 Q18 48 28 49 Q40 50 43 62 L46 81 Q52 93 51 105 L55 117 64 142 64 151 61 153 57 146 56 150 53 146 53 138 Q43 126 40 113 L37 105 Q30 96 29 84 L25 79 Q22 99 18 110 L17 120 Q24 139 22 158 L18 184 Q16 194 17 201 Q22 218 16 234 L11 254 11 260 17 265 Q19 268 14 269 L3 269 Q1 269 2 264 L4 254 Q4 243 3 233 L3 214 4 198 Q1 181 2 167 L0 150 Z';
  const muscleLines=[
    'M5 42 Q9 50 19 53 Q10 52 2 56','M25 51 Q39 50 41 67 Q33 60 29 67 L24 73','M2 56 Q13 51 28 58 Q27 72 18 77 Q10 80 2 75 Z',
    'M28 72 Q35 64 39 68 Q43 82 43 94 Q36 90 32 82','M44 83 Q48 93 47 101 L42 108','M42 111 Q51 119 58 137','M46 107 Q52 112 60 134',
    'M22 81 L15 88 21 84 M20 88 L14 95 19 92 M18 97 L13 104','M2 81 Q9 79 12 84 L10 88 2 87 M2 92 L10 92 9 98 2 97 M2 101 L9 102 7 109 2 109',
    'M20 107 Q15 116 3 124 M17 121 Q12 130 3 135','M17 133 Q23 148 16 171 L12 183 Q7 167 12 147 Z','M4 147 Q9 157 8 169 L6 183',
    'M8 186 Q13 182 16 188 L14 196 9 196 Z','M15 202 Q19 213 11 235 L9 246','M7 205 Q11 214 7 239','M4 258 Q7 262 11 261',
    'M2 23 L8 22 M2 31 L6 30 M1 35 L5 35'];
  function anatomy(){
    const paths=muscleLines.map(d=>'<path d="'+d+'"/>').join('');
    return `<svg viewBox="0 0 350 295" role="img" aria-label="Фронтальная векторная модель, рост 190 см">
    <defs><pattern id="bm-grid" width="17" height="17" patternUnits="userSpaceOnUse"><path d="M17 0H0V17" fill="none" stroke="#758689" stroke-opacity=".18"/></pattern>
    <linearGradient id="bm-skin"><stop stop-color="#afbeae"/><stop offset=".55" stop-color="#81978a"/><stop offset="1" stop-color="#4c6864"/></linearGradient>
    <g id="bm-half"><path d="${athleteHalf}" fill="url(#bm-skin)" stroke="#d4e2cd" stroke-width=".9"/><g fill="none" stroke="#314c45" stroke-width="1.15" stroke-linejoin="round">${paths}</g></g></defs>
    <rect width="350" height="295" fill="#172825"/><rect width="350" height="295" fill="url(#bm-grid)"/>
    <path d="M43 17v252m-5-252h10m-10 252h10 M120 57H310 M128 100H310 M143 157H310" stroke="#92a69d" opacity=".45" stroke-dasharray="3 4"/>
    <text transform="translate(31 174) rotate(-90)" fill="#c3d3c4" font-family="monospace" font-size="11">190 СМ</text>
    <g transform="translate(167 0)"><g id="bm-figure"><use href="#bm-half"/><use href="#bm-half" transform="scale(-1 1)"/></g><g id="bm-baseline" fill="none" stroke="#f4f4d3" stroke-dasharray="3 3" opacity=".85"><path d="${athleteHalf}"/><path transform="scale(-1 1)" d="${athleteHalf}"/></g></g>
    <g font-family="monospace" font-size="10" fill="#d5e4cf"><text x="273" y="52">ГРУДЬ</text><text x="273" y="95">РУКА</text><text x="273" y="152">БЕДРО</text></g></svg>`;
  }
  const style=`<style>.bm-model,.bm-food{display:grid;gap:14px}.bm-range,progress{accent-color:#994233}.bm-model .row{justify-content:space-between}.bm-art{max-width:540px;margin:12px auto}.bm-art svg{width:100%;display:block;border-radius:12px}.bm-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:12px;margin:16px 0}.bm-metrics small,.bm-food small{display:block;opacity:.73}.bm-metrics strong{font-size:clamp(20px,3vw,30px);font-variant-numeric:tabular-nums}.bm-range{width:100%;height:44px}.bm-food summary,.bm-model summary{min-height:44px;cursor:pointer;padding:12px 0}.bm-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.bm-food button,.bm-model button,.bm-food select,.bm-food input,.bm-model input{min-height:44px;max-width:100%}.bm-food progress{width:100%;margin:12px 0}.bm-food li{margin:6px 0}.bm-food select{display:block}.bm-edit{display:grid;gap:8px;margin-block:10px}.bm-edit input{width:100%}.bm-sub{display:flex;gap:8px;justify-content:space-between;align-items:center;overflow-wrap:anywhere;margin:6px 0}</style>`;
  const metric=(label,value,id='')=>`<div><small>${label}</small><strong ${id?'id="'+id+'"':''}>${value}</strong></div>`;
  window.bodyView=()=>{
    const b=state(), w=currentWeight();
    el('view').innerHTML=style+`<div class="bm-model"><h1>Модель формы</h1><section class="card"><p class="eyebrow">Антропометрия</p><h2>Целевая масса</h2><div class="bm-art">${anatomy()}<small>Пунктир · текущая масса. Заливка · выбранная цель.</small></div>
    <div class="bm-metrics">${metric('Сейчас',decimal(w)+' кг')}${metric('Цель','', 'bm-goal')}${metric('Размах рук','203 см')}</div>
    <input class="bm-range" type="range" min="95" max="140" step=".5" id="bm-range" aria-label="Целевой вес в килограммах" value="${b.goal}">
    <div class="row"><small>95 кг</small><small>140 кг</small></div></section><section class="card"><h2>Прогноз набора</h2><div class="bm-metrics">${metric('Темп в неделю','','bm-rate')}${metric('Ориентир','','bm-date')}${metric('ккал в день','','bm-kcal')}${metric('Белок, г','','bm-protein')}</div>
    <p class="muted">Сценарий при среднем наборе 0,2% текущей массы в неделю. Уточняй порции по тренду веса за 2–4 недели.</p></section>
    <section class="card"><h2>Расчётные обхваты</h2><div class="bm-metrics">${['Грудь','Плечо','Бедро'].map((x,i)=>metric(x,'','bm-c'+i)).join('')}</div>
    <details><summary>Исходные замеры при 95 кг</summary><p class="muted">Стартовые значения условные. Введи свои замеры в сантиметрах. Прогноз сохраняет пропорции тела и постоянный рост.</p>
    <form id="bm-base" class="bm-edit">${['Грудь','Плечо','Бедро'].map((x,i)=>`<label>${x}<input required type="number" step=".1" min="10" max="250" value="${b.measurements[i]}"></label>`).join('')}<button>Сохранить замеры</button></form></details></section></div>`;
    const range=el('bm-range');
    function update(){
      const g=Number(range.value), rate=w*.002, eta=new Date();
      eta.setDate(eta.getDate()+Math.ceil(Math.max(0,g-w)/rate*7));
      const macros=totals(meals(g,w));
      el('bm-figure').setAttribute('transform',`scale(${Math.sqrt(g/95)} 1)`);
      el('bm-baseline').setAttribute('transform',('scale(' + Math.sqrt(w / 95) + ' 1)'));
      el('bm-goal').textContent=decimal(g)+' кг';el('bm-rate').textContent=decimal(rate*1000)+' г';
      el('bm-date').textContent=g<=w?'Достигнут':eta.toLocaleDateString('ru-RU',{month:'short',year:'numeric'});
      el('bm-kcal').textContent=round(macros[0]);el('bm-protein').textContent=round(macros[1]);
      b.measurements.forEach((v,i)=>el('bm-c'+i).textContent=decimal(v*Math.sqrt(g/95))+' см');
    }
    let frame=0;
    range.oninput=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(range.isConnected)update();});};
    range.onchange=()=>{b.goal=Number(range.value);save();};
    el('bm-base').onsubmit=e=>{e.preventDefault();b.measurements=[...e.target.querySelectorAll('input')].map(n=>Number(n.value));save();update();toast('Замеры сохранены');};
    update();
  };
  window.foodView=()=>{
    const renderedDate=today();
    const b=state(), day=daily(), w=currentWeight(), list=meals(b.goal,w);
    const actual=list.map((m,i)=>day.meals[i]||m), plan=totals(actual), eaten=totals(day.meals);
    const liters=Math.max(4,4*w/95), supps=b.supplements;
    el('view').innerHTML=style+`<div class="bm-food"><h1>Питание</h1><section class="card"><p class="eyebrow">Рацион · цель ${decimal(b.goal)} кг</p><h2>${round(eaten[0])} / ${round(plan[0])} ккал</h2>
    <progress aria-label="Выполнение рациона" max="${plan[0]}" value="${eaten[0]}"></progress><div class="bm-metrics">${['Белки','Жиры','Углеводы'].map((l,i)=>metric(l,round(eaten[i+1])+' / '+round(plan[i+1])+' г')).join('')}</div><small>Серия полных дней · ${foodStreak()}</small></section>
    ${actual.map((m,i)=>`<section class="card"><p class="eyebrow">${menu[i][0]} · ${round(m.kcal)} ккал</p><h2>${menu[i][1]}</h2><details><summary>Порция и состав</summary><ul>${menu[i][2].map(([name],j)=>`<li>${name} · ${m.grams[j]} г</li>`).join('')}</ul><small>Б ${round(m.macros[0])} · Ж ${round(m.macros[1])} · У ${round(m.macros[2])} г</small></details>
    <div class="bm-actions"><button class="${day.meals[i]?'':'primary'}" data-meal="${i}" aria-pressed="${!!day.meals[i]}">${day.meals[i]?'Приём отмечен':'Отметить приём'}</button>${day.meals[i]?`<select data-appetite="${i}" aria-label="Ощущения после еды">${['Как зашло?','Легко','Комфортно','Тяжело'].map((l,j)=>`<option value="${j}" ${day.appetite[i]===j?'selected':''}>${l}</option>`).join('')}</select>`:''}</div></section>`).join('')}
    <section class="card"><p class="eyebrow">Гидратация</p><h2>${(day.water/1000).toLocaleString('ru-RU',{maximumFractionDigits:2})} / ${decimal(liters)} л</h2><progress aria-label="Выпито воды" max="${round(liters*1000)}" value="${day.water}"></progress><div class="bm-actions">${[250,500,-250].map(n=>`<button data-water="${n}">${n>0?'+':''}${n} мл</button>`).join('')}</div></section>
    <section class="card"><h2>Добавки и витамины</h2>${supps.length?'':'<p class="muted">Добавь свой препарат и время приёма.</p>'}${supps.map((v,i)=>`<div class="bm-sub"><button data-check="${i}" aria-pressed="${!!day.checks[v.id]}">${day.checks[v.id]?'Принято · ':''}${esc(v.name)}<small>${esc(v.time)}</small></button><button data-edit="${i}">Изменить</button></div>`).join('')}
    <form id="bm-supp" class="bm-edit"><label>Название и порция<input maxlength="90" required name="title"></label><label>Расписание<input maxlength="60" name="schedule" required placeholder="Например, с завтраком"></label><div class="bm-actions"><button class="primary" id="bm-submit">Добавить</button><button id="bm-remove" type="button" hidden>Удалить</button></div></form></section></div>`;
    const refresh=()=>{save();foodView();};
    const root=el('view');
    const freshDay=e=>{if(today()!==renderedDate){e.preventDefault();e.stopImmediatePropagation();foodView();toast('Открыт новый день');}};
    const panel=root.querySelector('.bm-food');
    ['click','change','submit'].forEach(type=>panel.addEventListener(type,freshDay,true));
    root.querySelectorAll('[data-meal]').forEach(bt=>bt.onclick=()=>{
      const i=+bt.dataset.meal;
      if(day.meals[i]){day.meals[i]=null;day.appetite[i]=0;}
      else {const {grams,macros,kcal}=list[i];day.meals[i]={grams,macros,kcal};}
      refresh();
    });
    root.querySelectorAll('[data-appetite]').forEach(s=>s.onchange=()=>{day.appetite[+s.dataset.appetite]=+s.value;save();});
    root.querySelectorAll('[data-water]').forEach(bt=>bt.onclick=()=>{day.water=Math.max(0,Math.min(30000,day.water+Number(bt.dataset.water)));refresh();});
    root.querySelectorAll('[data-check]').forEach(bt=>bt.onclick=()=>{const id=supps[+bt.dataset.check].id;day.checks[id]=!day.checks[id];refresh();});
    let editing=-1;
    const form=el('bm-supp'), title=form.elements.namedItem('title'), schedule=form.elements.namedItem('schedule');
    root.querySelectorAll('[data-edit]').forEach(bt=>bt.onclick=()=>{editing=+bt.dataset.edit;title.value=supps[editing].name;schedule.value=supps[editing].time;el('bm-submit').textContent='Сохранить';el('bm-remove').hidden=false;title.focus();});
    el('bm-remove').onclick=()=>{if(editing>=0 && confirm('Удалить пункт из расписания?')){supps.splice(editing,1);refresh();}};
    form.onsubmit=e=>{e.preventDefault();const name=title.value.trim(),time=schedule.value.trim();if(!name||!time)return;
      if(editing>=0)Object.assign(supps[editing],{name,time});
      else supps.push({id:'s'+crypto.randomUUID().replaceAll('-',''),name,time});refresh();};
  };
  window.validateBody=b=>{
    const num=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
    const vec=(x,n,min,max)=>Array.isArray(x)&&x.length===n&&x.every(v=>num(v,min,max));
    const obj=x=>x && typeof x==='object'&&!Array.isArray(x);
    if(!obj(b)||!num(b.goal,95,140)||!vec(b.measurements,3,10,250)||!Array.isArray(b.supplements)||!obj(b.days))return false;
    if(!b.supplements.every(v=>obj(v)&&/^s[a-f0-9]{32}$/.test(v.id)&&typeof v.name==='string'&&v.name.length<=90&&typeof v.time==='string'&&v.time.length<=60))return false;
    return Object.entries(b.days).every(([date,d])=>/^\d{4}-\d\d-\d\d$/.test(date)&&obj(d)&&num(d.water,0,30000)&&vec(d.appetite,4,0,3)&&obj(d.checks)&&Object.entries(d.checks).every(([k,v])=>/^s[a-f0-9]{32}$/.test(k)&&typeof v==='boolean')&&Array.isArray(d.meals)&&d.meals.length===4&&d.meals.every((m,i)=>m===null||(obj(m)&&vec(m.grams,menu[i][2].length,1,10000)&&vec(m.macros,3,0,10000)&&num(m.kcal,0,100000))));
  };
})();




