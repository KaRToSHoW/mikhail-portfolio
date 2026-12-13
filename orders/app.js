'use strict';
const $=id=>document.getElementById(id);
const sites={
 'FL.ru':['www.fl.ru','/projects/','Текст до 5 000 знаков, срок в днях и цена. Примеры можно добавить отдельно. Для заказов без метки «Для всех» нужен пакет.'],
 Kwork:['kwork.ru','/projects','Описание от 150 до 2 000 знаков, стоимость, порядок оплаты, название до 70 знаков и срок. Проверь доступные коннекты и пределы цены в форме.'],
 'Freelance.ru':['freelance.ru','/task','Открытое задание тоже требует доступных заявок. При нулевом балансе форма скрыта.'],
 'Авито':['www.avito.ru','/profile/items','Проверь новые обращения по объявлениям. Ответ клиенту отправляется в чате Авито.']
};
const el=(tag,s='',cl='')=>{let e=document.createElement(tag);e.className=cl;e.textContent=s;return e};
function button(s,fn,cl){let b=el('button',s,cl);b.onclick=fn;return b}
function link(s,url){let a=el('a',s);a.href=url;a.rel='noopener noreferrer';a.target='_blank';a.onclick=e=>{let app=window.Telegram?.WebApp;if(app?.initData&&app.isVersionAtLeast('6.1')){e.preventDefault();app.openLink(url)}};return a}
function note(s){let n=$('toast');($('panel').open?$('panel'):document.body).append(n);n.textContent=s;clearTimeout(note.timer);note.timer=setTimeout(()=>n.textContent='',2600)}
const key='orders:1';
let data=[],tab=0;
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{note('Хранилище недоступно. Не закрывай окно до копирования.')}}
function decode(j){
 if(!j||typeof j.text!=='string'||!/^[-a-z0-9_:]{2,100}$/i.test(j.id))return;
 let url;try{url=new URL(j.url)}catch{return}
 const site=Object.keys(sites).find(k=>url.origin==='https://'+sites[k][0]);
 if(!site||url.username||url.password||url.search||url.hash||!/^\/(projects(\/\d+(\/[\w.-]*)?)?\/?|task(\/view\/\d+)?|profile(\/items)?|manage_orders|inbox|messages\/?|dialog)$/.test(url.pathname))return;
 let [title,...rest]=j.text.split('\n');title=title.replace(/^.*? · /,'');
 const category=j.category||(!j.draft&&!j.edited?'Входящие':/бот|mini apps?|telegram/i.test(title)?'Боты и Mini Apps':/api|обмен|автоматизац|n8n|интеграци/i.test(title)?'API и автоматизация':/crm|сервис|приложени/i.test(title)?'CRM и сервисы':/сайт|магазин|лендинг|wordpress|joomla|tilda|вёрстк|каталог|modx/i.test(title)?'Сайты':'Прочее');
 return {...j,site,title,category,batchLabel:j.batchLabel||'Без даты',info:rest.join('\n'),draft:String(j.draft||''),url:url.href}
}
function charge(j){
 if(j.category==='Входящие')return 'Обращение клиента';
 if(j.site==='FL.ru')return j.access==='free'?'Бесплатно · Для всех':j.access==='paid'?'Нужен пакет':'Проверь метку «Для всех»';
 return {Kwork:'Нужны коннекты','Freelance.ru':'Проверь запас заявок','Авито':'Входящие'}[j.site]
}
function render(){
 [...$('tabs').children].forEach((e,i)=>e.setAttribute('aria-pressed',String(tab===i)));
 const list=$('list'),q=$('search').value.toLowerCase().trim(),source=$('source').value;
 list.replaceChildren();
 const category=$('category').value,menu=$('batch'),previous=menu.value;
 const batches=new Set(data.map(j=>j.batchLabel));
 menu.replaceChildren(new Option('Все подборки',''),...Array.from(batches,s=>new Option(s,s)));
 if(batches.has(previous))menu.value=previous;
 const filtered=data.filter(j=>(tab===2?j.archived:!j.archived&&(!tab||j.star))&&(!source||source===j.site)&&(!category||category===j.category)&&(!menu.value||menu.value===j.batchLabel)&&(j.title+' '+j.info+' '+j.site).toLowerCase().includes(q));
 $('count').textContent=filtered.length;
 if(!filtered.length){let d=el('div','','empty');d.append(el('h3',q||source||category||menu.value?'Совпадений нет':tab?['','Здесь будут избранные заказы','Архив пуст'][tab]:'Открой подборку из Telegram'),el('p',q||source||category||menu.value?'Попробуй другой запрос или сбрось фильтры.':tab?'Открой заказ в ленте, чтобы изменить его статус.':'В чате «Заказы Михаила» нажми кнопку под сообщением с проектом. Открытые заказы сохранятся здесь.'));list.append(d)}
 for(const j of filtered){
  const card=el('article'),row=el('div','','row'),star=button('',()=>{j.star=!j.star;save();render()},'star');
  star.setAttribute('aria-label','В избранное · '+j.title);star.setAttribute('aria-pressed',!!j.star);
  star.innerHTML='<svg width="21" height="23" viewBox="0 0 22 24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" fill="'+(j.star?'currentColor':'none')+'"><path d="M4 3h14v18l-7-5-7 5z"/></svg>';
  row.append(el('span',j.site,'badge'),el('span',charge(j),'fee'),star);
  card.append(el('small',j.category+(j.batchLabel==='Без даты'?'':' · '+j.batchLabel),'muted'));
  let open=button('',()=>detail(j),'open');open.append(el('h3',j.title),el('span',j.info.split(/[.\n]/)[0]||'Открыть на площадке'));card.append(row,open);list.append(card)
 }
}
const panel=$('panel'),box=$('detail');
function show(title){box.replaceChildren(el('h2',title));panel.showModal();panel.scrollTop=0;window.Telegram?.WebApp?.BackButton?.show()}
function stages(j,mode,price){
 const area=el('section','','stages'),list=el('div'),total=el('p');
 total.setAttribute('aria-live','polite');
 const names=Array.isArray(j.tasks)?j.tasks.slice(0,10):[];
 j.parts??=Array.from({length:Math.max(3,names.length)},(_,i)=>({name:String(names[i]||'').slice(0,70),cost:''}));
 function summary(){
  const active=j.parts.filter(p=>p.name.trim()||p.cost);
  const sum=active.reduce((a,p)=>a+Number(p.cost),0);
  const invalid=active.some(p=>!p.name.trim()||!Number.isInteger(+p.cost)||+p.cost<500||+p.cost>200000);
  const diff=Number(price.value)-sum;
  const warning=invalid?'Проверь названия и суммы от 500 до 200 000 ₽':active.length<2?'Заполни хотя бы две задачи':price.value&&diff?(diff>0?'Осталось распределить ':'Сверх стоимости ')+Math.abs(diff).toLocaleString('ru')+' ₽':'';
  total.textContent='Итого '+sum.toLocaleString('ru')+' ₽'+(warning?' · '+warning:'');
  total.className=warning?'fee':'price';
 }
 function draw(){
  list.replaceChildren();
  j.parts.forEach((p,i)=>{
   const row=el('div','','stage'),name=el('input'),cost=el('input'),count=el('small','','muted');
   name.placeholder='Название задачи';name.maxLength=70;name.value=p.name;
   cost.type='number';cost.inputMode='numeric';cost.min=500;cost.max=200000;cost.placeholder='Сумма, ₽';cost.value=p.cost;
   name.setAttribute('aria-label','Задача '+(i+1));cost.setAttribute('aria-label','Цена задачи '+(i+1));
   const remove=button('×',()=>{j.parts.splice(i,1);save();draw()},'muted');
   remove.disabled=j.parts.length<=2;remove.setAttribute('aria-label','Удалить задачу '+(i+1));
   const refresh=()=>{count.textContent=name.value.length+' / 70';p.name=name.value;p.cost=cost.value;summary();save()};
   count.textContent=name.value.length+' / 70';name.oninput=cost.oninput=refresh;
   row.append(name,remove,cost,count);list.append(row);
  });summary();
 }
 area.append(el('h3','Задачи'),list,button('+ Добавить задачу',()=>{j.parts.push({name:'',cost:''});draw();save();list.lastChild.firstChild.focus()},'price'),total);
 box.append(area);
 const toggle=()=>{area.hidden=mode.value!=='По задачам';if(!area.hidden)draw()};
 mode.addEventListener('change',toggle);price.addEventListener('input',summary);toggle();
}
// Standalone, readable clipboard script. No requests, storage, or submission.
async function fillKwork(data){
 const {project,title,body,amount,duration,parts}=data;
 const check=(ok,message)=>{if(!ok)throw Error(message)};
 const visible=(selector,root=document)=>[...root.querySelectorAll(selector)].filter(e=>e.getClientRects().length);
 const one=(selector,root)=>{
  const found=visible(selector,root);
  check(found.length===1,'Не удалось однозначно определить поле '+selector);
  return found[0];
 };
 const wait=()=>new Promise(resolve=>setTimeout(resolve,200));
 const until=async read=>{
  for(let i=0;i<20;i++){guard();const result=read();if(result)return result;await new Promise(r=>setTimeout(r,80))}
  return read();
 };
 const normalize=value=>String(value??'').trim().replace(/\s+/g,' ');
 const selected=()=>visible('.duration-select .duration-select__selected-option, .duration-select .vs__selected, .duration-select .vs__selected input')
  .some(e=>normalize(e.value||e.innerText)===duration);
 const optionForTerm=()=>visible('.duration-select__dropdown [role=option],.duration-select [role=option]')
  .find(e=>normalize(e.innerText)===duration);
 const matchesPrice=(e,n)=>e.value.replace(/\s/g,'')===String(n)&&!e.classList.contains('input-style--error')&&e.getAttribute('aria-invalid')!=='true';
 const editor='.trumbowyg-editor[contenteditable="true"]';
 const priceSelector='.offer-individual__item--price input[type=tel]';
 const taskSelector='.stages__stage';
 function guard(){
  const query=new URLSearchParams(location.search);
  check(window===window.top&&location.origin==='https://kwork.ru'&&location.pathname==='/new_offer'&&query.getAll('project').length===1&&query.get('project')===project,'Открой форму именно проекта №'+project);
 }
 function range(input,value){
  const bounds=input.placeholder.replace(/\s/g,'').match(/^(\d+)[–-](\d+)$/);
  check(bounds&&value>=+bounds[1]&&value<=+bounds[2],'Проверь сумму '+value+' ₽. Поле допускает '+input.placeholder+' ₽.');
 }
 function empty(){
  const fields=[...visible(editor),...visible(priceSelector+', .stages__stage-price-input')];
  check(fields.every(e=>!(e.value??e.innerText).trim()),'Форма уже содержит данные. Открой пустую форму, чтобы не потерять правки.');
 }
 async function write(e,value){
  guard();
  check(e.isConnected&&!e.disabled&&!e.readOnly&&!(e.value??e.innerText).trim(),'Поле занято или недоступно.');
  e.focus();
  if(e.isContentEditable)e.innerText=value;
  else Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,String(value));
  e.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:String(value)}));
  e.dispatchEvent(new Event('change',{bubbles:true}));
  e.blur();await wait();
  if(e.isContentEditable)check(normalize(e.innerText)===normalize(value),'Площадка изменила текст. Проверь форму.');
  else check(await until(()=>matchesPrice(e,value)),'Kwork не подтвердил сумму '+value+' ₽. Проверь поле стоимости.');
 }
 try{
  guard();empty();
  range(one(priceSelector),amount);
  const split=parts.length>0;
  const label=split?'По мере выполнения задач':'Целиком, когда заказ выполнен';
  const mode=visible('.offer-payment-type__title').find(e=>e.innerText.trim()===label)?.closest('.offer-payment-type__item');
  check(mode,'Не найден способ оплаты.');
  check(confirm('Заполнить проект №'+project+' без отправки?\n'+title+'\n'+amount+' ₽ · '+duration+'\n'+label+'\n'+parts.map(p=>p.name+' — '+p.cost+' ₽').join('\n')+'\n\n'+body),'Заполнение отменено.');
  guard();
  if(!mode.classList.contains('active')){mode.click();await wait()}
  check(mode.classList.contains('active'),'Выбери способ оплаты вручную.');
  empty();
  const description=one('.modal-individual-offer__desc '+editor);
  const name=split?null:one('.modal-individual-offer__name '+editor);
  if(split)range(one('.stages__stage-price-input',visible(taskSelector)[0]),parts[0].cost);
  await write(one(priceSelector),amount);
  if(!selected()){
   const select=one('.duration-select');
   one('.vs__search',select).focus();await wait();
   if(!visible('.duration-select__dropdown [role=option],.duration-select [role=option]').length){
    one('.vs__dropdown-toggle',select).dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));
   }
   const option=await until(optionForTerm);
   if(option){option.click();await until(selected)}
  }
  await write(description,body);
  if(name)await write(name,title);
  for(const [index,part] of parts.entries()){
   guard();
   if(!visible(taskSelector)[index]){
    one('div.stages__add-stage:not(.stages__add-stage--disabled),span.stages__add-stage:not(.stages__add-stage--disabled)').click();await wait();
   }
   const row=visible(taskSelector)[index];
   check(row,'Добавь этап '+(index+1)+' вручную.');
   const cost=one('.stages__stage-price-input',row);
   range(cost,part.cost);
   await write(one(editor,row),part.name);
   await write(cost,part.cost);
   const save=visible('.stages__stage-controls-save',row)[0];
   if(save){check(!save.matches('button:not([type=button]),a[href],input'),'Подтверди этап вручную.');save.click();await wait()}
  }
  const missing=[];
  if(!matchesPrice(one(priceSelector),amount))missing.push('Стоимость — '+amount+' ₽');
  if(!selected())missing.push('Срок — '+duration);
  alert((missing.length?'Заполни вручную:\n'+missing.join('\n'):'Проверь поля и этапы на Kwork.')+'\nПредложение не отправлено.');
 }catch(error){alert('Остановлено. '+error.message+' Уже заполненные поля проверь вручную.')}
}
const kworkTerms={1:'1 день',2:'2 дня',3:'3 дня',4:'4 дня',5:'5 дней',6:'6 дней',7:'7 дней',10:'10 дней',14:'2 недели',21:'3 недели',30:'1 месяц',60:'2 месяца'};
function reviewOffer(j){
 const title=String(j.order||'').trim(),body=j.draft.trim();
 const amount=Number(j.price),days=Number(j.days);
 const project=j.url.match(/^https:\/\/kwork\.ru\/projects\/(\d+)(?:\/view)?\/?$/);
 const split=j.payment==='По задачам';
 const parts=split?(j.parts||[]).filter(p=>p.name.trim()||p.cost):[];
 const errors=[];
 if(!split&&(!title||title.length>70))errors.push('Укажи название до 70 символов.');
 if(body.length<150||body.length>2000)errors.push('Нужно от 150 до 2 000 символов в отклике.');
 if(!Number.isSafeInteger(amount)||amount<1)errors.push('Укажи стоимость в целых рублях.');
 if(!Number.isSafeInteger(days)||days<1)errors.push('Укажи срок в целых днях.');
 if(!j.payment)errors.push('Выбери порядок оплаты.');
 if(split){
  if(parts.length<2||parts.some(p=>!p.name.trim()||p.name.length>70||!Number.isInteger(+p.cost)||+p.cost<500||+p.cost>200000))errors.push('Нужны минимум две задачи с названием и ценой от 500 до 200 000 ₽.');
  if(parts.reduce((sum,p)=>sum+Number(p.cost),0)!==amount)errors.push('Сумма задач должна совпадать со стоимостью.');
 }
 show(errors.length?'Проверь поля':'Проверка отклика');
 const back=button('К редактированию',()=>detail(j),'muted');
 if(errors.length){
  for(const error of errors)box.append(el('p',error,'fee'));
  box.append(back);return;
 }
 box.append(el('p',j.title,'muted'),el('strong',amount.toLocaleString('ru')+' ₽ · '+days+' дн. · '+j.payment,'price'));
 function copyField(label,value){
  const section=el('section','','transfer');
  const copy=button('Копировать',async()=>{
   try{await navigator.clipboard.writeText(value);note('Скопировано')}
   catch{const range=document.createRange();range.selectNodeContents(content);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);note('Выделено. Выбери «Копировать».')}
  },'price');
  const content=el('p',value);
  const head=el('div','','row');head.append(el('span',label,'muted'),copy);
  section.append(head,content);box.append(section);
 }
 if(!split)copyField('Название заказа',title);
 copyField('Описание',body);
 parts.forEach((p,i)=>copyField('Этап '+(i+1)+' · '+Number(p.cost).toLocaleString('ru')+' ₽',p.name.trim()));
 const duration=kworkTerms[days];
 if(project&&duration){
  const data={project:project[1],title:split?j.title:title,body,amount,duration,parts:parts.map(p=>({name:p.name.trim(),cost:Number(p.cost)}))};
  const source='('+fillKwork.toString()+')('+JSON.stringify(data)+');';
  const preview=el('details'),code=el('textarea');
  code.readOnly=true;code.value=source;code.setAttribute('aria-label','Код заполнения');
  preview.append(el('summary','Проверить код и данные'),code);
  const tools=el('div','','actions');
  tools.append(button('Скопировать JS',async()=>{
   try{await navigator.clipboard.writeText(source);note('Код скопирован')}
   catch{preview.open=true;code.focus();code.select();note('Скопируй выделенный код')}
  },'primary'));
  box.append(el('p','Для компьютера. Проверь код и данные перед запуском в консоли формы Kwork. Код содержит твой отклик. Не пересылай его. Автозаполнение может нарушать правила площадки.','muted'),preview,tools);
 }else if(!duration)box.append(el('p','Для JS выбери 1–7, 10, 14 или 21 день. 30 и 60 дней соответствуют 1 и 2 месяцам.','fee'));
 box.append(el('p','Сверь цену, срок и расход коннектов. Отправка только вручную.','muted'));
 const actions=el('div','','actions');
 const open=link(project?'Открыть форму Kwork':'Открыть проект',project?'https://kwork.ru/new_offer?project='+project[1]:j.url);
 open.className='primary';
 actions.append(open,back);box.append(actions);
}
function detail(j){
 show(j.title);box.append(el('strong',j.site+' · '+charge(j),'price'),el('p',j.info),el('p',sites[j.site][2],'muted'));
 const k=j.site==='Kwork',name=k?'Kwork':j.site;
 function field(parent,label,id,type='text',limit=0){
  let l=el('label',label),i=el(type==='area'?'textarea':type==='select'?'select':'input');
  if(type==='select'&&id==='days'){
   i.add(new Option('Выбрать',''));
   for(const [days,label] of Object.entries(kworkTerms))i.add(new Option(label,days));
   if(j.days&&!Object.hasOwn(kworkTerms,j.days))i.add(new Option(j.days+' дн. · замени',j.days));
  }else if(type==='select')for(const s of ['Выбрать','Целиком','По задачам'])i.add(new Option(s,s==='Выбрать'?'':s));
  if(type==='number'){i.inputMode='numeric';i.type='number';i.min=1}
  if(limit)i.maxLength=limit;i.value=j[id]||'';i.oninput=()=>{j[id]=i.value;save()};l.append(i);parent.append(l);return i
 }
 if(j.draft||j.edited){
  j.edited=true;if(k){j.order??=j.title.slice(0,70);field(box,'Название заказа · до 70','order','text',70)}
  const input=field(box,'Черновик отклика','draft','area',k?2000:5000),hint=el('div','','muted');
  const update=()=>{const n=input.value.trim().length;hint.textContent=n+' / '+input.maxLength+(k&&n<150?' · добавь ещё '+(150-n)+' знаков':'');hint.className=k&&n<150?'fee':'muted'};
  input.addEventListener('input',update);update();box.append(hint);
  const fields=el('div','','fields');box.append(fields);field(fields,'Стоимость, ₽','price','number');field(fields,k?'Срок':'Срок, дней','days',k?'select':'number');
  if(k)stages(j,field(box,'Оплата','payment','select'),fields.querySelector('input'));
  if(k){
   const review=el('div','','actions');
   review.append(button('Проверить отклик',()=>reviewOffer(j),'primary'));box.append(review);
  }
  box.append(el('p',k?'Для переноса всех полей выбери «Проверить отклик». Кнопка «Скопировать» ниже берёт только описание.':'Цена и срок останутся в заметках. Скопируется только текст отклика. Отправка вручную на площадке.','muted'));
  const actions=el('div','','actions');
  actions.append(button('Скопировать',async()=>{if(!input.value.trim())return note('Введи текст отклика');try{await navigator.clipboard.writeText(input.value.trim());note('Текст скопирован')}catch{input.focus();input.select();note('Текст выделен. Выбери «Копировать».')}},'primary'),link('На '+name,j.url));box.append(actions)
 }else box.append(link('Открыть на площадке',j.url));
 const status=el('div','','actions');status.append(button(j.archived?'Вернуть в ленту':'В архив',()=>{j.archived=!j.archived;save();panel.close()},'muted'),button('Закрыть',()=>panel.close(),'muted'));box.append(status)
}
$('close').onclick=()=>panel.close();panel.onclose=()=>{window.Telegram?.WebApp?.BackButton?.hide();render()};
$('help').onclick=()=>{show('Как откликаться');box.append(el('p','В Kwork заполни черновик, нажми «Проверить отклик» и выбери перенос через JS или копирование по полям. На остальных площадках скопируй текст и укажи цену и срок вручную. Проверяй актуальность заказа перед отправкой.'));for(const [n,s] of Object.entries(sites))box.append(el('h3',n),el('p',s[2]));box.append(button('Очистить локальную историю',()=>{if(confirm('Удалить заказы и черновики с этого устройства?')){data=[];save();panel.close()}},'muted'))};
for(const [n,s] of Object.entries(sites))$('shortcuts').append(link(n,'https://'+s[0]+s[1]));
[...$('tabs').children].forEach((btn,i)=>btn.onclick=()=>{tab=i;render()});
$('category').onchange=$('batch').onchange=$('source').onchange=render;$('search').oninput=render;
window.addEventListener('load',()=>{let app=window.Telegram?.WebApp;if(app?.initData){app.ready();app.expand();app.BackButton.onClick(()=>panel.close())}});
async function start(){
 try{data=JSON.parse(localStorage.getItem(key)||'[]').map(decode).filter(Boolean)}catch{data=[]}
 render();
 if(!pack)return;
 try{
  const bytes=Uint8Array.from(atob(pack.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  const raw=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  const incoming=JSON.parse(raw).map(decode).filter(Boolean);
  if(!incoming.length)throw Error();
  const old=new Map(data.map(j=>[j.id,j]));
  data=[...incoming.map(j=>old.get(j.id)||j),...data.filter(j=>!incoming.some(i=>i.id===j.id))].slice(0,200);save();render();
  if(incoming.length===1)detail(data[0]);
 }catch{note('Не удалось прочитать подборку. Открой заказ по прямой ссылке.')}
}
start();
