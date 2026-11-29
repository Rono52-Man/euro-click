const params = new URLSearchParams(location.search);
const byId = id => document.getElementById(id);
const retry = byId('retryPaymentStatus');
const session = params.get('session_id');

function setState(icon, title, description, canRetry = false, canReturn = false) {
  byId('paymentIcon').textContent = icon;
  byId('paymentTitle').textContent = title;
  byId('paymentMessage').textContent = description;
  retry.hidden = !canRetry;
  byId('backToServices').hidden = !canReturn;
}

function showOrder({ orderNumber, summary, test }) {
  setState('✓', test ? 'תשלום הבדיקה אושר' : 'התשלום התקבל',
    test ? 'הזמנת הבדיקה נקלטה במערכת.' : 'תודה על ההזמנה. הפרטים שלכם מופיעים כאן.');
  byId('orderNumber').textContent = orderNumber;
  const items = summary.items.map(item => item.replace(/(?: — )?€\d+(?:\.\d+)?$/, '').trim());
  byId('orderItems').replaceChildren(...items.map(item => {
    const row = document.createElement('li');
    row.textContent = item;
    return row;
  }));
  const value = summary.createdAt;
  const date = new Date(value.includes('T') ? value : value.replace(' ', 'T') + 'Z');
  if (Number.isFinite(date.valueOf())) {
    byId('orderDate').dateTime = date.toISOString();
    byId('orderDate').textContent = new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'long' }).format(date);
  } else byId('orderDate').parentElement.hidden = true;
  const format = new Intl.NumberFormat('he-IL', { style: 'currency', currency: summary.currency });
  byId('paidAmount').textContent = format.format(summary.amount / 10 ** format.resolvedOptions().maximumFractionDigits);
  if (test) byId('amountLabel').textContent = 'סכום תשלום הבדיקה';
  byId('nextStep').textContent = test ? 'אפשר לבדוק את סטטוס הזמנת הבדיקה בעמוד המעקב.'
    : items[0]?.includes('קורא כרטיס') ? 'אפשר לבדוק את סטטוס ההזמנה בעמוד המעקב. לשאלות על האספקה, אפשר לפנות אלינו עם מספר ההזמנה.'
    : 'אפשר לעקוב אחר הטיפול בהזמנה. אם נצטרך פרטים או מסמכים נוספים, ניצור איתכם קשר.';
  byId('trackOrder').href = '/track-order.html?order=' + encodeURIComponent(orderNumber);
  byId('copyOrder').onclick = async () => {
    const status = byId('copyStatus');
    try {
      await navigator.clipboard.writeText(orderNumber);
      status.textContent = 'מספר ההזמנה הועתק.';
    } catch {
      status.textContent = 'אפשר לסמן ולהעתיק את מספר ההזמנה.';
    }
    status.hidden = false;
  };
  byId('paymentDetails').hidden = false;
}

async function checkPayment() {
  setState('…', 'בודקים את התשלום…', '');
  try {
    const response = await fetch('/api/stripe/status?session_id=' + encodeURIComponent(session));
    if (!response.ok) throw new Error('Unable to verify payment');
    const result = await response.json();
    if (result.paid && result.summary) showOrder(result);
    else if (result.expired) setState('!', 'תוקף מסך התשלום פג', 'אפשר לחזור לשירותים ולהתחיל הזמנה חדשה.', false, true);
    else setState('…', 'ממתינים לאישור תשלום', 'אפשר לבדוק שוב בעוד רגע. מספר הזמנה ' + result.orderNumber, true);
  } catch {
    setState('!', 'אימות התשלום לא זמין כרגע', 'אפשר לבדוק שוב את סטטוס התשלום.', true);
  }
}

retry.onclick = checkPayment;
if (params.has('cancelled')) setState('↶', 'יצאתם ממסך התשלום', 'אפשר לחזור לשירותים ולהתחיל הזמנה חדשה.', false, true);
else if (session) checkPayment();
else setState('!', 'אין פרטי תשלום להצגה', 'פתחו את האישור דרך מסך התשלום.', false, true);
