'use strict'
;(()=>{
const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>Array.from(p.querySelectorAll(s))
const main=$('main'), data=JSON.parse($('#bureau-data').textContent)
const local=location.protocol==='file:'&&data.bundled, start=document.body.dataset.page
const pfx='sparrow.guide.v1.', ram=new Map()
let page=start,toastTimer,scope,mirror
const toast=t=>{const el=$('#toast');el.hidden=false;el.textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3200)}
function get(id){
 try{return JSON.parse(localStorage.getItem(pfx+id))}catch{return ram.get(id)}
}
function put(id,v){
 ram.set(id,v)
 try{localStorage.setItem(pfx+id,JSON.stringify(v))}catch{toast('Прогресс доступен только на этой странице')}
}
function readList(id,accept){
 const x=get(id)
 return Array.isArray(x)?[...new Set(x.filter(accept))]:[]
}
const bookmarks=()=>readList('book',s=>data.docs.some(d=>d.slug===s))
const found=()=>readList('chests',n=>Number.isInteger(n)&&n>=0&&n<6)
const stones=()=>readList('tiles',n=>Number.isInteger(n)&&n>=1&&n<=16).slice(0,5)
function badges(){
 const list=bookmarks(),container=$('[data-total]')
 container.hidden=!list.length;container.textContent=list.length
 for(const el of $$('[data-save]')){
   const yes=list.includes(el.dataset.save)
   el.setAttribute('aria-pressed',String(yes))
   el.title=yes?'Убрать из закладок':'Добавить в закладки'
   el.setAttribute('aria-label',el.title+' – '+data.docs.find(d=>d.slug===el.dataset.save).title)
 }
 if(page==='saved'){
   for(const g of $$('.guidecard'))g.hidden=!list.includes(g.dataset.card)
   $('#no-saved').hidden=!!list.length
 }
 progress()
}
function tracker(){
 const box=$('.tracker')
 if(!box)return
 const common=$('[data-common]'),rare=$('[data-rare]'),missing=$('#missing')
 const update=()=>{
   const list=found(),n=list.filter(i=>i<5).length,last=list.includes(5)
   common.textContent=n+'/5';rare.textContent=Number(last)+'/1'
   $$('.tracker input[data-chest]').forEach((el,i)=>{
     el.checked=list.includes(i)
     const li=el.closest('li')
     li.hidden=missing.checked&&el.checked;li.classList.toggle('done',el.checked)
   })
   const hint=$('[data-hint]')
   hint.textContent=n===5?(last?'Все шесть отмечены.':'Остался изысканный сундук за воротами.'):n===4?'Сверь последнее место – '+$('[data-row]:not(.done) label').textContent.replace(/^\s*\d+\s*/,'').trim()+'.':''
   hint.hidden=!hint.textContent;progress()
 }
 missing.onchange=update
 for(const el of $$('[data-chest]'))el.onchange=()=>{
   const list=found(),i=Number(el.dataset.chest)
   put('chests',el.checked?[...list,i]:list.filter(v=>v!==i));update()
 }
 $('[data-reset=chests]').onclick=()=>{if(found().length&&!confirm('Снять отметки со всех сундуков?'))return;missing.checked=false;put('chests',[]);update()}
 update()
}
function tiles(){
 const box=$('.tiles-game'); if(!box)return
 const cells=$$('[data-cell]'), answer=[4,6,8,11,16], reply=$('[data-reply]'),reveal=$('[data-reveal]')
 let mode='input'
 function draw(){
  progress()
  const mine=stones(),shown=mode==='solution'?answer:mine
  const wrong=mine.filter(n=>!answer.includes(n))
  for(const [i,b] of cells.entries()){
   const set=shown.includes(i+1)
   b.setAttribute('aria-pressed',String(set));b.disabled=mode==='solution'
   b.classList.toggle('mistake',mode==='review'&&wrong.includes(i+1))
  }
  $('[data-stones]').textContent=mode==='solution'?'Куда класть камни':'Камни · '+mine.length+'/5'
  $('[data-check]').hidden=mode==='solution'
  reveal.textContent=mode==='solution'?'Вернуться к своим':'Показать решение'
  reply.textContent=mode==='solution'?'Плиты 4, 6, 8, 11 и 16. Твоя раскладка сохранена.':
   mode==='review'?(wrong.length?(wrong.length===1?'Убери камень с плиты ':'Убери камни с плит ')+wrong.join(', ')+'. Сверь рисунок с окнами.':mine.length===5?'Всё совпало. Теперь можно забрать статую.':!mine.length?'Сначала выбери плиты с камнями.':'Пока верно. Осталось поставить '+(5-mine.length)+' из 5.'):
   mine.length===5?'Проверь схему или нажми на камень, чтобы убрать его.':'Один клик ставит камень, второй убирает.'
 }
 for(const [i,b] of cells.entries())b.onclick=()=>{
  const list=stones(),n=i+1
  if(!list.includes(n)&&list.length>=5){reply.textContent='Все пять уже на поле. Сначала убери лишний камень.';return}
  put('tiles',list.includes(n)?list.filter(x=>x!==n):[...list,n]);mode='input';draw()
 }
 $('[data-check]').onclick=()=>{mode='review';draw()}
 reveal.onclick=()=>{mode=mode==='solution'?'input':'solution';draw()}
 $('[data-reset=tiles]').onclick=()=>{if(!stones().length||confirm('Убрать свои камни с поля?')){mode='input';put('tiles',[]);draw()}}
 draw()
}
function feedback(){
 if(!$('#clue'))return
 const text=$('#clue'),topic=$('#topic'),loc=$('#place'),panel=$('#letter'),out=$('#message')
 const previous=data.docs.find(x=>x.slug===scope)
 if(previous){loc.value=previous.title;topic.selectedIndex=1}
 if(mirror&&!previous){text.value=mirror.text;topic.value=mirror.topic;loc.value=mirror.place}
 for(const el of [text,loc,topic])el.oninput=()=>{panel.hidden=true;mirror={text:text.value,place:loc.value,topic:topic.value}}
 $('[data-clear-message]').onclick=()=>{loc.value='';topic.selectedIndex=0;text.value='';panel.hidden=true;mirror=null;text.focus()}
 $('[data-compose]').onclick=()=>{
  if(!text.value.trim()){toast('Напиши хотя бы пару слов о находке');text.focus();return}
  out.value=['Улика · '+topic.value,loc.value.trim(),text.value.trim()].filter(Boolean).join('\n\n')
  panel.hidden=false;out.focus()
 }
 $('[data-copy]').onclick=async()=>{
  out.focus();out.select()
  try{await navigator.clipboard.writeText(out.value);toast('Скопировано. Теперь вставь письмо в диалог ВК.')}
  catch{toast('Текст выделен. Скопируй его через меню браузера.')}
 }
}
function entered(){
 try{const a=JSON.parse(localStorage.getItem('sparrow.bureau.courtyard.v1'))?.state?.current
 return Array.isArray(a)&&a.length===4?a.filter(n=>Number.isInteger(n)&&n>=0&&n<=3).length:0}catch{return 0}
}
function progress(directions=entered()){
 const n=found().length, blocks=stones().length
 let opened=false
 try{opened=directions===4&&JSON.parse(localStorage.getItem('sparrow.bureau.courtyard.v1'))?.state?.opened===true}catch{}
 const status={chests:n+'/6 найдено',tiles:blocks+'/5 на поле',statues:opened?'Ворота открыты':directions+'/4 введено'}
 for(const e of $$('[data-status]'))e.textContent=status[e.dataset.status]
 const t=$('[data-progress=past]')
 if(t){
  t.dataset.copy??=t.textContent
  t.textContent=n||blocks||directions?'Сундуки '+n+'/6 · Плиты '+blocks+'/5'+(opened?' · Ворота открыты':' · Статуи '+directions+'/4'):t.dataset.copy
 }
}
document.addEventListener('sparrow-turn',e=>progress(e.detail))
function stages(){
 const store='stage'
 for(const d of $$('.stage')){
  $('summary',d).onclick=ev=>ev.preventDefault()
  d.ontoggle=()=>{
   const tab=$('[data-stage='+d.id.slice(4)+']')
   if(d.open){tab.setAttribute('aria-current','step');put(store,d.id)}
   else tab.removeAttribute('aria-current')
  }
 }
 if($('#use-chests')&&!location.hash.includes('use-')){
  const id=get(store)
  const d=data.legacy.some(s=>'use-'+s===id)?document.getElementById(id):$('#use-chests')
  d.open=true
 }
}
function attachChecks(){
 for(const d of $$('[data-tick]')){
   const list=$$('input',d),key='steps.'+d.dataset.tick
   const keep=readList(key,n=>Number.isInteger(n)&&n>=0&&n<list.length)
   const draw=()=>{
    const done=list.flatMap((e,i)=>e.checked?[i]:[])
    $('[data-sum]',d).textContent=done.length+' / '+list.length
    return done
   }
   list.forEach((v,i)=>{v.checked=keep.includes(i);v.onchange=()=>put(key,draw())})
   draw()
 }
}
function picker(){
 for(const g of $$('[data-choose]')){
  const key='hint.'+g.dataset.choose
  const activate=i=>{
   for(const [j,btn] of $$('[data-option]',g).entries()){
    btn.setAttribute('aria-pressed',String(j===i))
    document.getElementById('tip-'+j).hidden=j!==i
   }
  }
  $$('[data-option]',g).forEach((b,i)=>b.onclick=()=>{const v=b.getAttribute('aria-pressed')==='true'?null:i;activate(v);put(key,v)})
  activate(get(key))
 }
}
function planner(){
 const fields=$$('[data-note]')
 if(!fields.length)return
 const prev=get('press')||{}
 const display=()=>{
  const vals=Object.fromEntries(fields.map(s=>[s.dataset.note,s.value]))
  const n=Number(vals.other)+fields.filter(s=>s.value==='ready').length
  $('[data-notes]').textContent=n>4?'Хватит на номер':'Заметки · '+n+' из 4'
  $$('.issuecount i').forEach((el,i)=>el.classList.toggle('filled',n>i))
  const next=fields.find(s=>s.value==='wait')?.closest('.note')?.querySelector('a')
  $('[data-issue]').textContent=n>=4?(n===4?'Полоса заполнится целиком. Проверь порядок перед печатью.':'Хватит на номер. Выбери четыре заметки, остальные оставь на потом.'):('До номера '+['','осталась 1 заметка','осталось 2 заметки','осталось 3 заметки','осталось 4 заметки'][4-n]+'.'+(!next?' Проверь другие поручения с заметками в наградах.':''))
  const a=$('[data-next]')
  a.textContent=n>=4?'Перейти к вёрстке →':next?'За заметкой – '+next.textContent:'Проверить меню →'
  a.href=n>=4?'#layout':next?next.getAttribute('href'):'#menu'
  return vals
 }
 for(const s of fields){
  const v=prev[s.dataset.note]
  if(Array.from(s.options).some(o=>o.value===v))s.value=v
  s.onchange=()=>put('press',display())
 }
 display()
}
function codes(){
 const input=$('[data-key]')
 if(!input)return
 const rows=$$('[data-lock]'),field=$('[data-region]'),toggle=$('[data-closed]'),more=$('[data-more]')
 const all=$$('[data-opened]'),list=readList('unlocked',n=>Number.isInteger(n)&&n>=0&&n<rows.length)
 let limit=5
 const draw=()=>{
  const words=clean(input.value).split(' ').filter(Boolean)
  const matches=rows.filter((row,i)=>{
   const hay=clean(row.dataset.hay)
   return (!field.value||row.dataset.lock===field.value)&&!(toggle.checked&&all[i].checked)&&words.every(w=>hay.includes(w)||w.length>3&&hay.includes(w.slice(0,-1)))
  })
  rows.forEach(row=>row.hidden=!matches.slice(0,limit).includes(row))
  $('[data-lockcount]').textContent='Найдено '+matches.length+' · Открыто '+all.filter(e=>e.checked).length+'/'+rows.length
  $('[data-empty]').hidden=!!matches.length;more.hidden=matches.length<=limit
  if(!more.hidden)more.textContent='Ещё '+Math.min(6,matches.length-limit)+' · осталось '+(matches.length-limit)
 }
 all.forEach((b,i)=>{
  b.checked=list.includes(i)
  b.onchange=()=>{put('unlocked',all.flatMap((v,k)=>v.checked?[k]:[]));draw()}
 })
 field.onchange=toggle.onchange=input.oninput=()=>{limit=5;draw()}
 more.onclick=()=>{limit+=6;draw()}
 $('[data-unfilter]').onclick=()=>{field.value=input.value='';toggle.checked=false;limit=5;draw()}
 for(const row of rows)row.revealLock=()=>{
  field.value=row.dataset.lock;input.value='';toggle.checked=false;limit=rows.length;draw()
  $('details',row).open=true
 }
 draw()
}

function plates(){
 for(const box of $$('[data-series]')){
  const buttons=$$('[data-slide]',box)
  for(const button of buttons)button.onclick=()=>{
    for(const node of buttons){
      node.setAttribute('aria-pressed',String(node===button))
      document.getElementById(node.getAttribute('aria-controls')).hidden=node!==button
    }
  }
 }
}

// Чистые расчёты одинаковы в экспортированном сайте и проверках перед публикацией.
function budget(kind,used,shots,gems){
 const max=kind==='hero'?100:80
 const need=max-used, price=Math.max(0,need-shots)*160
 return {max,need,price,missing:Math.max(0,price-gems)}
}
function recovery(kind,amount,goal,tick){
 const limit=kind==='power'?240:300,step=kind==='power'?6:24
 const missing=Math.max(0,goal-amount)
 return {limit,step,missing,minutes:missing?(missing-1)*step+(tick??step):0}
}
function postal(count,levels){
 const level=levels.filter(n=>n<=count).length
 return {level,remain:(levels[level]??count)-count,detector:Math.max(0,22-count)}
}
function parcelsLeft(skip){
 const remaining=[[0,0],[1,0],[1,1],[0,1]].filter((_,i)=>i!==skip)
 const large=remaining.filter(r=>r[0]).length,heavy=remaining.filter(r=>r[1]).length
 return {large,heavy,match:large===1&&heavy===1}
}
function benthamStock(start,hits,guards){
 const gross=start+2*hits,before=Math.min(gross,6),left=before-guards
 return {before,left,over:Math.max(gross-6,0),ready:left===6,valid:left>=0}
}
function cinderHeat(start,next){
 const trace=[]
 let total=start,slot=next
 while(total<120 && trace.length<4){
  const gain=slot===4?60:20
  total=Math.min(120,total+gain)
  trace.push({slot,total})
  slot=slot%4+1
 }
 return trace
}
function calculators(){
 const c=$('[data-calc]')
 if(!c)return
 const key=c.dataset.calc,fields=$$('input,select',c),boxButtons=$$('[data-box]',c),progress=$('progress',c)
 const ns='counter.'+key,keep=['banner','parcels','grid'].includes(key)
 const initial=Object.fromEntries(fields.map(x=>[x.name,x.value]))
 const el=Object.fromEntries(fields.map(x=>[x.name,x]))
 const nodes=JSON.parse(c.dataset.nodes||'[]')
 const nf=n=>n.toLocaleString('ru-RU'),chosen=()=>el.kind?.value
 let box=-1
 const report=(title,body='',value,max=1)=>{
   $('[data-total-line]',c).textContent=title
   $('[data-detail]',c).textContent=body
   progress.hidden=value===undefined
   if(!progress.hidden){progress.max=max;progress.value=value}
 }
 function setMax(k,n){
   el[k].dataset.max=n
   el[k].placeholder=el[k].dataset.min+'–'+n
 }
 function listNodes(){
   if(!el.node)return
   const region=el.district.value
   el.node.replaceChildren(new Option(region?'Выбери ориентир':'Сначала выбери район',''))
   el.node.disabled=!region
   nodes.forEach(([district,name,metres],i)=>{
     if(district===region)el.node.add(new Option(name+' · '+metres+' м',String(i)))
   })
 }
 function show(){
  const hero=chosen()==='hero',power=chosen()==='power'
  if(key==='banner'){
    setMax('used',hero?99:79)
    $('[data-label=shots]',c).textContent=hero?'Выстрелы суждения':'Выстрелы дедукции'
  }
  if(key==='energy'){setMax('goal',power?240:300);setMax('tick',power?6:24)}
  for(const x of fields)x.removeAttribute('aria-invalid')
  const nums={}
  for(const x of fields.filter(f=>f.type==='text')){
   const raw=x.value.trim(),min=+x.dataset.min,max=+x.dataset.max
   if(!raw&&x.name==='tick')continue
   if(!raw&&['used','given','amount'].includes(x.name))return report('Начни с текущего значения',x.name==='used'?'Укажи перенесённый прогресс. Для нового цикла введи 0.':'Можно ввести 0.')
   if(!/^[0-9]+$/.test(raw)||+raw<min||+raw>max){
    x.setAttribute('aria-invalid','true')
    return report('Проверь поле «'+$('[data-label='+x.name+']',c).textContent+'»','Нужно целое число от '+nf(min)+' до '+nf(max)+'.')
   }
   nums[x.name]=+raw
  }
  if(key==='cinderella'){
   const v=nums.heat,steps=cinderHeat(v,+el.next.value),n=steps.length
   if(!n)return report('Уже 120 из 120','Удерживай базовую атаку. Приём потратит весь перегрев.',120,120)
   const pos=steps.map(s=>s.slot+'-й → '+s.total).join('   ·   ')
   report('Ещё '+n+' '+plural(n,['попадание','попадания','попаданий'])+' до 120',pos+'. Как только шкала заполнится, удерживай базовую атаку. Считаем попадания без промахов, пока действует закалка.'+(steps.some((s,i)=>i>0&&s.slot===1)?' Понадобится начало следующей серии.':''),v,120)
  }else if(key==='banner'){
   const {used,shots,gems}=nums,{need,max,price,missing}=budget(chosen(),used,shots,gems)
   report('До гаранта – максимум '+need+' '+plural(need,['попытка','попытки','попыток']),
    (price?'После выстрелов понадобится до '+nf(price)+' кр. ':'Выстрелов уже достаточно. ')+(missing?'Не хватает '+nf(missing)+' кр.':'В запасе останется минимум '+nf(gems-price)+' кр.')+' Это расчёт на одну копию.',used,max)
  }else if(key==='energy'){
   const {amount,goal,tick}=nums,{minutes,missing}=recovery(chosen(),amount,goal,tick)
   const time=[minutes>=1440?Math.trunc(minutes/1440)+' дн.':'',Math.trunc(minutes%1440/60)?Math.trunc(minutes%1440/60)+' ч':'',minutes%60?minutes%60+' мин':''].filter(Boolean).join(' ')
   report(!missing?'Уже хватает':(tick?'Осталось ':'Осталось до ')+time,!missing?'Сверх цели – '+nf(amount-goal)+' ед.':'До цели не хватает '+missing+' ед. При непрерывном восстановлении '+(tick?'ориентир – ':'хватит не позднее ')+new Date(Date.now()+minutes*60000).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' по времени устройства.',Math.min(amount,goal),goal)
  }else if(key==='bentham'){
   const {before,left,over,ready,valid}=benthamStock(+el.stock.value,+el.hits.value,+el.guards.value)
   if(!valid)return report('Проверь расход','После навыка было только '+before+' из 6. Укажи удары парированием в этом круге до начала серии.')
   const cap=over?'Сверх лимита – '+over+'. ':''
   report(ready?'Готово · 6 из 6':'Активы · '+left+' из 6',
    cap+(ready?'Очертить круг можно удержанием атаки. Продолжай держать кнопку до расхода всех шести активов подряд.':'Не хватает '+(6-left)+'. '+(left>=4?'Следующего попадания навыком хватит, чтобы заполнить запас.':'Попадания навыка дают по два актива. Накопи шесть до удержания атаки.')),left,6)
  }else if(key==='parcels'){
   const {given,held}=nums,total=given+held
   if(total>148)return report('Проверь общее количество','В городе 148 находок. Посылки в рюкзаке не включай в число уже сданных.')
   const thresholds=c.dataset.rewards.split(',').map(Number)
   const {level,remain,detector}=postal(total,thresholds)
   const now=postal(given,thresholds).level
   report((held?'После сдачи – ':'Сейчас – ')+(level?'уровень '+level:'до первого уровня '+remain),
    (held?'Текущий уровень – '+now+'. ':'')+(remain?'До уровня '+(level+1)+' останется '+remain+' шт. ':'Все уровни закрыты. ')+(detector?'До рецепта локатора – '+detector+' шт.':given<22?'После сдачи забери рецепт за 4-й уровень.':'Рецепт локатора доступен с 4-го уровня.'),Math.min(147,total),147)
  }else if(key==='grid'){
   const row=el.node.value!==''?nodes[+el.node.value]:null
   if(!row||row[0]!==el.district.value)return report('В справочнике – '+nodes.length+' точки','Если рядом несколько сундуков, сравни расстояние от ориентира до своего.')
   const [district,landmark,distance,range,height]=row
   report(height?'Ищи примерно на '+Math.abs(height)+' м '+(height>0?'выше':'ниже'):'Ищи на высоте сундука',
    'От сундука до ядра по горизонтали около '+range+' м. Ориентир – '+landmark+', '+distance+' м до сундука. '+(height>3?'Проверь ближайший балкон или крышу.':height<0?'Загляни за край площадки.':'Сначала осмотри свой ярус.'))
  }else if(key==='delivery'){
   boxButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===box)))
   if(box<0)return report('Выбери лишнюю коробку','Внизу появятся данные об остальных трёх.')
   const {large,heavy,match}=parcelsLeft(box)
   report(match?'Накладная сошлась':'Попробуй другую коробку','Осталось больших – '+large+', маленьких – '+(3-large)+'. Тяжёлых – '+heavy+', лёгких – '+(3-heavy)+'. '+(match?'У курьера выбери большую тяжёлую коробку внизу стопки.':(large>1?'Больших на одну больше. ':'')+(heavy>1?'Тяжёлых на одну больше.':'')))
  }
 }
 function plural(n,forms){
  return forms[n%100>10&&n%100<15?2:n%10===1?0:n%10>=2&&n%10<=4?1:2]
 }
 function restore(v){
  for(const f of fields){
   if(f.name==='node')listNodes()
   const t=v?.[f.name]
   f.value=typeof t==='string'&&t.length<100?t:initial[f.name]
   if(f.selectedIndex===-1)f.value=initial[f.name]
  }
 }
 // Храним выстрелы и счётчики героя и мотива раздельно.
 const oldSlots=key==='banner'?get(ns+'.slots'):null
 const slots=oldSlots&&typeof oldSlots==='object'?oldSlots:{}
 if(keep)restore(get(ns))
 let last=chosen()
 function persist(){
  if(!keep)return
  put(ns,Object.fromEntries(fields.map(f=>[f.name,f.value])))
  if(key==='banner'){
   slots[chosen()]={used:el.used.value,shots:el.shots.value}
   put(ns+'.slots',slots)
  }
 }
 function onChange(ev){
  if(ev.target===el.district)listNodes()
  if(key==='banner'&&last!==chosen()){
   last=chosen()
   el.used.value=slots[last]?.used??''
   el.shots.value=slots[last]?.shots??'0'
  }
  if(key==='energy'&&last!==chosen()){
   last=chosen();el.tick.value='';el.goal.value=last==='power'?'60':'300';el.amount.value=''
  }
  show();persist()
 }
 for(const f of fields)f.addEventListener(f.type==='text'?'input':'change',onChange)
 boxButtons.forEach((b,i)=>b.onclick=()=>{box=i;show()})
 $('[data-reset-calc]',c).onclick=()=>{
  box=-1
  if(key==='banner'){el.used.value='';el.shots.value='0';el.gems.value='0'}
  else restore(initial)
  last=chosen();show();persist()
 }
 show()
}

