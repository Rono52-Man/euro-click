const pricing = window.EC_PRICING;
const premiumPrice = pricing?.premium?.price ?? 299;
if (pricing?.premium?.active === false) {
  location.replace('services.html');
  throw new Error('Unavailable package');
}
document.querySelectorAll('[data-premium-price]').forEach(node => node.textContent = `€${premiumPrice}`);
for (const input of document.querySelectorAll('[data-offer-id]')) {
  const offer = pricing?.[input.dataset.offerId];
  if (!offer) continue;
  const card = input.closest('.document-question, .option');
  if (!offer.active || (input.dataset.offerId === 'apostille:self' && !pricing.apostille.active)) {
    card.remove();
    continue;
  }
  input.dataset.price = offer.price;
  card.querySelector('.document-offer bdi, strong').textContent = `€${offer.price}`;
}

const phoneInput = document.getElementById('contactPhone');
const phoneCountry = document.getElementById('phoneCountry');
const { getCountries, getCountryCallingCode, parsePhoneNumberFromString } = window.libphonenumber;
const regionNames = new Intl.DisplayNames(['he'], { type: 'region' });
const countries = getCountries()
  .filter(code => code !== 'IL')
  .sort((a, b) => regionNames.of(a).localeCompare(regionNames.of(b), 'he'));

for (const code of countries) {
  const flag = String.fromCodePoint(...Array.from(code, letter => 127397 + letter.charCodeAt(0)));
  phoneCountry.add(new Option(`${flag} ${regionNames.of(code)} +${getCountryCallingCode(code)}`, code));
}

function validateContactPhone() {
  const value = phoneInput.value.trim();
  const country = phoneCountry.value;
  const number = parsePhoneNumberFromString(value, { defaultCountry: country, extract: false });
  const valid = number?.country === country && number.isValid() && !number.ext;
  phoneInput.setCustomValidity(value && !valid ? `יש להזין מספר טלפון תקין עבור ${regionNames.of(country)}.` : '');
  return valid ? number.number : '';
}

phoneInput.addEventListener('input', validateContactPhone);
phoneCountry.addEventListener('change', () => {
  phoneInput.placeholder = phoneCountry.value === 'IL' ? '050-234-5678' : `+${getCountryCallingCode(phoneCountry.value)}`;
  validateContactPhone();
});

