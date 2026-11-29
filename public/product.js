const cards=[...document.querySelectorAll('.choice-card')],model=document.querySelector('#selectedModel'),mobileModel=document.querySelector('#mobileSelectedModel'),qtyEl=document.querySelector('#qty'),toast=document.querySelector('#productToast');let qty=1;
const reader = window.EURO_CLICK_CATALOG.reader;
if (reader.active === false) {
  location.replace('services.html');
  throw new Error('Unavailable product');
}
const activeCards = cards.filter(card => reader.variants.some(item => item.id === card.querySelector('input').value));
for (const card of cards) if (!activeCards.includes(card)) card.remove();

function selectModel(card) {
  activeCards.forEach(other => other.classList.toggle('selected', other === card));
  const input = card.querySelector('input');
  input.checked = true;
  const variant = reader.variants.find(item => item.id === input.value);
  model.textContent = `${variant.label} — €${variant.price}`;
  mobileModel.textContent = model.textContent;
  return variant;
}

for (const card of activeCards) {
  const variant = reader.variants.find(item => item.id === card.querySelector('input').value);
  const price = card.querySelector('.price b');
  price.textContent = `€${variant.price}`;
  if (window.EC_PRICING && Number(price.nextElementSibling?.textContent?.replace('€','')) <= variant.price) price.nextElementSibling.remove();
  card.addEventListener('click', () => {
    selectModel(card);
    window.ecTrack?.('select_variant', { item_id: 'reader', variant: variant.id, value: variant.price });
  });
}
selectModel(activeCards.find(card => card.querySelector('input').checked) ?? activeCards[0]);
document.querySelector('#plus').onclick=()=>qtyEl.textContent=++qty;document.querySelector('#minus').onclick=()=>qtyEl.textContent=qty=Math.max(1,qty-1);
const checkout=()=>{const variant=document.querySelector('input[name="model"]:checked').value,value=reader.variants.find(item=>item.id===variant).price*qty;window.ecTrack?.('begin_checkout',{item_id:'reader',variant,quantity:qty,value});location.href=`service-checkout.html?service=reader&variant=${variant}&qty=${qty}`};document.querySelector('#addCart').textContent='המשך להזמנה';document.querySelector('#addCart').onclick=checkout;document.querySelector('#mobileAddCart').onclick=checkout;
document.querySelector('#helpChoice').onclick=()=>show('הדגם המקורי מתאים לרוב הלקוחות ולשימוש קבוע');document.querySelectorAll('.gallery-thumb[data-image]').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('.gallery-thumb').forEach(b=>b.classList.remove('active'));button.classList.add('active');document.querySelector('#mainProductImage').src=button.dataset.image}));function show(text){toast.textContent=text;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2500)}window.ecTrack?.('view_item',{item_id:'reader',item_name:'קורא כרטיס אזרח פורטוגלי',value:reader.price});