;(()=>{
 const key='sparrow.guide.v1.coffeecase'
 const ready=new WeakSet()
 const norm=s=>s.toLowerCase().replace(/ё/g,'е').trim()
 let backup=[]
 function mount(){
  const root=document.querySelector('.coffee-case')
  if(!root||ready.has(root))return
  ready.add(root)
  const one=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)]
  const boxes=all('[data-cc-found]'),rows=all('[data-cc-row]'),find=one('[data-cc-search]'),miss=one('[data-cc-missing]')
  const saveLine=one('[data-cc-save]'),clear=one('[data-cc-clear]')
  const local='Отметки хранятся в этом браузере.'
  saveLine.textContent=local
  let stored
  try{stored=JSON.parse(localStorage.getItem(key))}
  catch{stored=backup;saveLine.textContent='Отметки доступны до закрытия страницы.'}
  for(const item of boxes)item.checked=Array.isArray(stored)&&stored.includes(item.dataset.ccFound)
  function save(){
   backup=boxes.filter(b=>b.checked).map(b=>b.dataset.ccFound)
   try{localStorage.setItem(key,JSON.stringify(backup));saveLine.textContent=local}
   catch{saveLine.textContent='Отметки доступны до закрытия страницы.'}
  }
  function filter(){
   const query=norm(find.value).split(/\s+/)
   let visible=0
   rows.forEach((row,i)=>{
    const words=norm(row.dataset.ccWords)
    row.hidden=(miss.checked&&boxes[i].checked)||!query.every(q=>words.includes(q))
    if(!row.hidden)visible++
   })
   const empty=one('[data-cc-empty]')
   empty.hidden=visible!==0
   empty.querySelector('p').textContent=boxes.every(b=>b.checked)&&miss.checked?'Все семь улик отмечены.':'Совпадений нет. Попробуй короткое слово или убери фильтр.'
  }
  function stats(){
   const count=boxes.filter(b=>b.checked&&b.dataset.ccFound!=='talk').length
   const talk=Number(one('[data-cc-found="talk"]').checked)
   one('[data-cc-count]').textContent='Осмотр '+count+'/6 · Разговор '+talk+'/1'
   one('progress').value=count+talk
   one('[data-cc-status]').textContent=count===6
    ?(talk?'Все семь отмечены. Если дело ещё открыто, перейди к доске.':'Осталось расспросить Гинкго за стойкой.')
    :count===5?'Одна точка осталась. Выбери «Только пропущенные».':'Отмечай найденные в игре карточки. Для каждой есть два уровня подсказки.'
   clear.disabled=count+talk===0
   clear.textContent='Сбросить отметки'
   filter()
  }
  boxes.forEach(b=>b.addEventListener('change',()=>{
   save();stats()
   if(miss.checked&&b.checked)(boxes.find(i=>!i.closest('[data-cc-row]').hidden)||miss).focus({preventScroll:true})
  }))
  find.addEventListener('input',filter)
  miss.addEventListener('change',filter)
  one('[data-cc-all]').onclick=()=>{miss.checked=false;find.value='';filter();find.focus({preventScroll:true})}
  clear.onclick=()=>{
   if(clear.textContent!=='Подтвердить сброс'){clear.textContent='Подтвердить сброс';return}
   boxes.forEach(b=>b.checked=false)
   all('[data-cc-row] details').forEach(d=>d.open=false)
   miss.checked=false;find.value='';save();stats()
  }
  clear.addEventListener('blur',()=>{clear.textContent='Сбросить отметки'})
  stats()
  function show(id){
   for(const p of all('[data-cc-panel]'))p.hidden=p.dataset.ccPanel!==id
   for(const b of all('[data-cc-nav]'))b.setAttribute('aria-pressed',String(b.dataset.ccNav===id))
  }
  all('[data-cc-nav]').forEach(b=>b.onclick=()=>show(b.dataset.ccNav))
  all('[data-cc-next]').forEach(b=>b.onclick=()=>{
   show(b.dataset.ccNext)
   const nav=one('[data-cc-nav][aria-pressed="true"]')
   nav.focus({preventScroll:true});nav.scrollIntoView?.({block:'nearest'})
  })
  all('[data-cc-stage]').forEach(b=>b.onclick=()=>{
   for(const item of all('[data-cc-stage]'))item.setAttribute('aria-pressed',String(item===b))
   for(const tip of all('[data-cc-tip]'))tip.hidden=tip.dataset.ccTip!==b.dataset.ccStage
  })

  // Доска моделирует выбранную версию. Отметки осмотра меняет только читатель.
  const cards=all('[data-cc-card]'),check=one('[data-cc-test]'),back=one('[data-cc-back]')
  const question=one('[data-cc-question]'),text=one('[data-cc-message]'),prompts=one('[data-cc-prompts]')
  const picked=new Set()
  let phase
  function select(message){
   const required=phase==='pair'?2:1,full=picked.size===required
   for(const b of cards){
    const selected=picked.has(b.dataset.ccCard)
    b.setAttribute('aria-pressed',String(selected));b.disabled=full&&!selected
   }
   check.disabled=!full
   text.textContent=message||(full?'Выбор готов. Чтобы заменить карточку, нажми на неё ещё раз.':phase==='pair'?'Выбери две улики. Выбрано '+picked.size+' из 2.':'Выбери одну улику.')
   one('[data-cc-found-pair]').textContent=cards.filter(b=>picked.has(b.dataset.ccCard)).map(b=>b.textContent).join(' + ')
  }
  function step(next,first=false){
   phase=next
   const pair=next==='pair',last=next==='last',done=!pair&&!last
   picked.clear()
   one('[data-cc-title]').textContent={
    pair:'Что произошло с посетительницей?',
    last:'Как можно было предугадать её выбор чашки?',
    true:'Ловушка для левши · верная версия',
    other:'Трагедия с тортом · другая версия'
   }[next]
   prompts.hidden=done;check.hidden=done
   one('[data-cc-cards]').hidden=done
   back.textContent=done?'Проверить другую версию':pair?'Снять выбор':'К первой паре'
   check.textContent=pair?'Проверить пару':'Проверить улику'
   for(const d of prompts.querySelectorAll('details'))d.open=false
   for(const d of all('[data-cc-route]'))d.hidden=(d.dataset.ccRoute==='last')!==last
   one('[data-cc-hint]').textContent=pair?'Начни с того, что почувствовал при осмотре Элеоноры. С чем за столиком можно это связать? Есть две версии.':'Чем отличаются следы на чашках? Какая деталь на Элеоноре подскажет, какой рукой она держит чашку?'
   for(const b of cards)b.hidden=last&&['smell','cup'].includes(b.dataset.ccCard)
   select()
   if(done){
    text.textContent=next==='true'?'Часы на правом запястье подсказали детективу, что Элеонора левша. Следы помады по разные стороны от ручек объясняют, почему пострадала лишь одна гостья. Изложи вывод Кэтрин и поговори с обеими дамами на улице. Так открывается «Алый яд».':'Обе гостьи попробовали одинаковый десерт. Версия с тортом даёт отдельный финал и не открывает «Алый яд». Чтобы увидеть другую развязку в игре, изложи вывод, вернись к делу и выбери «Начать заново».'
    one('[data-cc-found-pair]').textContent=next==='true'?'Запах + чашки → часы':'Запах + торт'
   }
   if(!first){question.focus({preventScroll:true});question.scrollIntoView?.({block:'nearest'})}
  }
  for(const b of cards)b.onclick=()=>{
   const id=b.dataset.ccCard
   if(picked.has(id))picked.delete(id)
   else picked.add(id)
   select()
  }
  back.onclick=()=>step('pair')
  check.onclick=()=>{
   if(phase==='pair'&&picked.has('smell')){
    if(picked.has('cup'))return step('last')
    if(picked.has('cake'))return step('other')
   }
   if(phase==='last'&&picked.has('watch'))return step('true')
   select(phase==='pair'?'Эта пара не открывает развязку. Сними одну карточку и замени её или раскрой намёк.':'Эта улика не объясняет выбор чашки. Сними её и проверь ещё одну.')
   question.focus({preventScroll:true});question.scrollIntoView?.({block:'nearest'})
  }
  step('pair',true)
 }
 // При просмотре с диска оболочка меняет содержимое main без загрузки документа.
 function boot(){
  mount()
  if(location.protocol==='file:'&&document.querySelector('main'))new MutationObserver(mount).observe(document.querySelector('main'),{childList:true})
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true})
 else boot()
})();

