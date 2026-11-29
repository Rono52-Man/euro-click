const services=[...document.querySelectorAll('.service-card')];
const searchInput=document.querySelector('#searchInput');
const suggestions=document.querySelector('#suggestions');
const toast=document.querySelector('#toast');
const modal=document.querySelector('#serviceModal');
const modalTitle=document.querySelector('#modalTitle');
const modalText=document.querySelector('#modalText');
let country='all';
let selectedInterest='התאמת השירות הנכון';
function normalize(v){return v.trim().toLowerCase()}
function filterServices(){const q=normalize(searchInput.value);let visible=0;services.forEach(card=>{const matchesCountry=country==='all'||card.dataset.countries.includes(country);const matchesSearch=!q||normalize(card.dataset.search+' '+card.querySelector('h3').textContent).includes(q);card.hidden=!(matchesCountry&&matchesSearch);if(!card.hidden)visible++});document.querySelector('#emptyState').hidden=visible>0}
function showToast(message){toast.textContent=message;toast.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.remove('show'),2600)}
function openModal(service='התאמת השירות הנכון'){selectedInterest=service;modalTitle.textContent=service;modalText.textContent=`השאירו פרטים ונעזור לכם להתקדם עם ${service}.`;modal.hidden=false;modal.querySelector('input').focus()}
document.querySelectorAll('.filters button').forEach(btn=>btn.addEventListener('click',()=>{document.querySelector('.filters .active').classList.remove('active');btn.classList.add('active');country=btn.dataset.country;filterServices()}));
searchInput.addEventListener('input',()=>{filterServices();const q=normalize(searchInput.value);const matches=services.filter(c=>q&&normalize(c.dataset.search+' '+c.querySelector('h3').textContent).includes(q)).slice(0,3);suggestions.innerHTML=matches.map(c=>`<button type="button">${c.querySelector('h3').textContent}</button>`).join('');suggestions.hidden=!matches.length;[...suggestions.children].forEach((b,i)=>b.onclick=()=>{searchInput.value=matches[i].querySelector('h3').textContent;suggestions.hidden=true;filterServices();document.querySelector('#services').scrollIntoView({behavior:'smooth'})})});
document.querySelector('#searchForm').addEventListener('submit',e=>{e.preventDefault();filterServices();suggestions.hidden=true;document.querySelector('#services').scrollIntoView({behavior:'smooth'})});
document.querySelectorAll('[data-query]').forEach(b=>b.addEventListener('click',()=>{searchInput.value=b.dataset.query;filterServices();document.querySelector('#services').scrollIntoView({behavior:'smooth'})}));
document.querySelectorAll('.card-cta[data-service]').forEach(b=>b.addEventListener('click',()=>openModal(b.dataset.service)));
document.querySelector('#helpButton').addEventListener('click',()=>openModal());document.querySelector('#headerHelpButton').addEventListener('click',()=>openModal());document.querySelector('#contactButton').addEventListener('click',()=>openModal('שיחה עם נציג'));
document.querySelector('.modal-close').addEventListener('click',()=>modal.hidden=true);modal.addEventListener('click',e=>{if(e.target===modal)modal.hidden=true});document.addEventListener('keydown',e=>{if(e.key==='Escape')modal.hidden=true});
document.querySelector('#leadForm').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,button=form.querySelector('button[type="submit"]'),data=new FormData(form);button.disabled=true;button.textContent='שולחים…';try{const response=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({customerName:data.get('name'),phone:data.get('phone'),routeType:'lead',interest:selectedInterest,source:window.ecSource?.()||{}})});if(!response.ok)throw new Error();window.ecTrack?.('generate_lead',{lead_type:'guidance',interest:selectedInterest});modal.hidden=true;form.reset();showToast('קיבלנו את הפרטים. נחזור אליכם בהקדם')}catch{showToast('לא הצלחנו לשמור כרגע. נסו שוב בעוד רגע.')}finally{button.disabled=false;button.textContent='שלחו לי פרטים'}});
document.querySelectorAll('[data-toast]').forEach(b=>b.addEventListener('click',()=>showToast(b.dataset.toast)));
document.querySelector('.menu-btn').addEventListener('click',e=>{const open=document.body.classList.toggle('menu-open');e.currentTarget.setAttribute('aria-expanded',open)});
