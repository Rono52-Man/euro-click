(()=>{
  const render=()=>{
    document.querySelectorAll('.site-header,.legal-header,.flow-header,.ec-site-header').forEach(el=>el.remove());
    if(!document.querySelector('link[data-unified-header]')){
      const link=document.createElement('link'); link.rel='stylesheet'; link.href='/unified-header.css?v=59'; link.dataset.unifiedHeader=''; document.head.appendChild(link);
    }
    const path=(location.pathname.replace(/\.html$/,'').split('/').filter(Boolean).pop()||'/');
    const onInfo=location.pathname.replace(/\.html$/,'').startsWith('/information-center');
    const isActive=names=>names.includes(path)?' ec-is-active':'';
    const header=document.createElement('header'); header.className='ec-site-header';
    header.innerHTML=`<div class="ec-header-shell">
      <a class="ec-header-brand" href="/" aria-label="יורו קליק — עמוד הבית"><span class="ec-header-brand-mark" aria-hidden="true"><i></i><i></i><i></i></span><span><strong>Euro Click</strong><small>PORTUGAL</small></span></a>
      <nav class="ec-header-nav" aria-label="ניווט ראשי">
        <details class="ec-nav-group${isActive(['portugal','marriage-booking','apostille-marriage','product-portugal-reader','certificate-copy','certificate-correction','interior-documents','interior-apostille','interior-translation','marriage-translation','passport-notary','document-locating','consulting'])}"><summary>שירותים לפי מדינה <span>⌄</span></summary><div class="ec-mega ec-country-menu">
          <div class="ec-mega-intro"><b>בחרו מדינה</b><p>כל השירותים, המסמכים והטיפולים הרלוונטיים במקום אחד.</p><a href="/services">לכל המדינות ←</a></div>
          <div class="ec-country-links"><a class="ec-country-featured" href="/portugal"><span class="ec-flag">🇵🇹</span><b>פורטוגל</b><small>שירותים לאזרחים ולמשפחות</small></a><a href="/services?country=germany"><span class="ec-flag">🇩🇪</span><b>גרמניה</b><small>מסמכים, תרגומים ואימותים</small></a><a href="/services?country=austria"><span class="ec-flag">🇦🇹</span><b>אוסטריה</b><small>שירותים ומסמכים רשמיים</small></a></div>
        </div></details>
        <details class="ec-nav-group${isActive(['services'])}"><summary>שירותים לפי צורך <span>⌄</span></summary><div class="ec-mega ec-services-menu">
          <div class="ec-mega-intro"><b>מה אתם צריכים לעשות?</b><p>בחרו את סוג הטיפול ונציג לכם רק את השירותים המתאימים.</p><a href="/services">לכל השירותים ←</a></div>
          <div class="ec-service-links"><a href="/services#documents"><i>▤</i><span><b>מסמכים רשמיים</b><small>הנפקה, תיקון והשלמת מסמכים</small></span></a><a href="/services#apostille"><i>✓</i><span><b>אפוסטיל ואימותים</b><small>הכנת מסמכים לשימוש בחו״ל</small></span></a><a href="/services#translations"><i>א</i><span><b>תרגומים</b><small>תרגום מקצועי ומאושר</small></span></a><a href="/services#registrations"><i>⌂</i><span><b>רישומים ועדכון מעמד</b><small>נישואין, משפחה ורשויות</small></span></a></div>
        </div></details>
        <a class="ec-nav-link${onInfo?' ec-is-active':''}" href="/information-center">מרכז מידע</a><a class="ec-nav-link" href="/how-it-works">איך זה עובד</a><a class="ec-nav-link" href="/about">אודות</a><a class="ec-nav-link" href="/track-order">מעקב הזמנה</a>
      </nav>
      <div class="ec-header-actions"><button class="ec-header-help" type="button"><span>◉</span> עזרה בבחירת שירות</button><button class="ec-header-menu-button" type="button" aria-label="פתיחת תפריט" aria-expanded="false"><i></i><i></i><i></i></button></div>
    </div>
    <nav class="ec-mobile-menu" aria-label="תפריט מובייל"><a class="ec-mobile-home" href="/">עמוד הבית</a><details><summary>שירותים לפי מדינה <span>⌄</span></summary><div><a href="/portugal">🇵🇹 פורטוגל</a><a href="/services?country=germany">🇩🇪 גרמניה</a><a href="/services?country=austria">🇦🇹 אוסטריה</a></div></details><details><summary>שירותים לפי צורך <span>⌄</span></summary><div><a href="/services#documents">מסמכים רשמיים</a><a href="/services#apostille">אפוסטיל ואימותים</a><a href="/services#translations">תרגומים</a><a href="/services#registrations">רישומים ועדכון מעמד</a><a href="/services">כל השירותים</a></div></details><a href="/information-center">מרכז מידע</a><a href="/how-it-works">איך זה עובד</a><a href="/about">אודות</a><a href="/track-order">מעקב הזמנה</a><button class="ec-header-help" type="button">עזרה בבחירת שירות</button></nav>`;
    document.body.prepend(header);
    const menu=header.querySelector('.ec-header-menu-button');
    menu.addEventListener('click',()=>{const open=header.classList.toggle('ec-menu-open'); menu.setAttribute('aria-expanded',String(open)); menu.setAttribute('aria-label',open?'סגירת תפריט':'פתיחת תפריט')});
    header.querySelectorAll('.ec-header-nav details').forEach(group=>group.addEventListener('toggle',()=>{if(group.open)header.querySelectorAll('.ec-header-nav details').forEach(other=>{if(other!==group)other.open=false})}));
    document.addEventListener('click',event=>{if(!header.contains(event.target))header.querySelectorAll('details[open]').forEach(el=>el.open=false)});
    header.querySelectorAll('.ec-header-help').forEach(btn=>btn.addEventListener('click',()=>{const modal=document.getElementById('serviceModal');if(modal){modal.hidden=false;const title=document.getElementById('modalTitle');const text=document.getElementById('modalText');if(title)title.textContent='נעזור לכם לבחור';if(text)text.textContent='ספרו לנו מה אתם צריכים, ונכוון אתכם לשירות או למסלול המתאים.'}else location.href='/services#guided-choice'}));
  };
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',render):render();
})();