// Число от 2 до 14 – достоинство карты. Второе число – номер масти.
function countGambit(cards,table,low=false){
 if(!cards.length)return null
 if(cards.length>5||new Set(cards.map(([r,s])=>r*4+s)).size!==cards.length||
    cards.some(([r,s])=>!Number.isInteger(r)||r<2||r>14||!Number.isInteger(s)||s<0||s>3))throw Error('Неверные карты')
 const num=new Map()
 for(const [r] of cards)num.set(r,1+(num.get(r)||0))
 const ranks=[...num.keys()].sort((a,b)=>a-b),hi=ranks.at(-1),max=Math.max(...num.values())
 const wheel=ranks.join()==='2,3,4,5,14'
 const straight=ranks.length===5&&(hi-ranks[0]===4||(wheel&&low))
 const flush=cards.length===5&&cards.every(([,s])=>s===cards[0][1])
 const pairs=[...num.values()].filter(n=>n===2).length
 const code=straight&&flush?8:max===4?7:max===3&&pairs?6:flush?5:straight?4:max===3?3:pairs===2?2:pairs?1:0
 const [name,base,mult,plus,more,drink]=table[code]
 const counted=cards.map(([r])=>code===0?r===hi:code>=4&&code!==7?true:num.get(r)===max)
 const sum=cards.reduce((n,[r],i)=>n+(counted[i]?(r===14?11:Math.min(r,10)):0),0)
 return {counted,name,base,mult,sum,wheel,score:(base+sum)*mult,raised:(base+sum+plus)*(mult+more),drink}
}
// Перебираем розыгрыши длиной до пяти. При одинаковом счёте сохраняем больше карт.
function bestGambit(cards,table,low=false,drink=-1,compare=true){
 if(!cards.length)return null
 if(cards.length>(compare?8:5)||new Set(cards.map(([r,s])=>r*4+s)).size!==cards.length)throw Error('Проверь раздачу')
 const ranked=new Map()
 let wheel=false
 const calc=indices=>{
  const result=countGambit(indices.map(i=>cards[i]),table,low)
  wheel=wheel||result.wheel
  const i=table.findIndex(a=>a[0]===result.name)
  const boosted=drink===i
  const total=boosted?result.raised:result.score
  const prev=ranked.get(i)
  if(prev&&(prev.total>total||prev.total===total&&prev.indices.length<=indices.length))return
  const counted=cards.map((_,j)=>result.counted[indices.indexOf(j)]===true)
  ranked.set(i,{...result,indices,total,counted,boosted,base:result.base+(boosted?table[i][3]:0),mult:result.mult+(boosted?table[i][4]:0)})
 }
 function walk(hand,next){
  if(hand.length)calc(hand)
  if(hand.length<5)for(let j=next;j<cards.length;j++)walk([...hand,j],j+1)
 }
 if(compare)walk([],0)
 else calc(cards.map((_,i)=>i))
 const [first,second]=[...ranked.values()].sort((a,b)=>b.total-a.total||a.indices.length-b.indices.length)
 return {...first,second,wheel}
}
function checkThreshold(rule,parts,raw){
 const [,prop,min,strict,effect]=rule,goal=(strict?'больше ':'от ')+min+'%'
 if(parts!==4)return ['Собрано '+parts+' из 4','Сначала надень все четыре части одного набора. Озарение в эти четыре не входит.']
 const v=raw.trim().replace(',','.')
 const cap=prop.startsWith('Шанс')?100:999
 if(!v)return ['Нужно '+goal,'Введи значение. Подойдёт десятичная дробь с точкой или запятой.']
 if(!/^\d{1,3}(?:\.\d{1,2})?$/.test(v)||Number(v)>cap)return ['Проверь значение','Введи число от 0 до '+cap+' с точностью до двух знаков после запятой.',true]
 const value=Math.round(Number(v)*100),diff=(min*100-value)/100
 if(diff>0||diff===0&&strict){
   const line=diff===0?'Ровно '+min+'% недостаточно':(strict?'Нужно добавить более ':'Не хватает ')+String(diff).replace('.',',')+' п. п.'
   return [line,'Нужно '+goal+'. Проверь строку «'+prop+'» на самом герое.']
 }
 return ['Порог пройден',effect]
}
function fieldwork(){
 const stage=$('[data-gambit]'), kit=$('[data-equipment]')
 const fmt=n=>n.toLocaleString('ru-RU')
 const show=(root,top,copy,extra='')=>{
  const out=$('.g-total',root)
  const create=(kind,txt)=>{const el=document.createElement(kind);el.textContent=txt;return el}
  out.replaceChildren(create('strong',top),create('span',copy))
  if(extra)out.append(create('span',extra))
 }
 if(kit){
  const gear=$('[data-gear]',kit),parts=$('[data-pieces]',kit),v=$('[data-stat]',kit)
  function refresh(){
   const rule=data.thresholds[+gear.value], [top,copy,err]=checkThreshold(rule,+parts.value,v.value)
   $('[data-property]',kit).textContent=rule[1]
   v.placeholder=rule[2]===50?'Например, 50,1':rule[2]===125?'Например, 122,5':'Например, 150'
   v.setAttribute('aria-invalid',String(!!err));show(kit,top,copy)
  }
  gear.onchange=()=>{v.value='';refresh()}
  parts.onchange=v.oninput=refresh
  $('[data-gear-reset]',kit).onclick=()=>{gear.value='0';parts.value='4';v.value='';refresh()}
  refresh()
 }
 if(!stage)return
 let cards=[],suit=0,size=5
 const drink=$('[data-lager]',stage)
 const modes=$$('[data-size]',stage),spread=$('[data-spread]',stage)
 const eight=[[10,0],[10,1],[7,2],[7,0],[7,1],[2,0],[11,0],[14,0]]
 const examples=[[[10,0],[10,1],[7,2],[7,3],[14,2]],[[10,0],[10,1],[7,2],[7,3],[7,0]],[[2,0],[6,0],[9,0],[11,0],[14,0]]]
 const goal=$('[data-goal]',stage),low=$('[data-low]',stage),hand=$('.g-hand',stage)
 const clearExample=()=>{for(const b of $$('[data-deal]',stage))b.setAttribute('aria-pressed','false')}
 const legal=r=>cards.length<size&&!cards.some(([a,b])=>a===r&&b===suit)
 function refresh(){
  const result=bestGambit(cards,data.scoreTable,low.checked,+drink.value,size===8)
  for(const b of modes)b.setAttribute('aria-pressed',String(+b.dataset.size===size))
  hand.classList.toggle('wide',size===8);spread.hidden=size!==8
  $('[data-game-hint]',stage).textContent=size===8?'Введи до восьми карт. Выделим лучший ход по очкам и сравним с другой комбинацией. Нажми на карту, чтобы убрать её.':'Выбери пример или очисти стол и добавь до пяти карт. Чтобы убрать карту, нажми на неё.'
  $('.g-wheel',stage).hidden=!result?.wheel
  for(const b of $$('[data-suit]',stage))b.setAttribute('aria-pressed',String(+b.dataset.suit===suit))
  for(const b of $$('[data-rank]',stage)){
   b.disabled=!legal(+b.dataset.rank)
   b.setAttribute('aria-label',data.suits[suit]+' '+b.textContent)
  }
  hand.replaceChildren()
  for(let i=0;i<size;i++){
   const el=document.createElement(cards[i]?'button':'span')
   if(cards[i]){
    const [r,s]=cards[i],label=data.suits[s],value=data.rankNames[r-2]
    el.dataset.kind=s
    el.classList.toggle('idle',!result.counted[i])
    el.setAttribute('aria-label','Убрать '+label+' '+value+(result.counted[i]?'':' · вне комбинации'))
    el.textContent=value
    const small=document.createElement('small');small.textContent=label;el.append(small)
    el.onclick=()=>{clearExample();cards.splice(i,1);low.checked=false;refresh();(hand.children[Math.min(cards.length-1,i)]||$('[data-rank]',stage)).focus({preventScroll:true})}
   }else{el.textContent='·';el.setAttribute('aria-hidden','true')}
   hand.append(el)
  }
  const raw=goal.value.trim(),bad=!!raw&&!/^\d{1,9}$/.test(raw)
  goal.setAttribute('aria-invalid',String(bad))
  if(!result){show(stage,'Рука пуста','Добавь карту или открой пример.');return}
  const {name,total:score,base,mult,sum,drink:lager,raised,boosted,second}=result
  const gap=Number(raw)-score, verdict=bad?'Укажи цель целым числом.':!raw?'':gap>0?'До цели ещё '+fmt(gap)+'.':gap===0?'Ровно в цель.':'Сверх цели – '+fmt(-gap)+'.'
  const chosen=size===8?'Сыграй '+result.indices.map(i=>data.rankNames[cards[i][0]-2]+' ('+data.suits[cards[i][1]].toLowerCase()+')').join(', ')+'. ':''
  const extra=second?'Ещё вариант – '+second.name.toLowerCase()+' · '+fmt(second.total)+'.':!boosted?'После одного усиления «'+lager+'» – '+fmt(raised)+'.':'Без напитка – '+fmt(result.score)+'.'
  show(stage,name+' · '+fmt(score)+(boosted?' · «'+lager+'»':''),chosen+'('+base+' + '+sum+') × '+mult+' = '+fmt(score)+'. '+verdict,extra)
 }
 const deal=i=>{for(const b of $$('[data-deal]',stage))b.setAttribute('aria-pressed',String(b.dataset.deal===i));cards=(examples[i]||[]).slice();suit=0;low.checked=false;refresh()}
 for(const b of modes)b.onclick=()=>{
  const next=+b.dataset.size
  if(size===next)return
  if(next===5&&cards.length>5){
   const keep=bestGambit(cards,data.scoreTable,low.checked,+drink.value)
   cards=keep.indices.map(i=>cards[i]);clearExample()
  }
  size=next;refresh()
 }
 spread.onclick=()=>{clearExample();goal.value='900';cards=eight.slice();low.checked=false;drink.value='-1';suit=0;refresh()}
 drink.onchange=refresh
 for(const b of $$('[data-deal]',stage))b.onclick=()=>deal(b.dataset.deal)
 for(const b of $$('[data-suit]',stage))b.onclick=()=>{suit=+b.dataset.suit;refresh()}
 for(const b of $$('[data-rank]',stage))b.onclick=()=>{
  const rank=+b.dataset.rank
  if(!legal(rank))return
  clearExample();cards.push([rank,suit]);low.checked=false;refresh()
  if(cards.length===size)hand.lastElementChild.focus({preventScroll:true})
  else ($$('[data-rank]',stage).find(n=>+n.dataset.rank>rank&&!n.disabled)||$('[data-rank]:not(:disabled)',stage)).focus({preventScroll:true})
 }
 $('[data-fresh]',stage).onclick=()=>{goal.value='';drink.value='-1';deal(-1)}
 goal.oninput=low.onchange=refresh
 deal('0')
}