const stages=[...document.querySelectorAll('.stage')],stepButtons=[...document.querySelectorAll('.stepper button')];let current=1;
const checkedAddons=()=>[...document.querySelectorAll('.option input:checked,#documentQuestions input[type=checkbox]:checked')];
const eurTotal=()=>checkedAddons().reduce((sum,x)=>sum+Number(x.dataset.price||x.value||0),0);
function show(stage){current=Math.max(1,Math.min(5,stage));stages.forEach(x=>x.classList.toggle('active',Number(x.dataset.stage)===current));const stepper=document.querySelector('.stepper');stepper.hidden=current===1||current===5;stepButtons.forEach(button=>{const target=Number(button.dataset.go);button.classList.toggle('active',target===current);button.classList.toggle('done',target<current);button.disabled=target>current});document.body.dataset.stage=current;if(current===4)renderSummary();document.getElementById('stickyCart').hidden=current===1||current>=4;const activeStep=stepButtons.find(button=>Number(button.dataset.go)===current);if(activeStep&&window.innerWidth<=760)setTimeout(()=>activeStep.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'}),80);window.scrollTo({top:0,behavior:'smooth'})}
function updateTotals(){const total=eurTotal();document.getElementById('stickyIls').textContent=total?`+ €${total.toLocaleString('he-IL')}`:'';document.querySelectorAll('.option').forEach(card=>{const input=card.querySelector('input');card.querySelector('i').textContent=input.checked?'נוסף למסלול ✓':'להוסיף למסלול'})}
const productPages={'עותק נוסף של תעודת נישואין':'certificate-copy.html','תיקון תעודת נישואין':'certificate-correction.html','מסמכים ממשרד הפנים':'interior-documents.html','אפוסטיל לתעודת הנישואין':'apostille-marriage.html','אפוסטיל למסמכי משרד הפנים':'interior-apostille.html','אימות נוטריוני לדרכון בישראל או בפורטוגל':'passport-notary.html'};document.querySelectorAll('.option').forEach(card=>{const name=card.querySelector('input').dataset.name,page=productPages[name];if(page){const link=document.createElement('a');link.href=page;link.className='product-details-link';link.textContent='פרטי השירות';link.addEventListener('click',e=>e.stopPropagation());card.querySelector('.opt-copy').append(link)}});
function renderSummary(){const list=document.getElementById('summaryList'),extras=checkedAddons();list.innerHTML=extras.length?extras.map(x=>`<li><span>${x.dataset.name}</span><b>€${Number(x.dataset.price||x.value).toLocaleString('he-IL')}</b></li>`).join(''):'<li class="empty">לא נבחרו תוספות — ממשיכים עם מסלול הפרימיום בלבד</li>';document.getElementById('ilsTotal').textContent=`€${eurTotal().toLocaleString('he-IL')}`}
const documentQuestions = document.getElementById('documentQuestions');

function syncDocumentQuestions() {
  let unanswered = null;
  for (const question of documentQuestions.children) {
    const offer = question.querySelector('.document-offer');
    const answer = question.querySelector('fieldset input:checked')?.value;
    const purchase = offer.querySelector('input:checked');
    const addon = question.querySelector('input[type=checkbox]');
    offer.hidden = answer !== offer.dataset.trigger;
    if (offer.hidden && purchase) purchase.checked = false;
    addon.checked = !offer.hidden && purchase?.value === 'yes';
    if (unanswered) continue;
    if (!answer) unanswered = question.querySelector('fieldset input');
    else if (!offer.hidden && !purchase) unanswered = offer.querySelector('input');
  }
  return unanswered;
}

documentQuestions.addEventListener('change', () => {
  syncDocumentQuestions();
  updateTotals();
});

document.querySelectorAll('[data-next]').forEach(button=>button.addEventListener('click',()=>{const unanswered=current===3?syncDocumentQuestions():null;if(unanswered){
  unanswered.focus();
  toast('ענו על השאלות כדי להמשיך');
  return;
}const formId=current===2?'detailsForm':button.dataset.validate;if(formId){const form=document.getElementById(formId),missing=[...form.querySelectorAll('[required]')].find(field=>!String(field.value||'').trim());if(missing){missing.focus();toast('כדי להמשיך, מלאו את שדות החובה');return}validateContactPhone();if(!form.reportValidity())return}const sourceStage=Number(button.closest('.stage')?.dataset.stage||current);show(sourceStage+1)}));
document.querySelectorAll('[data-back]').forEach(button=>button.addEventListener('click',()=>show(current-1)));
stepButtons.forEach(button=>button.addEventListener('click',()=>show(Number(button.dataset.go))));
document.querySelectorAll('.option input').forEach(input=>input.addEventListener('change',updateTotals));
document.getElementById('submitOrder').addEventListener('click',async event=>{const form=document.getElementById('detailsForm');const phone=validateContactPhone();if(!form.checkValidity()){show(2);form.reportValidity();return}const button=event.currentTarget,data=new FormData(form),extras=checkedAddons(),ids={'עותק נוסף של תעודת נישואין':'copy','תיקון תעודת נישואין':'correction','מסמכים ממשרד הפנים':'interior','אפוסטיל לתעודת הנישואין':'apostille','אפוסטיל למסמכי משרד הפנים':'interior-apostille','אימות נוטריוני לדרכון בישראל או בפורטוגל':'notary'},addonIds=extras.map(x=>ids[x.dataset.name]).filter(Boolean);button.disabled=true;button.innerHTML='שולחים את ההזמנה…';try{const response=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({customerName:`${data.get('person1')} + ${data.get('person2')}`,phone,phoneCountry:phoneCountry.value,email:data.get('email'),routeType:'full',addonIds,expectedTotal:premiumPrice+eurTotal(),source:window.ecSource?.()||{}})});const result=await response.json();if(!response.ok||!result.checkoutUrl)throw new Error(result.error||'מסך התשלום אינו זמין כרגע.');location.assign(result.checkoutUrl)}catch(error){button.disabled=false;button.innerHTML='המשך לתשלום <span>←</span>';toast(error.message||'מסך התשלום אינו זמין כרגע.')}});
function toast(message){const el=document.getElementById('toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2800)}
const menuToggle=document.querySelector('.mobile-menu-toggle'),mobileMenu=document.getElementById('mobileMenu');
menuToggle?.addEventListener('click',()=>{const open=menuToggle.getAttribute('aria-expanded')==='true';menuToggle.setAttribute('aria-expanded',String(!open));menuToggle.setAttribute('aria-label',open?'פתיחת תפריט':'סגירת תפריט');mobileMenu.hidden=open});
mobileMenu?.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{mobileMenu.hidden=true;menuToggle.setAttribute('aria-expanded','false')}));
syncDocumentQuestions();show(1);updateTotals();
