const $=id=>document.getElementById(id);
const projects=[
 ['loft','Просвет','Бронирование фотостудии','Выберите зал и длительность съёмки. Время и цена меняются сразу. В демо можно забронировать слот и отменить бронь. Данные остаются в вашем браузере.','svet/index.html'],
 ['bot','Что на ужин?','Telegram Mini App','Пользователь выбирает магазин, бюджет и доступные продукты. Мини-приложение предлагает блюда и список ингредиентов. На снимке — подбор по бюджету.'],
 ['post','Пост','Заказ-наряды и склад','От приёмки автомобиля до выдачи. Администратор видит расписание, мастер отмечает работы, кладовщик ведёт учёт запчастей. Ниже пример расчёта. React, Node.js и PostgreSQL.'],
 ['box','Бокс 01','Лендинг детейлинга','Сравнение до и после, галерея и заявка на услугу. В демонстрационной версии форма готовит текст для отправки вручную.','detail.html'],
 ['ai','Консультант','Ответы по прайсу','Помощник отвечает по материалам студии. Если цену или дату подтвердить нельзя, предлагает обратиться к сотруднику.']];
const modal=document.querySelector('dialog');
for(const [id,title,sub,desc,href] of projects){
 const b=document.createElement('button');
 b.innerHTML='<img loading="lazy" src="'+id+'-cover.jpg" alt=""><b>'+title+' ↗</b>'+sub;
 b.onclick=()=>{$('name').textContent=title;$('desc').textContent=desc;$('detail').src=id+'-detail.jpg';$('detail').alt=sub;$('demo').hidden=!href;if(href)$('demo').href=href;modal.showModal()};
 $('cases').append(b)
}
$('close').onclick=()=>modal.close();