// Все расчёты локальны. До повышения на верхней границе уровня ресурсы ещё не нужны.
function growthTotal(db,id,kind,start,end,paid=false,motif=''){
 const hero=db.heroes[id],p=db.promote
 const list=new Map()
 const add=(id,n)=>{if(!Number.isInteger(n)||n<0||!db.items[id])throw Error('Неверные данные расчёта');if(n)list.set(id,n+(list.get(id)||0))}
 let xp=0,amount=0,note='',summary=''
 const fmt=n=>n.toLocaleString('ru-RU')
 const levels=[20,30,40,50,60,70]
 let fees=0
 if(kind!=='all'&&!(Number.isInteger(start)&&Number.isInteger(end)&&end>start))throw Error('Неверный диапазон')
 if(kind==='level'){
  const cost=n=>n===1?[0,0]:p.xp[n]
  xp=cost(end)[0]-cost(start)[0]
  amount=cost(end)[1]-cost(start)[1]
  add('xp',Math.ceil(xp/10000))
  p.fees.forEach(([element,city,drop,cash],i)=>{
    const lv=levels[i]
    if(lv<start||lv>=end||(paid&&lv===start))return
    fees+=cash
    add(hero.level[0],element);add(hero.level[5],city);add(hero.level[[1,2,2,3,3,4][i]],drop)
  })
  add('ounces',amount+fees)
  summary=fmt(xp)+' опыта · '+fmt(amount+fees)+' унций'
  note='На уровни уйдёт '+fmt(amount)+' унций, на снятие пределов – '+fmt(fees)+'. Считаем от начала уровня без запаса опыта. Книги III тома округлены вверх. Методы и оружие считаются отдельно.'
 }else if(kind==='method'){
  if(start<1||end>10)throw Error('Уровни метода от 1 до 10')
  for(let n=start+1;n<=end;n++){
    const [,fee,...need]=p.method[n-2]
    amount+=fee
    for(const [i,count] of need)add(hero.skill[i],count)
  }
  add('ounces',amount)
  summary='Один метод · '+fmt(amount)+' унций'
  note='Для уровня '+end+' нужен потенциал '+p.method[end-2][0]+'. Подойдёт для любого из четырёх основных методов. Открытие пассивного навыка и дополнительные узлы не входят.'
 }else if(kind==='all'){
  const [total,counts]=p.all
  counts.forEach((v,i)=>add(hero.skill[i],v));add('ounces',total)
  summary='Все методы · '+fmt(total)+' унций'
  note='Полная стоимость с нуля. Включает четыре метода до 10-го уровня, открытие пассивного навыка и все дополнительные узлы. Стоимость уровней героя сюда не входит.'
 }else if(kind==='weapon'){
  if(!hero.pair.includes(motif))throw Error('Неверный мотив')
  const row=p.weapons[db.weapons[motif].rank]
  xp=row.xp[end]-row.xp[start]
  add('bookmark',Math.ceil(xp/16000))
  row.steps.forEach(([need,fee],i)=>{
   const lv=levels[i]
   if(lv<start||lv>=end||(paid&&lv===start))return
   fees+=fee
   add(hero.skill[[2,3,4,4,5,5][i]],need)
  })
  add('ounces',fees)
  summary=fmt(xp)+' опыта · '+fmt(fees)+' унций за пределы'
  note='Унции указаны только за повышение потенциала. Опыт посчитан в хрустальных закладках с округлением вверх. Плата за добавление опыта и разгадку тайны не включена.'
 }else throw Error('Неизвестный расчёт')
 return {rows:[...list],summary,note}
}
function selectHeroPane(root,part){
 const key=part?.closest('[data-pane]')?.id||'build'
 for(const n of $$('[data-pane]',root))n.hidden=n.id!==key
 for(const n of $$('[data-tab]',root))if(n.dataset.tab===key)n.setAttribute('aria-current','location');else n.removeAttribute('aria-current')
}
function setupHeroes(){
 const root=$('[data-hero]')
 if(!root)return
 selectHeroPane(root,document.getElementById(scope))
 for(const area of $$('[data-pane]',root)){
  const buttons=$$('[data-choice]',area)
  const set=i=>{
   for(const b of buttons)b.setAttribute('aria-pressed',String(i===b.dataset.choice))
   for(const block of $$('[data-variant]',area))block.hidden=block.dataset.variant!==i
  }
  for(const b of buttons)b.onclick=()=>set(b.dataset.choice)
  set('0')
 }
 setupPainting(root)
 const id=root.dataset.hero,db=data.inventory,body=$('[data-supplies]',root)
 const start=$('[data-cur] select',root),end=$('[data-end] select',root),paid=$('[data-break] input',root),motif=$('[data-motif] select',root)
 let kind='level',range=[]
 const add=(parent,tag,value,css='')=>{let el=document.createElement(tag);if(css)el.className=css;if(value!=null)el.textContent=value;parent.append(el);return el}
 function recalc(){
  const show=+start.value>=20&&kind!=='all'
  paid.parentElement.hidden=!show
  const cost=growthTotal(db,id,kind,+start.value,+end.value,show&&paid.checked,motif.value)
  $('[data-total-growth]',root).textContent=cost.summary
  $('[data-explain]',root).textContent=cost.note
  body.replaceChildren()
  for(const [key,n] of cost.rows){
   const tr=add(body,'tr'),td=add(tr,'th'),box=add(td,'div',null,'hg-kit')
   td.scope='row'
   const img=add(box,'img',null,'hg-object')
   img.alt='';img.src='assets/h-'+key+'.webp';img.width=img.height=48
   add(box,'span',db.items[key])
   add(tr,'td',n.toLocaleString('ru-RU'),'hg-qty')
   const source=db.mats[key],a=add(add(tr,'td'),'a',source.place+' ↗','hg-place')
   a.href=source.url;a.target='_blank';a.rel='noopener noreferrer'
  }
 }
 function opts(field,values,pick){
   field.replaceChildren()
   for(const n of values)add(field,'option',String(n)).value=n
   field.value=String(values.includes(pick)?pick:values.at(-1))
 }
 function bounds(){
   paid.checked=false
   opts(end,range.filter(n=>n>+start.value),+end.value);recalc()
 }
 function choose(key){
  kind=key
  for(const b of $$('[data-kind]',root))b.setAttribute('aria-pressed',String(b.dataset.kind===kind))
  start.parentElement.hidden=end.parentElement.hidden=kind==='all'
  motif.parentElement.hidden=kind!=='weapon'
  range=kind==='weapon'?[1,40,60,80]:kind==='method'?[1,2,3,4,5,6,7,8,9,10]:[1,20,30,40,50,60,70,80]
  opts(start,range.slice(0,-1),1);end.replaceChildren();bounds()
 }
 for(const b of $$('[data-kind]',root))b.onclick=()=>choose(b.dataset.kind)
 start.onchange=bounds;end.onchange=paid.onchange=motif.onchange=recalc
 choose(kind)
}

