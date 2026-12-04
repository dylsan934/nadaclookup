import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
import { describePublicationError } from '@/lib/publication-error';

const bodySchema=z.object({}).strict();
const headers={'Cache-Control':'private, no-store'};
export const Route=createFileRoute('/api/public/weekly-nadac-publish')({
 server:{handlers:{POST:async({request})=>{
  const authError=await authenticateCronRequest(request);if(authError)return authError;
  let body:unknown;
  try {body=await request.json();}catch {return Response.json({ok:false,error:'Invalid JSON body'},{status:400,headers});}
  const input=bodySchema.safeParse(body);if(!input.success)return Response.json({ok:false,error:'Expected an empty JSON object'},{status:400,headers});
  try {
   const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
   const {publishNextVerifiedRelease}=await import('@/lib/weekly-scheduler.server');
   const result=await publishNextVerifiedRelease(supabaseAdmin);
   return Response.json({ok:true,...result},{headers});
  }catch(error) {
   console.error('Verified weekly publication failed',describePublicationError(error));
   return Response.json({ok:false,error:'Verified release did not publish. Review the private stage history.'},{status:500,headers});
  }
 }}},
});
