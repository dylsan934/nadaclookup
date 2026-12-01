import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';
import { validateCmsRelease } from './weekly-repair.server';

const APPROVED_HISTORICAL_CATCH_UP_THROUGH = '2026-11-25';
type WeeklyClient = SupabaseClient<Database>;
type PipelineRun = {
 id: string;
 source_date: string;
 status: string;
 artifact_verified: boolean;
 validation_status: string;
 rejected_count: number;
};

function isoDay(date: Date) {
 return date.toISOString().slice(0,10);
}
export function nextWednesdayAfter(sourceDate: string) {
 const date = new Date(`${sourceDate}T00:00:00Z`);
 if (!/^\d{4}-\d{2}-\d{2}$/.test(sourceDate) || Number.isNaN(date.getTime()) || isoDay(date)!==sourceDate || date.getUTCDay()!==3) throw new Error('Invalid weekly publication date');
 date.setUTCDate(date.getUTCDate()+7);
 return isoDay(date);
}
async function pipelineRun(db: WeeklyClient, runId: string): Promise<PipelineRun> {
 const {data,error}=await db.rpc('nadac_pipeline_status');
 if(error)throw error;
 const run=(data ?? []).find(candidate=>candidate.id===runId);
 if(!run)throw new Error('Release run unavailable');
 return run;
}
async function invariant(db: WeeklyClient, runId: string) {
 const {data,error}=await db.rpc('nadac_public_invariant');
 const report=z.object({ok:z.boolean(),runId:z.string().nullable()}).passthrough().parse(data);
 if(error || report.runId!==runId || report.ok!==true)throw new Error('Published release consistency check failed');
}

/** Finishes one validated artifact. No recipient lookup, alert trigger, or email queue call belongs here. */
export async function publishValidatedRelease(db: WeeklyClient, runId: string) {
 const initial=await pipelineRun(db,runId);
 if(initial.status==='completed') {await invariant(db,runId);return {status:'already_published' as const,runId,sourceDate:initial.source_date};}
 if(!initial.artifact_verified || initial.validation_status!=='completed' || initial.rejected_count!==0)throw new Error('Release has not passed artifact validation');
 let stage='movers';
 try {
  const {error:moveStartError}=await db.rpc('nadac_start_stage',{p_run:runId,p_stage:stage,p_retry:initial.status==='failed'});if(moveStartError)throw moveStartError;
  const {error:linkError}=await db.rpc('nadac_link_previous',{p_run:runId});if(linkError)throw linkError;
  const {error:compareError}=await db.rpc('nadac_compare_run',{p_run:runId});if(compareError)throw compareError;
  const {error:moveCompleteError}=await db.rpc('nadac_complete_stage',{p_run:runId,p_stage:stage});if(moveCompleteError)throw moveCompleteError;
  stage='digest';
  const {error:digestStartError}=await db.rpc('nadac_start_stage',{p_run:runId,p_stage:stage,p_retry:initial.status==='failed'});if(digestStartError)throw digestStartError;
  const {error:prepareError}=await db.rpc('nadac_prepare_digest',{p_run:runId,p_recipients:[]});if(prepareError)throw prepareError;
  const {error:digestCompleteError}=await db.rpc('nadac_complete_stage',{p_run:runId,p_stage:stage});if(digestCompleteError)throw digestCompleteError;
  const ready=await pipelineRun(db,runId);
  if(ready.status!=='awaiting_review')throw new Error('Release did not reach the review-ready safeguard');
  stage='freshness';
  const {error:freshnessStartError}=await db.rpc('nadac_start_stage',{p_run:runId,p_stage:stage,p_retry:initial.status==='failed'});if(freshnessStartError)throw freshnessStartError;
  const {error:finalizeError}=await db.rpc('nadac_finalize_run',{p_run:runId});if(finalizeError)throw finalizeError;
  await invariant(db,runId);
  return {status:'published' as const,runId,sourceDate:initial.source_date};
 } catch(error) {
  await db.rpc('nadac_fail_run',{p_run:runId,p_stage:stage,p_reason:'Automatic verified publication stage failed'});
  throw error;
 }
}

/** Processes exactly one next release so retries remain bounded and chronological. */
export async function publishNextVerifiedRelease(db: WeeklyClient, now=new Date()) {
 const {error:expireError}=await db.rpc('nadac_expire_runs');if(expireError)throw expireError;
 const {data:status,error:statusError}=await db.rpc('nadac_public_status');
 if(statusError)throw statusError;
 const current=z.object({currentDate:z.string().nullable()}).passthrough().parse(status);
 if(!current.currentDate)throw new Error('No verified publication baseline');
 const sourceDate=nextWednesdayAfter(current.currentDate);
 if(sourceDate>isoDay(now))return {status:'up_to_date' as const,sourceDate:current.currentDate};
 const historical=sourceDate<=APPROVED_HISTORICAL_CATCH_UP_THROUGH;
 const validated=await validateCmsRelease(db,sourceDate,{historical});
 return publishValidatedRelease(db,validated.runId);
}