function setupPainting(root){
 const swap=$('[data-look]',root), scene=$('.hg-place-art img',root)
 const box=$('.hg-dialog',root), pane=$('.hg-window',box), original=$('.hg-reference',box)
 const full=$('img',original), zoom=$('[data-magnify]',box)
 const controls=$$('[data-view]',box)
 const defaultY=root.style.getPropertyValue('--center'),defaultX=root.style.getPropertyValue('--focus')
 const path=original.dataset.original
 function focusArt(){
  const center=parseFloat(root.style.getPropertyValue('--focus'))/100
  pane.scrollLeft=pane.scrollWidth*center-pane.clientWidth/2
  pane.scrollTop=(pane.scrollHeight-pane.clientHeight)/2
 }
 function magnify(wide){
  zoom.setAttribute('aria-pressed',String(wide))
  zoom.textContent=wide?'Целиком':'Увеличить'
  pane.classList.toggle('is-large',wide)
  if(box.open)focusArt()
 }
 function view(mode){
  const showOriginal=mode==='original'
  pane.hidden=showOriginal;zoom.hidden=showOriginal;original.hidden=!showOriginal
  for(const b of controls)b.setAttribute('aria-pressed',String(mode===b.dataset.view))
  if(showOriginal){
   full.src=original.dataset.original
   full.alt=scene.alt.split(' · ')[0]+' · галерея Silver Palace'
  }
  $('.hg-credit',box).textContent=showOriginal?'Официальная галерея Silver Palace':'Иллюстрация Бюро Воробья · ImageGen'
  magnify(false)
 }
 if(swap)swap.onclick=()=>{
  const alt=swap.getAttribute('aria-pressed')!=='true'
  swap.setAttribute('aria-pressed',String(alt))
  root.style.setProperty('--center',alt?'-'+swap.dataset.altY+'%':defaultY)
  root.style.setProperty('--focus',alt?swap.dataset.altX+'%':defaultX)
  original.dataset.original=alt?'assets/full-detective-m.webp':path
  scene.alt='Детектив · '+(alt?'мужской':'женский')+' образ · Иллюстрация Бюро Воробья'
  $('.hg-pan img',box).alt=scene.alt
 }
 for(const b of controls)b.onclick=()=>view(b.dataset.view)
 zoom.onclick=()=>magnify(zoom.getAttribute('aria-pressed')!=='true')
 $('.hg-enlarge',root).onclick=()=>{view('scene');box.showModal()}
 $('[data-dismiss]',box).onclick=()=>box.close()
 box.onclick=e=>{if(e.target===box)box.close()}
 box.onclose=()=>magnify(false)
}

