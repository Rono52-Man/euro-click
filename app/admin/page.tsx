import { adminEmail } from "../../lib/admin-config";
import { requireChatGPTUser } from '../chatgpt-auth';import AdminClient from './ui';
export const dynamic='force-dynamic';
export default async function Admin(){const user=await requireChatGPTUser('/admin');if(user.email.toLowerCase()!==adminEmail())return <main style={{padding:40,fontFamily:'Arial',direction:'rtl'}}><h1>אין הרשאה</h1><p>החשבון הזה אינו מורשה לצפות במערכת.</p></main>;return <AdminClient name={user.displayName}/>}
