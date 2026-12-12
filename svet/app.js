const el=id=>document.getElementById(id);
const rooms=[['Лофт','loft.png',2400,'82 м² · Панорамные окна'],['Циклорама','white.png',1900,'64 м² · Белый фон']];
const money=n=>n.toLocaleString('ru')+' ₽';
const moscow=()=>new Date(Date.now()+10800000);
const date=i=>new Date(base+i*86400000);
const fmt=(d,options={day:'numeric',month:'long'})=>d.toLocaleDateString('ru',{...options,timeZone:'UTC'});
const base=moscow().setUTCHours(0,0,0,0);
let room=0,day=1,len=2,start=14;
const read=()=>JSON.parse(localStorage.getItem('prosvet-v1')||'[]');
const save=items=>localStorage.setItem('prosvet-v1',JSON.stringify(items));
const slot=x=>x.start+':00 – '+(x.start+x.len)+':00';
const details=x=>rooms[x.room][0]+' · '+fmt(new Date(x.date))+'<br>'+slot(x)+' · '+money(rooms[x.room][2]*x.len);
function free(h){
 const d=+date(day);
 if(d+h*3600000<=+moscow()||h+len>22)return false;
 // Пример занятости студии и брони посетителя
 const busy=11+(date(day).getUTCDate()+room)%2;
 if(h<=busy&&h+len>busy)return false;
 return !read().some(x=>x.date===d&&x.room===room&&x.start<h+len&&x.start+x.len>h);
}
function options(id,values,selected,label,choose,disabled=()=>false){
 const parent=el(id),focus=parent.contains(document.activeElement);
 parent.replaceChildren(...values.map(v=>{
 const b=document.createElement('button');b.innerHTML=label(v);b.disabled=disabled(v);
 b.setAttribute('aria-pressed',v===selected);b.onclick=()=>{choose(v);render()};return b}));
 if(focus)parent.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
}
function render(){
 const [name,img,price,info]=rooms[room],offset=day-day%7;
 if(el('photo').getAttribute('src')!==img){
 el('photo').src=img;el('photo').alt='Зал «'+name+'»';el('photo').classList.remove('fade');void el('photo').offsetWidth;el('photo').classList.add('fade')}
 el('title').textContent='Зал «'+name+'»';el('info').textContent=info;el('number').textContent='0'+(room+1)+' / 02';
 options('rooms',[0,1],room,i=>'<img alt="" src="'+rooms[i][1]+'"><div>'+rooms[i][0]+'<br><small>'+money(rooms[i][2])+' / час</small></div>',v=>room=v);
 el('month').textContent=fmt(date(day),{day:'numeric',month:'long',year:'numeric'});
 el('prev').disabled=!offset;el('next').disabled=offset>=49;
 options('days',Array.from({length:7},(_,i)=>offset+i),day,i=>'<span>'+fmt(date(i),{weekday:'short'})+'</span>'+date(i).getUTCDate(),v=>day=v);
 options('duration',[1,2,3],len,i=>i+(i===1?' час':' часа'),v=>len=v);
 const hours=Array.from({length:12},(_,i)=>10+i);
 if(!free(start)||!start)start=hours.find(free);
 options('hours',hours,start,i=>i+':00',v=>start=v,i=>!free(i));
 el('go').disabled=!start;el('summary').innerHTML=start?slot({start,len})+'<br><small>'+money(price)+' × '+len+' ч</small>':'Нет свободного времени';
 el('sum').textContent=start?money(price*len):'—';
}
function show(html){el('content').innerHTML=html;el('modal').showModal()}
function list(){
 const items=read().sort((a,b)=>a.date-b.date||a.start-b.start);
 show('<h2>Мои брони</h2>'+(items.map(x=>'<article>'+details(x)+'<br><button data-id="'+x.id+'">Отменить бронь</button></article>').join('')||'У вас пока нет броней.'));
 el('content').querySelectorAll('button').forEach(b=>b.onclick=()=>{save(read().filter(x=>String(x.id)!==b.dataset.id));list();render()});
}
el('mine').onclick=list;
el('prev').onclick=()=>{day-=7;render()};el('next').onclick=()=>{day+=7;render()};
el('go').onclick=()=>{
 const x={room,date:+date(day),start,len,id:Date.now()};
 show('<h2>Ваша съёмка</h2><p>'+details(x)+'</p><small>Пробная бронь останется в этом браузере. Оплата не нужна.</small><button class="cta" id="confirm">Подтвердить бронь</button>');
 el('confirm').onclick=()=>{
 if(!free(x.start)){show('<p>Время уже занято. Выберите другой час.</p>');render();return}
 save([...read(),x]);render();list()};
};
window.addEventListener('storage',()=>{if(!el('modal').open)render()});render();