const clean=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9/]+/gi,' ').trim()
function lookup(s){
 const terms=clean(s).split(' ').filter(x=>x.length>1&& !['на','не','по','из','где','как','что','без','кто','при','для','мой','уже','это','после','найти','меня','или','мне','когда'].includes(x))
 const best=new Map()
 const qnorm=clean(s)
 if(!qnorm)return []
 if(/^\d{4}$/.test(qnorm)){
   const locks=data.search.filter(([slug,,terms,id])=>slug==='safes'&&id.startsWith('safe-')&&terms.endsWith(' '+qnorm))
   if(locks.length>1)return [{slug:'safes',label:'Коды от сейфов · '+locks.length+' совпадения',anchor:'code-'+qnorm,score:100}]
 }
 const exact=data.docs.find(d=>clean(d.title)===qnorm)
 const gearIndex=data.thresholds.findIndex(([title])=>clean(title)===qnorm)
 if(gearIndex!==-1)return [{slug:'artifacts',label:'Проверить комплект «'+data.thresholds[gearIndex][0]+'»',anchor:'kit-'+data.kitKeys[gearIndex],score:100}]
 if(page!=='tools'&&/(?:^| )(?:прокач|материал|фарм|отряд|команд|метод|сборк|билд|оружи|мотив|инсигни|артефакт|арты|экипировк|что надеть)/.test(qnorm)){
   const names={bentham:'б[еэ]нтам',detective:'детектив',cinderella:'золушк',firto:'фирто',lorin:'лорин',cordelia:'кордели',tinsley:'тинсли',susan:'сьюз[еа]н',feys:'ф[еэ]й',cynthia:'синти',rose:'ал[а-я]+ роз'}
   const slug=Object.keys(names).find(id=>new RegExp('(?:^| )(?:'+names[id]+'|'+id+')[а-я]*(?: |$)').test(qnorm))
   if(slug){
    const anchor=/прокач|материал|метод|фарм/.test(qnorm)?'growth':/отряд|команд/.test(qnorm)?'teams':'build'
    return [{slug,label:data.docs.find(h=>h.slug===slug).title.split(' – ')[0]+' · '+({growth:'Прокачка',teams:'Отряды',build:'Сборка героя'})[anchor],anchor,score:100}]
   }
 }
 const intents=[
  [/^(?:алый гамбит|гамбит|scarlet gambit)$/,'gambit',''],
  [/(?:напитк|пиво|шанди|двойной солод|единство|тройной хмель|пять лун|амбрози|гамбит.*комбинаци)/,'gambit','drinks'],
  [/информатор|свидетел.*гамбит|гамбит.*(?:свидетел|связк|комбо)|корона доверия|коронация|корона семь|семейные узы/,'gambit','builds'],
  [/сургучны|гамбит.*печат/,'gambit','seals'],
  [/колод.*гамбит|гамбит.*колод|одинокий шип|чистое сердце/,'gambit','decks'],
  [/салоны|алый финал|алые глубины/,'gambit','table'],
  [/флеш|фулл хаус|очки.*гамбит|гамбит.*(?:очк|счет|кальк)|стрит флеш|комбинаци.*карт/,'gambit','route'],
  [/^(?:радар|радар опасности|опасная личность|разоблачение|разоблачение опасных существ)$/,'radar',''],
  [/^(?:арты|артефакты?|снаряжение|реквизит|сеты?)$/,'artifacts',''],
  [/бонус компл|порог|^125$|хватит.*крит/,'artifacts','route'],
  [/^(?:мотивы?|оружие|оружия|пушка|motives?|weapons?)$/,'motives',''],
  [/^фэй$|^фей$|щит фэй|фэй.*щит|^feys$/,'feys',''],
  [/^сьюзен$|^сьюзан$|^susan$/,'susan',''],
  [/^синтия|^cynthia/,'cynthia',''],
  [/^алая роза$|^red rose$/,'rose',''],
  [/^(?:б[еэ]нтам|bentham|бентам гайд)$/,'bentham',''],
  [/(?:б[еэ]нтам.*(?:один|одиноч|единичн|атак|удар|зажать|режим))|(?:одиночн|единичн).*бентам/,'bentham','touch'],
  [/(?:ликвидны|договорно).*(?:актив|круг)|(?:бентам.*(?:актив|серия|расчет|калькулят|парир))/,'bentham','route'],
  [/^(?:золушка|золушка гайд|cinderella)$/,'cinderella',''],
  [/перегрев|золушк.*(?:120|сколько удар|зажать)/,'cinderella','route'],
  [/карет[аыеу]/,'cinderella','carriage'],
  [/^детектив$|^detective$/,'detective',''],
  [/^фирто$|^firtho$|^фирта$/,'firto',''],
  [/фирто.*леч|сыворотк/,'firto','serum'],
  [/улики.*кофейник|кофейник.*улик|(?:рупор|кофе).*5\/6|помад|чашк.*кофе/,'coffeecase','route'],
  [/кофейник|разные судьбы|дело.*рупор/,'coffeecase',''],
  [/^кофейн[яиюе]$|^смены в кофейне$/,'coffee',''],
  [/кошачий побег|^кошк[иау]$/,'cats',''],
  [/витраж|восстановление руин/,'ruins',''],
  [/энергоклетк/,'capture',''],
  [/^17 (?:из |\/)18$|^уличные слухи$/,'gossip',''],
  [/^(?:гарант|баннеры?|крутки|сколько круток|до гаранта|калькулятор гаранта|50\/50)$/,'banner','route'],
  [/^(?:энергия|запас сил|смола|восстановление энергии|свободное время)$/,'energy','route'],
  [/^(?:люк|канализация|вход в канализацию|как попасть в канализацию)$/,'sewers','route'],
  [/^(?:коробки|особая доставка|лишняя коробка|коробка)$/,'delivery','route'],
  [/^(?:потерянные посылки|локатор посылок|сколько посылок)$/,'parcels','route'],
  [/^(?:электросеть|ядро сети|где ядро|отключение энергосети)$/,'grid','route'],
  [/^(?:газет[ауые]|редакци[яию]|макет газеты|выпуск газеты)$/,'paper','route'],
  [/^(?:статуи|статую|статуй|статуя|поворот статуй)$/,'past','use-statues'],
  [/^(?:плита|плиты|пять плит|красные окна)$/,'past','use-tiles'],
  [/^(?:сундуки? )?(?:4\/5|4 из 5|шесть сундуков|6 сундуков)$/,'past','use-chests'],
  [/^(?:сейф|сейфы|пароли|коды|код сейфа|код от сейфа|коды сейфов)$/,'safes','route']
 ]
 const match=intents.find(([re])=>re.test(qnorm))
 if(match&&(page!=='tools'||data.helpers.includes(match[1]))){
   const [,slug,anchor]=match
   const title=data.docs.find(d=>d.slug===slug).title
   const piece=data.search.find(a=>a[0]===slug&&a[3]===anchor)
   return [{slug,label:title+(!anchor||anchor==='route'?'':' · '+piece[1]),anchor,score:100}]
 }
 if(exact&&(page!=='tools'||data.helpers.includes(exact.slug)))return [{slug:exact.slug,label:exact.title,anchor:'',score:100}]
 for(const [slug,label,extra,anchor] of data.search){
  const desk=data.helpers.includes(slug)
  if(page==='tools'&&!desk)continue
  const head=clean(label),body=clean(label+' '+extra),q=clean(s)
  let score=head===q?70:head.startsWith(q)?12:head.includes(q)?8:0,matched=0
  for(const w of terms){
   const stem=w.length>5?w.slice(0,-2):w.length>3?w.slice(0,-1):w
   const pts=head.includes(w)?10:head.includes(stem)?7:body.includes(w)?5:body.includes(stem)?3:0
   if(pts){score+=pts;matched++}
  }
  if(terms.length&&matched===terms.length)score+=9
  if(!terms.length&&body.includes(q))score+=1
  if(!score)continue
  if(anchor.startsWith('safe-')&&matched<terms.length)score*=.42
  if(slug==='past'&&anchor==='use-chests'&&q.includes('4/5'))score+=34
  if(slug==='past'&&anchor==='use-tiles'&&/плит|окн/.test(q))score+=11
  if(slug==='past'&&anchor==='use-statues'&&/^стату[ияй]/.test(q))score+=12
  const title=data.docs.find(d=>d.slug===slug).title
  const name=!anchor||anchor==='route'||label===title?title:title+' · '+label
  if(!best.has(slug)||best.get(slug).score<score)best.set(slug,{slug,label:name,anchor,score})
 }
 const sorted=Array.from(best.values()).sort((a,b)=>b.score-a.score)
 return sorted.filter(r=>r.score>=Math.min(18,sorted[0].score*.45))
}
function searching(){
 const form=$('form.search');if(!form)return
 const input=$('input',form),results=$('#matches'),catalog=page!=='index'
 let group='all'
 const clear=()=>{input.value='';group='all';refresh();input.focus()}
 function refresh(){
  const query=input.value.trim(),hits=lookup(query)
  if(catalog){
    let visible=0
    for(const btn of $$('[data-filter]'))btn.setAttribute('aria-pressed',String(group===btn.dataset.filter))
    for(const node of $$('[data-card]')){
      const hit=hits.find(x=>x.slug===node.dataset.card)
      node.hidden=!!query&&!hit||group!=='all'&&node.dataset.group!==group
      if(!node.hidden)visible++
      const href=$('a',node),a=page==='tools'&&hit?.anchor&&!/^(use-|safe-|code-|stuck|route)/.test(hit.anchor)?'route':hit?.anchor
      href.href=node.dataset.card+'.html'+(a?'#'+a:page==='tools'?'#route':'')
    }
    $('#noresult').hidden=visible>0
  }
  results.replaceChildren()
  results.hidden=!query||catalog
  if(results.hidden)return
  for(const {slug,label,anchor} of hits.slice(0,5)){
    const a=document.createElement('a'),tag=document.createElement('small')
    tag.textContent=anchor?'К разделу':'Гайд'
    const img=document.createElement('img'),text=document.createElement('span')
    img.alt='';img.src='assets/plate-'+slug+'.webp';img.width=66;img.height=46
    text.textContent=label
    a.href=slug+'.html'+(anchor?'#'+anchor:'');a.append(img,text,tag);results.append(a)
  }
  if(!hits.length){const a=document.createElement('a');a.textContent='Не нашли такого материала. Задать вопрос Воробью →';a.href='contact.html';results.append(a)}
 }
 input.oninput=input.onfocus=refresh
 form.onsubmit=ev=>{
  ev.preventDefault();refresh()
  if(!input.value.trim()){input.focus();return}
  if(!catalog&&lookup(input.value).length)$('a',results)?.click()
  else if(catalog){
   const visible=$$('[data-card]:not([hidden]) a')
   if(visible.length===1)visible[0].click()
   else if(visible.length)visible[0].focus()
   else $('[data-clear-query]').focus()
  }
 }
 form.onkeydown=ev=>{
   if(ev.key==='Escape'){results.hidden=true;input.focus();results.hidden=true;return}
   if(!['ArrowDown','ArrowUp'].includes(ev.key)||results.hidden)return
   const els=[input,...$$('a',results)],n=els.indexOf(ev.target)
   ev.preventDefault();els[(n+(ev.key==='ArrowDown'?1:-1)+els.length)%els.length].focus()
 }
 form.onfocusout=ev=>{if(!form.contains(ev.relatedTarget)&&ev.relatedTarget)results.hidden=true}
 if(catalog){
  $('[data-clear-query]').onclick=clear
  for(const b of $$('[data-filter]'))b.onclick=()=>{group=b.dataset.filter;refresh()}
  refresh()
 }
}
function menu(show){
 $('#burger').setAttribute('aria-expanded',String(show))
 $('#nav').classList.toggle('open',show)
}
function paint(){
 const selected=data.pages[page].nav
 for(const el of $$('[data-nav]')){
  if(el.dataset.nav===selected)el.setAttribute('aria-current','page')
  else el.removeAttribute('aria-current')
 }
 menu(false);badges();tracker();tiles();stages();plates();attachChecks();picker();codes();planner();calculators();fieldwork();setupHeroes();feedback();searching()
 for(const d of $$('.toc details'))d.open=innerWidth>850
 for(const a of $$('a[href^="https:"]',document)){a.target='_blank';a.rel='noopener noreferrer'}
}
function anchor(id){
 if(!id)return
 const target=document.getElementById(id)
 if(!target)return
 const hero=target.closest('[data-hero]')
 if(hero&&target.closest('[data-pane]')){
  selectHeroPane(hero,target)
  if(target.matches('[data-pane]')||target.parentElement?.id==='teams'&&target.tagName==='SPAN'){
   const nav=$('.hg-nav',hero)
   if(Math.abs(nav.getBoundingClientRect().top-12)>3)nav.scrollIntoView({block:'start'})
   return
  }
 }
 for(let n=target;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true
 target.revealLock?.()
 if(target.dataset.filter)target.click()
 if(target.dataset.preset!==undefined){
  const field=$('[data-gear]',target.closest('[data-equipment]'))
  if(field.value!==target.dataset.preset){field.value=target.dataset.preset;field.onchange()}
  target.closest('details').scrollIntoView({block:'start'})
  return
 }
 if(target.dataset.codeHint){
  const field=$('[data-key]');field.value=target.dataset.codeHint;field.oninput()
 }
 if(target.classList.contains('stage'))for(const v of document.querySelectorAll('.stage'))if(v!==target)v.open=false
 const photos=target.closest('[data-series]')
 if(photos){
   const b=Array.from(photos.querySelectorAll('[data-slide]')).find(el=>el.getAttribute('aria-controls')===id)
   if(b)b.click()
 }
 const top=target.dataset.filter?target.parentElement:photos||(target.classList.contains('stage')?$('#route'):target)
 top.scrollIntoView({block:'start'})
}
let mounted=''
function route(){
 const parts=location.hash.slice(1).split('~')
 if(local&&data.legacy.includes(parts[0])){location.replace('#past~use-'+parts[0]);return}
 const key=local&&Object.hasOwn(data.pages,parts[0])?parts[0]:start
 const fragment=local&&key===parts[0]?parts[1]:parts[0]
 if(mounted!==key){
  page=key;scope=fragment
  if(local&&mounted!==key&&!(key===start&&!mounted)){
   const template=document.getElementById('p-'+key)
   main.replaceChildren(template.content.cloneNode(true))
  }
  if(mounted)main.focus({preventScroll:true})
  document.title=data.pages[key].title
  mounted=key
  paint();window.scrollTo(0,0)
 }
 if(fragment)anchor(fragment)
 else if($('[data-hero]'))selectHeroPane($('[data-hero]'),null)
}
function go(link,ev){
 if(!local&&link.hash&&link.href===location.href){ev.preventDefault();anchor(link.hash.slice(1));return}
 if(!local||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey||link.hasAttribute('download'))return
 const target=link.getAttribute('href')
 const match=target?.match(/^([a-z]+\.html)?(?:#([a-z0-9-]+))?$/)
 if(!match)return
 const next=match[1]?match[1].slice(0,-5):page
 if(!Object.hasOwn(data.pages,next))return
 ev.preventDefault()
 const hash='#'+next+(match[2]?'~'+match[2]:'')
 if(location.hash===hash){if(match[2])anchor(match[2]);else window.scrollTo(0,0)}
 else location.hash=hash
}
if(local&&start!=='index'){location.replace('index.html#'+start+(location.hash?'~'+location.hash.slice(1):''));return}
if(local){
 const t=document.createElement('template');t.id='p-index'
 for(const n of main.childNodes)t.content.append(n.cloneNode(true));document.body.append(t)
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){menu(false);if($('#matches'))$('#matches').hidden=true}})
document.addEventListener('click',ev=>{
 const el=ev.target.closest('button,a')
 if(!$('#nav').contains(ev.target)&&!ev.target.closest('#burger'))menu(false)
 if(!ev.target.closest('form.search')&&$('#matches'))$('#matches').hidden=true
 if(!el)return
 if(el.id==='burger'){menu(el.getAttribute('aria-expanded')!=='true');return}
 if(el.tagName==='A'){menu(false);go(el,ev);return}
 if(el.hasAttribute('data-save')){
   const list=bookmarks(),id=el.dataset.save,was=list.includes(id)
   put('book',was?list.filter(x=>x!==id):[...list,id]);badges();toast(was?'Закладка удалена':'Сохранено в закладках')
 }
 if(el.dataset.zoom){
  const box=$('#image'),img=$('img',box)
  img.src=el.dataset.zoom;img.alt=$('img',el).alt;$('p',box).textContent=img.alt;box.showModal()
 }
})
$('#image').onclick=e=>{if(e.target.id==='image'||e.target.closest('button'))$('#image').close()}
addEventListener('hashchange',route)
addEventListener('pageshow',e=>{if(e.persisted){badges();tracker();tiles();attachChecks();picker();codes();planner()}})
route()
})()
