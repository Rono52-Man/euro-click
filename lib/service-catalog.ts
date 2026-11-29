export const serviceCatalog={
 reader:{title:'קורא כרטיס אזרח פורטוגלי',price:14,variants:{compatible:14,original:25}},
 copy:{title:'עותק נוסף של תעודת נישואין',price:59},
 correction:{title:'תיקון תעודת נישואין',price:99},
 interior:{title:'מסמכים ממשרד הפנים',price:55},
 apostille:{title:'אפוסטיל לתעודת נישואין',price:69,variants:{self:69,courier:84}},
 'interior-apostille':{title:'אפוסטיל למסמכי משרד הפנים',price:69},
 notary:{title:'אימות נוטריוני לדרכון',price:89},
 'marriage-translation':{title:'תרגום תעודת נישואין לפורטוגזית',price:99,variants:{economy:99,fast:149}},
 'interior-translation':{title:'תרגום מסמכי משרד הפנים',price:115,variants:{economy:115,fast:169}}
} as const;
export const variantLabels={
 reader:{compatible:'הדגם התואם',original:'הדגם המקורי'},
 apostille:{self:'מסירה עצמית',courier:'איסוף עם שליח'},
 'marriage-translation':{economy:'מסלול חסכוני',fast:'מסלול מהיר'},
 'interior-translation':{economy:'מסלול חסכוני',fast:'מסלול מהיר'}
} as const;
export const fullAddons={copy:59,correction:99,interior:55,apostille:69,'interior-apostille':69,notary:89,'marriage-translation-economy':99,'marriage-translation-fast':149,'interior-translation-economy':115,'interior-translation-fast':169} as const;
export const fullAddonLabels={copy:'עותק נוסף של תעודת נישואין',correction:'תיקון תעודת נישואין',interior:'מסמכים ממשרד הפנים',apostille:'אפוסטיל לתעודת נישואין','interior-apostille':'אפוסטיל למסמכי משרד הפנים',notary:'אימות נוטריוני לדרכון בישראל או בפורטוגל','marriage-translation-economy':'תרגום תעודת נישואין — חסכוני','marriage-translation-fast':'תרגום תעודת נישואין — מהיר','interior-translation-economy':'תרגום מסמכי משרד הפנים — חסכוני','interior-translation-fast':'תרגום מסמכי משרד הפנים — מהיר'} as const;
