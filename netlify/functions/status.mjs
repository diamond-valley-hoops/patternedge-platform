export const handler=async(event)=>{
 const headers={'Content-Type':'application/json','Cache-Control':'no-store'};
 if(event.httpMethod!=='GET')return {statusCode:405,headers,body:'{}'};
 const e=process.env;
 const url=e.PATTERNEDGE_SUPABASE_URL||'', key=e.PATTERNEDGE_SUPABASE_PUBLIC_KEY||'';
 const publicKey=key.startsWith('sb_publishable_');
 const cloud=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&publicKey;
 return {statusCode:200,headers,body:JSON.stringify({release:'1.0-staging',cloudConfigured:cloud,aiConfigured:!!(e.OPENAI_API_KEY&&e.OPENAI_MODEL&&(e.PATTERNEDGE_PILOT_CODE||'').length>=24),...(cloud?{url,key}:{})})};
};
