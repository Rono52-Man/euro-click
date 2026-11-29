import { resolveServiceExtras, extrasTotal } from './service-extras.mjs';
import { extrasPicker, extrasSummary, readExtras } from './service-extras-ui.mjs';

const extrasContainer = document.getElementById('apostilleExtras');
extrasContainer.innerHTML = extrasPicker('apostille', []);
const selectedExtras = () => readExtras(extrasContainer);
const extraItems = () => resolveServiceExtras('apostille', selectedExtras(), window.EC_PRICING) ?? [];
extrasContainer.addEventListener('change', update);

const stages=[...document.querySelectorAll('.stage')],steps=[...document.querySelectorAll('[data-step-link]')],deliveryInputs=[...document.querySelectorAll('input[name="delivery"]')];let current=1;
const pricing = window.EC_PRICING;
const available = deliveryInputs.filter(input => pricing?.['apostille:' + input.value]?.active !== false);
if (pricing?.apostille?.active === false || !available.length) {
  location.replace('services.html');
  throw new Error('Unavailable product');
}
for (const input of deliveryInputs) if (!available.includes(input)) input.closest('.delivery').remove();
const priceFor = id => pricing?.['apostille:' + id]?.price ?? (id === 'courier' ? 84 : 69);
const base = priceFor(available.some(input => input.value === 'self') ? 'self' : 'courier');
const surcharge = priceFor('courier') - base;
document.querySelectorAll('[data-apostille-base]').forEach(node => node.textContent = `€${base}`);
document.querySelectorAll('[data-apostille-courier]').forEach(node => node.textContent = surcharge > 0 ? `+€${surcharge}` : `€${priceFor('courier')}`);
if (!available.some(input => input.checked)) available[0].checked = true;
const delivery = () => document.querySelector('input[name="delivery"]:checked');
const total = () => priceFor(delivery()?.value) + extrasTotal(extraItems());
function update(){document.getElementById('apostilleExtrasSummary').innerHTML=extrasSummary(extraItems());deliveryInputs.forEach(input=>input.closest('.delivery').classList.toggle('selected',input.checked));const courier=delivery()?.value==='courier';document.querySelector('.address-field').hidden=!courier;document.querySelector('.address-field input').required=courier;document.getElementById('deliverySummary').textContent=courier?'איסוף עם שליח — €'+priceFor('courier'):'מסירה עצמית ללא תוספת';document.getElementById('deliveryLineLabel').textContent=courier?'איסוף עם שליח':'מסירה עצמית';document.getElementById('deliveryLinePrice').textContent=courier&&surcharge!==0?`€${surcharge}`:'ללא תוספת';document.getElementById('totalPrice').textContent=`€${total()}`;document.getElementById('mobileTotalPrice').textContent=`€${total()}`}
function show(n){current=n;document.body.dataset.currentStep=String(n);stages.forEach(stage=>stage.classList.toggle('active',Number(stage.dataset.stage)===n));steps.forEach((step,index)=>{step.classList.toggle('active',index+1===n);step.classList.toggle('done',index+1<n);step.disabled=index+1>n});window.scrollTo({top:0,behavior:'smooth'})}
deliveryInputs.forEach(input=>input.addEventListener('change',update));document.querySelectorAll('[data-next]').forEach(button=>button.addEventListener('click',()=>show(2)));document.querySelectorAll('[data-back]').forEach(button=>button.addEventListener('click',()=>show(current-1)));document.getElementById('detailsForm').addEventListener('submit',event=>{event.preventDefault();show(3)});
const menu=document.querySelector('.menu-button');menu.addEventListener('click',event=>{const header=document.querySelector('.site-header'),open=header.classList.toggle('menu-open');event.currentTarget.setAttribute('aria-expanded',String(open));event.currentTarget.setAttribute('aria-label',open?'סגירת תפריט':'פתיחת תפריט')});
document.getElementById('submitOrder').addEventListener('click',async event=>{const button=event.currentTarget,form=new FormData(document.getElementById('detailsForm')),courier=delivery()?.value==='courier',address=String(form.get('address')||'').trim();button.disabled=true;button.textContent='שומרים את ההזמנה…';try{const response=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({customerName:form.get('name'),phone:form.get('phone'),email:form.get('email'),note:courier?`כתובת לאיסוף: ${address}`:'מסירה עצמית',routeType:'single',productId:'apostille',variantId:courier?'courier':'self',extraIds:selectedExtras(),expectedTotal:total(),source:window.ecSource?.()||{}})});const result=await response.json();if(!response.ok||!result.checkoutUrl)throw new Error(result.error||'מסך התשלום אינו זמין כרגע.');location.assign(result.checkoutUrl)}catch(error){button.disabled=false;button.innerHTML='המשך לתשלום <span>←</span>';const toast=document.getElementById('toast');toast.textContent=error.message||'מסך התשלום אינו זמין כרגע.';toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2600)}});document.body.dataset.currentStep='1';update();
