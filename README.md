# יורו קליק · Euro Click

קוד האתר, ממשק הניהול, המוצרים וחיבור Stripe.

## פתיחה במחשב אחר

התקינו Git ו־Node.js בגרסה 22.13 ומעלה. אפשר לפתוח את התיקייה ב־VS Code, ב־Cursor או ב־Codex.

```bash
git clone https://github.com/Rono52-Man/euro-click.git
cd euro-click
npm run install:ci
npm run setup:local
npm run dev
```

פתחו http://localhost:5173 בדפדפן.

ממשק הניהול נמצא ב־http://localhost:5173/admin. שרת הפיתוח כולל כניסה מקומית בשם seedy@sites.test. פקודת ההכנה יוצרת קובץ .dev.vars עם ADMIN_EMAIL תואם. החשבון המקומי פועל על localhost בלבד.

מסד הנתונים המקומי נוצר מתוך קובצי SQL בתיקיית drizzle. נתוני האתר הפעיל, הזמנות והגדרות מחירים שמורות דורשים ייצוא נפרד אם רוצים עותק שלהם.

## עבודה ושמירת שינויים

לפני תחילת עבודה:

```bash
git pull --ff-only
```

לאחר עריכת הקוד:

```bash
git add .
git commit -m "Describe the change"
git push origin main
```

במחשב הבא מבצעים git pull כדי לקבל את העדכונים. מומלץ ליצור ענף נפרד לכל שינוי גדול.

## הגדרות Stripe

מפתחות בדיקה מוזנים בקובץ .dev.vars המקומי, שנמצא ב־gitignore. קובץ .dev.vars.example מכיל את שמות המשתנים בלבד.

כתובות החזרה של Stripe בקוד עדיין מצביעות על האתר הפעיל. לפני בדיקות Checkout מקומיות צריך להתאים את כתובות החזרה ולהגדיר Webhook מתאים לסביבת הפיתוח. אפשר לערוך ולהריץ את שאר האתר ללא מפתחות Stripe.

## פרסום

האתר הפעיל מאוחסן ב־Sites. שמירת קוד ב־GitHub אינה מפרסמת אותו אוטומטית לאתר הפעיל.

פריסה עצמאית דורשת Cloudflare Workers, מסד D1, סודות שרת ומנגנון התחברות מהימן למנהל. ההתחברות בפרודקשן כרגע מסתמכת על כותרות משתמש מאומת שמספק Sites. ראו GITHUB_SETUP.md.

## בדיקות

```bash
npx tsc --noEmit
npm run build
```
