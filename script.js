'use strict';
const one = selector => document.querySelector(selector);
const menu = one('#menu');
const burger = one('#burger');
function toggleMenu(open) {
  menu.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}
burger.addEventListener('click', () => toggleMenu(!menu.classList.contains('open')));
menu.addEventListener('click', () => toggleMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    toggleMenu(false);
    burger.focus();
  }
});

// Keep the comparison accessible to touch, pointer and keyboard input.
const divider = one('#divider');
function compare() {
  divider.parentElement.style.setProperty('--split', divider.value + '%');
  divider.setAttribute('aria-valuetext', divider.value + '% до полировки');
}
divider.addEventListener('input', compare);
compare();
const lightbox = one('dialog');
document.querySelectorAll('[data-photo]').forEach(button => {
  button.addEventListener('click', () => {
    const photo = button.querySelector('img');
    Object.assign(lightbox.querySelector('img'), { src: photo.currentSrc || photo.src, alt: photo.alt });
    lightbox.showModal();
  });
});
lightbox.querySelector('button').onclick = () => lightbox.close();
lightbox.onclick = event => { if (event.target === lightbox) lightbox.close(); };
document.querySelectorAll('img[data-fallback], #hero-photo').forEach(image => {
  function fallback() {
    image.removeEventListener('error', fallback);
    image.src = image.dataset.fallback || 'assets/studio-coupe.webp';
  }
  image.addEventListener('error', fallback);
  if (image.complete && !image.naturalWidth) fallback();
});

const form = one('main form');
const fields = form.elements;
const phone = fields.phone;
const result = one('#result');
function resetPreview() {
  result.hidden = true;
  form.querySelector('output').textContent = '';
}
document.querySelectorAll('[data-service]').forEach(link => {
  link.onclick = () => { fields.service.value = link.dataset.service; resetPreview(); };
});
function maskPhone() {
  let digits = phone.value.replace(/\D/g,'');
  if (/^[78]/.test(digits) && (digits.length === 11 || phone.value.startsWith('+7') || digits.length === 1)) digits = digits.slice(1);
  digits = digits.slice(0,10);
  phone.value = digits ? '+7 (' + digits.slice(0,3) + (digits.length > 3 ? ') ' + digits.slice(3,6) : '') + (digits.length > 6 ? '-' + digits.slice(6,8) : '') + (digits.length > 8 ? '-' + digits.slice(8) : '') : '';
  phone.setCustomValidity(digits.length === 10 ? '' : 'Введите десять цифр номера после +7.');
}
phone.addEventListener('input', maskPhone);
fields.date.min = new Date().toLocaleDateString('sv-SE');
form.addEventListener('input', resetPreview);
fields.name.addEventListener('input', () => fields.name.setCustomValidity(''));
form.addEventListener('submit', event => {
  event.preventDefault();
  maskPhone();
  fields.name.setCustomValidity(fields.name.value.trim() ? '' : 'Укажите имя.');
  if (!form.reportValidity()) return;
  const date = fields.date.value.split('-').reverse().join('.');
  const message = ['Заявка в Бокс 01', fields.name.value.trim(), phone.value, fields.service.value, 'Желаемая дата: ' + date].join('\n');
  result.querySelector('textarea').value = message;
  one('#tg').href = 'https://t.me/share/url?url=&text=' + encodeURIComponent(message);
  one('#wa').href = 'https://wa.me/?text=' + encodeURIComponent(message);
  result.hidden = false;
  form.querySelector('output').textContent = 'Заявка подготовлена. Выберите получателя в мессенджере.';
});
one('#copy').onclick = async () => {
  const field = result.querySelector('textarea');
  try {
    await navigator.clipboard.writeText(field.value);
    form.querySelector('output').textContent = 'Заявка скопирована.';
  } catch {
    field.focus();
    field.select();
    form.querySelector('output').textContent = 'Текст выделен для копирования.';
  }
};
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('arrive'); observer.unobserve(entry.target); }
    }));
    document.querySelectorAll('.section').forEach(section => observer.observe(section));
  }
  const heroPhoto = one('#hero-photo');
  let queued = false;
  window.addEventListener('scroll', () => {
    if (queued || scrollY > innerHeight * 1.5) return;
    queued = true;
    requestAnimationFrame(() => { heroPhoto.style.setProperty('--drift', Math.min(20,scrollY * .04) + 'px'); queued = false; });
  }, {passive:true});
}
