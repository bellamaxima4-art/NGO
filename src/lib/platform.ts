import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
export const supabase = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

type ApiResponse<T=any> = { data:T };
async function request<T=any>(method:string,path:string,body?:any,config?:any):Promise<ApiResponse<T>> {
  const { data:{session} } = await supabase.auth.getSession();
  const params = config?.params ? new URLSearchParams(Object.entries(config.params).filter(([,v])=>v!==undefined && v!==null).map(([k,v])=>[k,String(v)])).toString() : '';
  const urlPath = path + (params ? (path.includes('?')?'&':'?') + params : '');
  const response = await fetch(urlPath, {
    method,
    headers: { 'Content-Type':'application/json', ...(session?.access_token ? {Authorization:'Bearer '+session.access_token} : {}) },
    ...(body === undefined ? {} : {body:JSON.stringify(body)}),
    cache:'no-store'
  });
  const data = await response.json().catch(()=>({error:'The server returned an invalid response.'}));
  if (!response.ok) { const error:any = new Error(data?.error || 'Request failed'); error.response={data,status:response.status}; throw error; }
  return {data};
}
export const api = {
 get:(path:string,config?:any)=>request('GET',path,undefined,config),
 post:(path:string,body?:any)=>request('POST',path,body),
 put:(path:string,body?:any)=>request('PUT',path,body),
 delete:(path:string)=>request('DELETE',path)
};
export const auth = {
 getUser: async()=>{ const {data,error}=await supabase.auth.getUser(); if(error) throw error; return data.user ? {userId:data.user.id,email:data.user.email,name:data.user.user_metadata?.full_name || data.user.user_metadata?.name || data.user.email} : null; },
 signInWithGoogle: async(redirectTo:string)=>{const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo}});if(error)throw error;},
 signInWithPassword: async(email:string,password:string)=>{const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;return data;},
 signUp: async(email:string,password:string,name:string)=>{const {data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:name}}});if(error)throw error;return data;},
 signOut: async()=>{const {error}=await supabase.auth.signOut();if(error)throw error;}
};
export const invitesClient = {
 getPendingCode:()=>new URLSearchParams(window.location.search).get('invite') || sessionStorage.getItem('foundation-invite-code') || '',
 clearPendingCode:()=>{sessionStorage.removeItem('foundation-invite-code');}
};
