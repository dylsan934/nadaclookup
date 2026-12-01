// @vitest-environment node
import {describe,it,expect,vi,beforeEach} from 'vitest';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {Database} from '@/integrations/supabase/types';
import {publishNextVerifiedRelease,publishValidatedRelease,nextWednesdayAfter} from '@/lib/weekly-scheduler.server';
import {validateCmsRelease} from '@/lib/weekly-repair.server';

vi.mock('@/lib/weekly-repair.server',()=>({validateCmsRelease:vi.fn()}));
const run={id:'11111111-1111-4111-8111-111111111111',source_date:'2026-10-28',status:'validated',artifact_verified:true,validation_status:'completed',rejected_count:0};
type Call={fn:string;args:Record<string,unknown>};
function fixture(overrides:Partial<typeof run>={},reviewReady=true) {
 const calls:Call[]=[];let current={...run,...overrides};let completed=current.status==='completed';
 const db={rpc:vi.fn(async(fn:string,args:Record<string,unknown>={})=>{
  calls.push({fn,args});
  if(fn==='nadac_expire_runs')return {data:0,error:null};
  if(fn==='nadac_public_status')return {data:{currentDate:'2026-10-21'},error:null};
  if(fn==='nadac_pipeline_status')return {data:[current],error:null};
  if(fn==='nadac_complete_stage'&&args['p_stage']==='digest'&&reviewReady)current={...current,status:'awaiting_review'};
  if(fn==='nadac_finalize_run'){completed=true;current={...current,status:'completed'};}
  if(fn==='nadac_public_invariant')return {data:completed?{ok:true,runId:run.id}:{ok:false,runId:null},error:null};
  return {data:null,error:null};
 })} as unknown as SupabaseClient<Database>;
 return {db,calls,getRun:()=>current};
}
beforeEach(()=>vi.mocked(validateCmsRelease).mockReset());
describe('verified weekly scheduler',()=>{
 it('advances only to the immediately following Wednesday',()=>{
  expect(nextWednesdayAfter('2026-10-21')).toBe('2026-10-28');
  expect(()=>nextWednesdayAfter('2026-10-22')).toThrow('Invalid weekly publication date');
 });
 it('validates the approved backlog as historical and publishes through the review-ready gate',async()=>{
  const {db,calls}=fixture();vi.mocked(validateCmsRelease).mockResolvedValue({runId:run.id,validated:true});
  const result=await publishNextVerifiedRelease(db,new Date('2026-12-01T03:00:00Z'));
  expect(result).toEqual({status:'published',runId:run.id,sourceDate:'2026-10-28'});
  expect(validateCmsRelease).toHaveBeenCalledWith(db,'2026-10-28',{historical:true});
  expect(calls.map(c=>c.fn)).toEqual(expect.arrayContaining(['nadac_compare_run','nadac_prepare_digest','nadac_finalize_run','nadac_public_invariant']));
  expect(calls.find(c=>c.fn==='nadac_prepare_digest')?.args).toEqual({p_run:run.id,p_recipients:[]});
  expect(calls.some(c=>/alert|email|recipient/i.test(c.fn))).toBe(false);
 });
 it('does not finalize when review-ready status is not reached',async()=>{
  const {db,calls}=fixture({status:'processing'},false);
  await expect(publishValidatedRelease(db,run.id)).rejects.toThrow('review-ready');
  expect(calls.some(c=>c.fn==='nadac_finalize_run')).toBe(false);
  expect(calls.some(c=>c.fn==='nadac_fail_run'&&c.args['p_stage']==='digest')).toBe(true);
 });
 it('is idempotent for an already published release',async()=>{
  const {db,calls}=fixture({status:'completed'});
  const result=await publishValidatedRelease(db,run.id);
  expect(result.status).toBe('already_published');
  expect(calls.some(c=>c.fn==='nadac_finalize_run')).toBe(false);
 });
 it('does not fetch a future release',async()=>{
  const {db}=fixture();
  const result=await publishNextVerifiedRelease(db,new Date('2026-10-27T03:00:00Z'));
  expect(result).toEqual({status:'up_to_date',sourceDate:'2026-10-21'});
  expect(validateCmsRelease).not.toHaveBeenCalled();
 });
});
