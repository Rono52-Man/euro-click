import { adminEmail } from "../../../lib/admin-config";
import {createCheckout,stripeMode,webhookConfigured} from "../../../lib/stripe-checkout";
import {getCatalog} from "../../../lib/catalog-settings";
import {resolveServiceExtras,extrasTotal,extrasPriceLabel} from "../../../public/service-extras.mjs";
import {parsePhoneNumberFromString} from "libphonenumber-js/max";
import {and,desc,eq} from "drizzle-orm";
import {headers} from "next/headers";
import {getDb} from "../../../db";
import {orders} from "../../../db/schema";
import {fullAddonLabels,fullAddons,serviceCatalog,variantLabels} from "../../../lib/service-catalog";
const ADMIN=adminEmail();
async function admin(){return (await headers()).get('oai-authenticated-user-email')?.toLowerCase()===ADMIN}
export async function GET(req:Request){
 const url=new URL(req.url),orderNumber=String(url.searchParams.get('order')||'').trim().toUpperCase(),email=String(url.searchParams.get('email')||'').trim().toLowerCase();
 if(orderNumber&&email){
  const [row]=await getDb().select().from(orders).where(and(eq(orders.orderNumber,orderNumber),eq(orders.email,email))).limit(1);
  if(!row)return Response.json({error:'Not found'},{status:404});
  let items:string[]=[];try{items=JSON.parse(row.itemsJson)}catch{}
  return Response.json({order:{orderNumber:row.orderNumber,status:row.status,items,createdAt:row.createdAt,updatedAt:row.updatedAt}});
 }
 if(!await admin())return Response.json({error:'Unauthorized'},{status:401});
 const rows=await getDb().select().from(orders).orderBy(desc(orders.createdAt)).limit(500);return Response.json({orders:rows})
}
export async function POST(req:Request){
 const p=await req.json() as any,name=String(p.customerName||'').trim(),phone=String(p.phone||'').trim(),route=p.routeType==='full'?'full':p.routeType==='lead'?'lead':'single',quantity=Math.max(1,Math.min(10,Math.floor(Number(p.quantity)||1)));
 if(!name||phone.length<7)return Response.json({error:'Missing details'},{status:400});
 if(route==='full' && p.phoneCountry!==undefined){
  const number=parsePhoneNumberFromString(phone,{extract:false});
  if(!number?.country || number.country!==p.phoneCountry || !number.isValid() || number.number!==phone){
   return Response.json({error:'Invalid phone number'},{status:400});
  }
 }
 const mode = route === "lead" ? null : stripeMode();
 if (route !== "lead" && (!mode || (mode === "test" && !await admin()) || (mode === "live" && !webhookConfigured()))) {
  return Response.json({error:"התשלום באתר עדיין אינו זמין."},{status:503});
 }
 const settings=route==="lead"?{}:await getCatalog();
 let total=0,items:string[]=[];
 if(route==='lead'){
  const interest=String(p.interest||'התאמת השירות הנכון').trim().slice(0,160);
  items=[`פנייה מהאתר — ${interest}`];
 }else if(route==='single'){
  const product=serviceCatalog[p.productId as keyof typeof serviceCatalog];if(!Object.hasOwn(serviceCatalog,p.productId)||!product||!settings[p.productId]?.active)return Response.json({error:'Unknown product'},{status:400});
  const variants='variants' in product?product.variants:null,variantId=String(p.variantId||''),offer=settings[variants?p.productId+':'+variantId:p.productId],unit=offer?.active?offer.price:null;
  if(unit===null||!Number.isFinite(unit))return Response.json({error:'Unknown variant'},{status:400});
  const labels=variantLabels[p.productId as keyof typeof variantLabels] as Record<string,string>|undefined,variantLabel=variantId?(labels?.[variantId]||variantId):'';
  total=unit*quantity;items=[`${product.title}${variantLabel?` — ${variantLabel}`:''}${quantity>1?` × ${quantity}`:''} — €${total}`];
  const extras=resolveServiceExtras(p.productId,p.extraIds,settings);
  if(!extras)return Response.json({error:'Invalid service extras'},{status:400});
  if(extras.some(item=>item.price===null))return Response.json({error:"לאחד השירותים שנבחרו עדיין חסר מחיר."},{status:409});
  total+=extrasTotal(extras);
  items.push(...extras.map(item=>`${item.title} — ${extrasPriceLabel(item)}`));
 }else{
  const ids: unknown[] = Array.isArray(p.addonIds) ? p.addonIds : [];
  const premium = settings.premium;
  if (!premium?.active || premium.price === null) return Response.json({error:'Unavailable package'},{status:400});
  total = premium.price;
  items = [`${premium.title} €${total}`];
  for (const id of new Set(ids)) {
    if (typeof id !== 'string' || !Object.hasOwn(fullAddons,id)) return Response.json({error:'Unknown add-on'},{status:400});
    const offerKey = id === 'apostille' ? 'apostille:self' : id.replace(/-(economy|fast)$/, ':$1');
    const offer = settings[offerKey];
    const parent = settings[offerKey.split(':')[0]];
    if (!offer?.active || !parent?.active || offer.price === null) return Response.json({error:'Unavailable add-on'},{status:400});
    total += offer.price;
    items.push(`${fullAddonLabels[id as keyof typeof fullAddonLabels]} — €${offer.price}`);
  }
 }
 if (mode && (!Number.isSafeInteger(total) || total <= 0 || (p.expectedTotal !== undefined && p.expectedTotal !== total))) {
  return Response.json({error:"מחיר ההזמנה השתנה. רעננו את העמוד ובדקו את הסכום המעודכן."},{status:409});
 }
 if(p.note)items.push(`הערה: ${String(p.note).slice(0,500)}`);
 const source={...(p.source&&typeof p.source==='object'?p.source:{}),referrer:req.headers.get('referer')||''},orderNumber='EC-'+crypto.randomUUID().replace(/-/g,'').slice(0,16).toUpperCase();
 const [row]=await getDb().insert(orders).values({orderNumber,customerName:name,phone,email:String(p.email||'').slice(0,200),routeType:route,itemsJson:JSON.stringify(items),total,currency:'EUR',paymentStatus:mode==='test'?'test_pending':mode==='live'?'pending':'not_started',sourceJson:JSON.stringify(source).slice(0,2000)}).returning();
 if (!mode) return Response.json({order:row},{status:201});
 try {
  const checkoutUrl = await createCheckout({ orderNumber, total, email: row.email });
  return Response.json({checkoutUrl},{status:201});
 } catch {
  return Response.json({error:"לא הצלחנו לפתוח את מסך התשלום. נסו שוב בעוד רגע."},{status:502});
 }
}
export async function PATCH(req:Request){if(!await admin())return Response.json({error:'Unauthorized'},{status:401});const p=await req.json() as any,id=Number(p.id);if(!id)return Response.json({error:'Bad id'},{status:400});const allowed=['new','contacted','documents','processing','completed','cancelled'];if(!allowed.includes(p.status))return Response.json({error:'Bad status'},{status:400});const [row]=await getDb().update(orders).set({status:p.status,notes:String(p.notes||''),updatedAt:new Date().toISOString()}).where(eq(orders.id,id)).returning();return Response.json({order:row})}
