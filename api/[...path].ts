import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

const URL = process.env.SUPABASE_URL!;
const KEY = process.env.SUPABASE_ANON_KEY!;
const sb = (token?:string) => createClient(URL,KEY,{auth:{persistSession:false},global:{headers:token?{Authorization:'Bearer '+token}:{}}});
const send=(res:VercelResponse,status:number,data:any)=>res.status(status).json(data);
const fail=(res:VercelResponse,status:number,message:string)=>send(res,status,{error:message});
const asCamel=(x:any)=>x?({...x, userId:x.user_id,fullName:x.full_name,createdAt:x.created_at,updatedAt:x.updated_at,lastSeenAt:x.last_seen_at,entityType:x.entity_type,entityId:x.entity_id,before:x.before_data,after:x.after_data,requesterId:x.requester_id,requesterName:x.requester_name,requesterEmail:x.requester_email,reviewedAt:x.reviewed_at,reviewedById:x.reviewed_by_id,reviewedByName:x.reviewed_by_name,reviewedByEmail:x.reviewed_by_email,approvedAt:x.status==='approved'?x.reviewed_at:undefined,approvedByName:x.status==='approved'?x.reviewed_by_name:undefined,approvedByEmail:x.status==='approved'?x.reviewed_by_email:undefined,rejectedAt:x.status==='rejected'?x.reviewed_at:undefined,rejectedByName:x.status==='rejected'?x.reviewed_by_name:undefined,rejectedByEmail:x.status==='rejected'?x.reviewed_by_email:undefined}):x;
const needNames=['Healthcare','Food supplies','Clothing','Shelter / Housing','Companionship / Visitation','Financial assistance','Mobility aids','Hygiene items'];
async function main(req:VercelRequest,res:VercelResponse){
 const queryPath=Array.isArray(req.query.path)?req.query.path.join('/'):String(req.query.path||'');
 const requestPath=String(req.url||'/').split('?')[0];
 const rawPath=queryPath||requestPath.replace(/^\/api(?=\/)/,'');
 const normalizedPath=rawPath.replace(/^\/+|\/+$/g,'').replace(/^api\//,'');
 const path='/'+normalizedPath;
 const method=req.method||'GET';
 if(path==='/public-dashboard' && method==='GET'){
  const {data,error}=await sb().rpc('foundation_public_dashboard');
  if(error)return fail(res,500,'Public dashboard data is temporarily unavailable.');
  return send(res,200,data||{totalBeneficiaries:0,totalDistributions:0,distributionsThisMonth:0,totalNeedsIdentified:0,needs:[]});
 }
 const token=String(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
 if(!token)return fail(res,401,'Please sign in to continue.');
 const client=sb(token);
 const {data:{user},error:authErr}=await client.auth.getUser();
 if(authErr||!user)return fail(res,401,'Your session has expired. Please sign in again.');
 let {data:member}=await client.from('foundation_team_members').select('*').eq('user_id',user.id).maybeSingle();
 let role=member?.role||null;
 const body=(req.body||{}) as any;
 // Invitation-based onboarding is permanently disabled.
 if(path==='/team/invite' || path==='/team/join' || path.startsWith('/team/invites/')) return fail(res,410,'Invitation-based access is disabled. Sign in or register to join as Staff.');
 if(path==='/me' && !role) {
  const {data:newRole,error:enrollError}=await client.rpc('self_register_staff');
  if(enrollError) return fail(res,403,enrollError.message);
  role=newRole||'staff';
  const refreshed=await client.from('foundation_team_members').select('*').eq('user_id',user.id).maybeSingle();
  member=refreshed.data;
 }
 const admin=['owner','admin'].includes(role||'');
 const staff=['owner','admin','staff'].includes(role||'');
 const me={userId:user.id,email:user.email,name:user.user_metadata?.full_name||user.user_metadata?.name||user.email};
 if(path==='/setup/claim'&&method==='POST'){
  const {data,error}=await client.rpc('claim_initial_owner');
  if(error)return fail(res,400,error.message);
  return send(res,200,{claimed:data});
 }
 if(path==='/me'&&method==='GET')return send(res,200,{...me,role});
 if(!staff && !(path.startsWith('/team/invites/') || path==='/team/join'))return fail(res,403,'Your account does not have an active foundation team role.');
 const table=(type:string)=>type==='beneficiary'?'beneficiaries_office_workspace':'distributions_office_workspace';
 const getRows=async(t:string)=>{const {data,error}=await client.from(t).select('*').order('created_at',{ascending:false}).limit(2000);if(error)throw error;return (data||[]).map((r:any)=>({...r.data,id:r.id,createdAt:r.created_at,updatedAt:r.updated_at}));};
 if(path==='/data'&&method==='GET'){
  try{const [b,d]=await Promise.all([getRows(table('beneficiary')),getRows(table('distribution'))]);const paths=b.map((x:any)=>x.photoPath).filter(Boolean);let photos:any={};if(paths.length){const {data}=await client.storage.from('beneficiary-photos').createSignedUrls(paths,3600);for(const f of data||[])if(f.path)photos[f.path]=f.signedUrl;}return send(res,200,{beneficiaries:b,distributions:d,beneficiaryPhotos:photos,beneficiaryNextToken:null,distributionNextToken:null});}catch(e:any){return fail(res,500,e.message);}
 }
 if(path==='/team'&&method==='GET'){
  const {data,error}=await client.from('foundation_team_members').select('*').order('created_at');
  if(error)return fail(res,500,error.message);
  const {data:presence}=await client.from('foundation_team_presence').select('*');
  const now=Date.now();
  return send(res,200,{members:(data||[]).map((m:any)=>{const p=(presence||[]).find((x:any)=>x.user_id===m.user_id);return {userId:m.user_id,email:m.email,name:m.full_name,role:m.role,lastSeenAt:p?.last_seen_at||null,online:!!p&&now-new Date(p.last_seen_at).getTime()<120000};})});
 }
 if(path==='/team/presence'&&method==='POST'){const {error}=await client.from('foundation_team_presence').upsert({user_id:user.id,last_seen_at:new Date().toISOString()});return error?fail(res,500,error.message):send(res,200,{online:true});}
 if(path==='/team/invite'&&method==='POST'){
  if(!admin)return fail(res,403,'Administrator access is required.');
  const email=String(body.email||'').trim().toLowerCase(),inviteRole=String(body.role||'staff');
  if(!email.includes('@')||!['staff','admin'].includes(inviteRole)||(inviteRole==='admin'&&role!=='owner'))return fail(res,400,'Choose a valid email and role.');
  const {data,error}=await client.from('foundation_team_invites').insert({email,role:inviteRole,invited_by:user.id}).select('*').single();
  if(error)return fail(res,500,error.message);
  return send(res,201,{email,emailed:false,joinUrl:locationUrl(req)+'/?invite='+data.code,code:data.code});
 }
 const inviteMatch=path.match(/^\/team\/invites\/([^/]+)$/);
 if(inviteMatch&&method==='GET'){const {data,error}=await client.from('foundation_team_invites').select('*').eq('code',inviteMatch[1]).is('accepted_at',null).maybeSingle();if(error||!data)return fail(res,404,'Invitation not found or already used.');return send(res,200,{email:data.email,role:data.role});}
 if(path==='/team/join'&&method==='POST'){
  const {data:inv,error}=await client.from('foundation_team_invites').select('*').eq('code',String(body.code||'')).is('accepted_at',null).maybeSingle();
  if(error||!inv)return fail(res,404,'Invitation not found or already used.');
  if(String(user.email||'').toLowerCase()!==inv.email.toLowerCase())return fail(res,403,'invite_not_allowed');
  const {error:up}=await client.from('foundation_team_members').upsert({user_id:user.id,email:user.email,full_name:me.name,role:inv.role});
  if(up)return fail(res,500,up.message);
  await client.from('foundation_team_invites').update({accepted_at:new Date().toISOString(),accepted_by:user.id}).eq('id',inv.id);
  return send(res,200,{joined:true,role:inv.role});
 }
 const teamMatch=path.match(/^\/team\/([^/]+)$/);
 if(teamMatch&&method==='PUT'){if(!admin)return fail(res,403,'Administrator access is required.');const nextRole=body.role;if(!['staff','admin'].includes(nextRole)||(nextRole==='admin'&&role!=='owner'))return fail(res,400,'Invalid role.');const {data,error}=await client.from('foundation_team_members').update({role:nextRole,updated_at:new Date().toISOString()}).eq('user_id',teamMatch[1]).select('*').maybeSingle();return error?fail(res,500,error.message):send(res,200,{userId:data?.user_id,role:data?.role});}
 if(teamMatch&&method==='DELETE'){if(!admin)return fail(res,403,'Administrator access is required.');if(teamMatch[1]===user.id)return fail(res,400,'You cannot remove your own access.');const {error}=await client.from('foundation_team_members').delete().eq('user_id',teamMatch[1]).neq('role','owner');return error?fail(res,500,error.message):send(res,200,{deleted:true});}
 if(path==='/approvals'&&method==='GET'){if(!admin)return fail(res,403,'Administrator access is required.');const {data,error}=await client.from('foundation_change_requests').select('*').order('created_at',{ascending:false}).limit(300);return error?fail(res,500,error.message):send(res,200,{requests:(data||[]).map(asCamel)});}
 const decision=path.match(/^\/approvals\/([^/]+)\/decision$/);
 if(decision&&method==='POST'){
  if(!admin)return fail(res,403,'Administrator access is required.');
  if(!['approve','reject'].includes(body.decision))return fail(res,400,'Choose approve or reject.');
  const {data:r,error}=await client.from('foundation_change_requests').select('*').eq('id',decision[1]).eq('status','pending').maybeSingle();
  if(error||!r)return fail(res,409,'This request was already reviewed or no longer exists.');
  if(body.decision==='approve'){
   if(r.action==='delete'){const {error:e}=await client.from(table(r.entity_type)).delete().eq('id',r.entity_id);if(e)return fail(res,500,e.message);}
   else {const update=r.action==='photo'?{photoPath:r.after_data?.photoPath}:r.after_data;const {error:e}=await client.from(table(r.entity_type)).update({data:update,updated_at:new Date().toISOString()}).eq('id',r.entity_id);if(e)return fail(res,500,e.message);}
  }
  const {data:reviewed,error:e}=await client.from('foundation_change_requests').update({status:body.decision==='approve'?'approved':'rejected',reviewed_at:new Date().toISOString(),reviewed_by_id:user.id,reviewed_by_name:me.name,reviewed_by_email:user.email,approver_role:role}).eq('id',r.id).eq('status','pending').select('*').maybeSingle();
  if(e||!reviewed)return fail(res,409,'Another administrator processed this request first.');
  return send(res,200,asCamel(reviewed));
 }
 const recordMatch=path.match(/^\/(beneficiaries|distributions)(?:\/([^/]+)(?:\/photo)?)?$/);
 if(recordMatch){
  const type=recordMatch[1]==='beneficiaries'?'beneficiary':'distribution',t=table(type),id=recordMatch[2];
  if(method==='POST'&&!id){
   const data={...body,createdAt:new Date().toISOString()};if(type==='beneficiary'&&!String(data.fullName||'').trim())return fail(res,400,'Beneficiary full name is required.');
   const {data:r,error}=await client.from(t).insert({data}).select('*').single();return error?fail(res,500,error.message):send(res,201,{...data,id:r.id});
  }
  if(id&&method==='PUT'){
   if(type==='beneficiary'&&!String(body.fullName||'').trim())return fail(res,400,'Beneficiary full name is required.');
   if(type==='distribution'&&(!body.beneficiaryId||!body.item||!body.quantity))return fail(res,400,'Beneficiary, item and quantity are required.');
   if(role==='staff'){const {data:existing}=await client.from(t).select('*').eq('id',id).maybeSingle();if(!existing)return fail(res,404,'Record not found.');const {data:r,error}=await client.from('foundation_change_requests').insert({entity_type:type,entity_id:id,action:'update',before_data:existing.data,after_data:body,requester_id:user.id,requester_name:me.name,requester_email:user.email}).select('id').single();return error?fail(res,500,error.message):send(res,202,{id,pendingApproval:true,requestId:r.id});}
   const {data:r,error}=await client.from(t).update({data:body,updated_at:new Date().toISOString()}).eq('id',id).select('*').maybeSingle();return error?fail(res,500,error.message):r?send(res,200,{...body,id}):fail(res,404,'Record not found.');
  }
  if(id&&method==='DELETE'){
   const {data:existing}=await client.from(t).select('*').eq('id',id).maybeSingle();if(!existing)return fail(res,404,'Record not found.');
   if(role==='staff'){const {data:r,error}=await client.from('foundation_change_requests').insert({entity_type:type,entity_id:id,action:'delete',before_data:existing.data,requester_id:user.id,requester_name:me.name,requester_email:user.email}).select('id').single();return error?fail(res,500,error.message):send(res,202,{pendingApproval:true,requestId:r.id});}
   const {error}=await client.from(t).delete().eq('id',id);return error?fail(res,500,error.message):send(res,200,{deleted:true,id});
  }
  if(id&&path.endsWith('/photo')&&method==='POST'&&type==='beneficiary'){
   const mime=body.contentType||'image/jpeg',match=String(body.data||'').match(/^data:([^;]+);base64,(.+)$/);if(!match||!['image/jpeg','image/png','image/webp'].includes(mime))return fail(res,400,'Upload a JPG, PNG or WebP image.');
   const ext=mime==='image/png'?'png':mime==='image/webp'?'webp':'jpg',filePath=(role==='staff'?'pending/':'')+id+'-'+Date.now()+'.'+ext,bytes=Buffer.from(match[2],'base64');
   const {error}=await client.storage.from('beneficiary-photos').upload(filePath,bytes,{contentType:mime,upsert:false});if(error)return fail(res,500,error.message);
   if(role==='staff'){const {data:request,error:e}=await client.from('foundation_change_requests').insert({entity_type:'beneficiary',entity_id:id,action:'photo',after_data:{photoPath:filePath},requester_id:user.id,requester_name:me.name,requester_email:user.email}).select('id').single();return e?fail(res,500,e.message):send(res,202,{pendingApproval:true,requestId:request.id});}
   const {error:e}=await client.from(t).update({data:{...((await client.from(t).select('data').eq('id',id).single()).data?.data||{}),photoPath:filePath}}).eq('id',id).select('id').single();if(e)return fail(res,500,e.message);const {data:signed}=await client.storage.from('beneficiary-photos').createSignedUrl(filePath,3600);return send(res,200,{photoPath:filePath,photoUrl:signed?.signedUrl});
  }
 }
 if(path==='/reports/summary'&&method==='GET'){
  const [b,d]=await Promise.all([getRows(table('beneficiary')),getRows(table('distribution'))]);const year=new Date().getFullYear();
  const monthly=Array.from({length:12},(_,i)=>({month:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][i],count:d.filter((x:any)=>{const dt=new Date(x.date);return !isNaN(dt.getTime())&&dt.getFullYear()===year&&dt.getMonth()===i;}).length}));
  return send(res,200,{generatedAt:new Date().toISOString(),year,totalBeneficiaries:b.length,totalDistributions:d.length,female:b.filter((x:any)=>x.gender==='Female').length,male:b.filter((x:any)=>x.gender==='Male').length,otherGender:b.filter((x:any)=>x.gender&& !['Male','Female'].includes(x.gender)).length,livingAlone:b.filter((x:any)=>x.livingAlone==='Yes').length,settled:b.filter((x:any)=>x.paymentStatus==='Settled').length,pending:b.filter((x:any)=>(x.paymentStatus||'Pending')==='Pending').length,monthly,needs:needNames.map(name=>({name,count:b.filter((x:any)=>Array.isArray(x.needs)&&x.needs.includes(name)).length})).sort((a,b)=>b.count-a.count),priority:['High','Medium','Low'].map(name=>({name,count:d.filter((x:any)=>x.priority===name).length}))});
 }
 if(path==='/reports/email'&&method==='POST')return fail(res,501,'Report email delivery is not configured yet. Connect an email provider before sending reports.');
 if(path==='/demo-seed'&&method==='POST'){
  if(!admin)return fail(res,403,'Administrator access is required.');
  const {count}=await client.from(table('beneficiary')).select('*',{count:'exact',head:true});if(count)return fail(res,409,'Demo data can only be loaded into an empty workspace.');
  const demo=[
   {fullName:'DEMO · Amina Yusuf',gender:'Female',age:'72',phone:'08030000001',address:'Oke Ila, Ado-Ekiti',maritalStatus:'Widowed',livingAlone:'No',healthConditions:'Hypertension',livelihood:'Petty trading',needs:['Healthcare','Food supplies','Companionship / Visitation']},
   {fullName:'DEMO · Samuel Adekunle',gender:'Male',age:'68',phone:'08030000002',address:'Basiri, Ado-Ekiti',maritalStatus:'Married',healthConditions:'Arthritis',livelihood:'Retired artisan',needs:['Healthcare','Shelter / Housing','Companionship / Visitation']},
   {fullName:'DEMO · Grace Oladipo',gender:'Female',age:'54',phone:'08030000003',address:'Ijigbo, Ado-Ekiti',maritalStatus:'Single',livelihood:'Market vendor',needs:['Food supplies','Clothing','Financial assistance']},
   {fullName:'DEMO · Peter Adebayo',gender:'Male',age:'61',phone:'08030000004',address:'Ajilosun, Ado-Ekiti',disability:'Mobility impairment',healthConditions:'Type 2 diabetes',needs:['Mobility aids','Healthcare','Hygiene items']},
   {fullName:'DEMO · Esther Bamidele',gender:'Female',age:'79',phone:'08030000005',address:'Ereguru, Ado-Ekiti',livingAlone:'Yes',healthConditions:'Reduced vision and hypertension',needs:['Food supplies','Shelter / Housing','Healthcare','Hygiene items']},
   {fullName:'DEMO · David Ojo',gender:'Male',age:'47',phone:'08030000006',address:'Atikankan, Ado-Ekiti',disability:'Visual impairment',livelihood:'Small-scale phone repairs',needs:['Mobility aids','Financial assistance','Clothing']},
   {fullName:'DEMO · Fatima Bello',gender:'Female',age:'63',phone:'08030000007',address:'Odo Ado, Ado-Ekiti',livingAlone:'Yes',healthConditions:'Chronic back pain',needs:['Healthcare','Food supplies','Shelter / Housing']},
   {fullName:'DEMO · Joseph Nwosu',gender:'Male',age:'58',phone:'08030000008',address:'Irona, Ado-Ekiti',disability:'Hearing impairment',needs:['Healthcare','Clothing','Financial assistance']},
   {fullName:'DEMO · Beatrice Akinola',gender:'Female',age:'70',phone:'08030000009',address:'Ijero Road, Ado-Ekiti',livingAlone:'Yes',healthConditions:'Arthritis',needs:['Companionship / Visitation','Food supplies','Healthcare']},
   {fullName:'DEMO · Michael Okafor',gender:'Male',age:'39',phone:'08030000010',address:'Ureje, Ado-Ekiti',disability:'Mobility impairment',needs:['Mobility aids','Financial assistance','Healthcare']}
  ];
  const people=demo.map((x:any)=>({...x,isDemo:true,createdAt:new Date().toISOString()}));
  const {data:created,error:createError}=await client.from(table('beneficiary')).insert(people.map(data=>({data}))).select('id');
  if(createError||!created)return fail(res,500,createError?.message||'Could not create demo profiles.');
  const rows=[
   [0,'Food supplies','1 food pack','2026-12-02','High'],[0,'Healthcare','Medication support','2026-11-15','High'],
   [1,'Mobility aids','1 walking stick','2026-10-08','High'],[2,'Clothing','2 clothing packs','2026-12-01','Medium'],
   [3,'Healthcare','Clinic transport support','2026-08-14','Medium'],[4,'Food supplies','1 food pack','2026-11-05','High'],
   [4,'Hygiene items','1 hygiene kit','2026-07-19','Medium'],[5,'Mobility aids','Mobility assessment','2026-06-11','Medium'],
   [6,'Food supplies','2 food packs','2026-12-03','High'],[7,'Clothing','1 clothing pack','2026-10-22','Low'],
   [8,'Companionship / Visitation','Home welfare visit','2026-11-28','Medium'],[9,'Mobility aids','1 pair of crutches','2026-09-17','High'],
   [9,'Financial assistance','Transport stipend','2026-12-01','Medium'],[7,'Healthcare','Hearing assessment','2026-08-06','Medium']
  ];
  const drows=rows.map((r:any)=>({data:{beneficiaryId:created[r[0]].id,beneficiaryName:people[r[0]].fullName,item:r[1],quantity:r[2],date:r[3],priority:r[4],distributedBy:'Demo Office Team',verifiedBy:'Demo Coordinator',remarks:'Fictional example record',isDemo:true}}));
  const {data:dids,error:distError}=await client.from(table('distribution')).insert(drows).select('id');
  if(distError||!dids)return fail(res,500,distError?.message||'Some demo distributions could not be saved.');
  return send(res,201,{seeded:true,beneficiaries:created.length,distributions:dids.length});
 }
 return fail(res,404,'API route not found.');
}
function locationUrl(req:VercelRequest){const proto=req.headers['x-forwarded-proto']||'https';const host=req.headers['x-forwarded-host']||req.headers.host;return String(proto)+'://'+String(host);}
export default async function handler(req:VercelRequest,res:VercelResponse){try{return await main(req,res);}catch(e:any){console.error('Foundation API error',e);return fail(res,500,'A server error occurred. Please try again.');}}
