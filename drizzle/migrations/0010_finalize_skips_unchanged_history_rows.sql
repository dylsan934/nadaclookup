CREATE OR REPLACE FUNCTION public.nadac_finalize_run(p_run uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r nadac_import_runs; prev_date date; n integer;
BEGIN
 PERFORM pg_advisory_xact_lock(87101017);
 SELECT * INTO r FROM nadac_import_runs WHERE id=p_run FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown run'; END IF;
 IF r.status='completed' THEN RETURN; END IF;
 SELECT count(*) INTO n FROM nadac_release_records WHERE run_id=p_run;
 IF r.search_status<>'completed' OR r.current_price_status<>'completed' OR r.drug_page_status<>'completed' OR r.movers_status<>'completed'
 OR r.homepage_status<>'completed' OR r.digest_status<>'completed' OR r.record_count<>r.expected_count OR n<>r.expected_count OR r.rejected_count<>0 OR r.failure_reason IS NOT NULL
 THEN RAISE EXCEPTION 'All stages must succeed before publication'; END IF;
 IF r.baseline THEN UPDATE nadac_import_runs SET freshness_status='completed',status='completed',completed_at=now() WHERE id=p_run; RETURN; END IF;
 SELECT source_date INTO prev_date FROM nadac_import_runs WHERE id=r.previous_run_id AND status='completed' AND record_count=expected_count AND search_status='completed';
 IF prev_date IS NULL OR prev_date<>r.source_date-7 THEN RAISE EXCEPTION 'Immediately preceding completed release required'; END IF;
 IF EXISTS(SELECT 1 FROM nadac_publication b JOIN nadac_import_runs c ON c.id=b.current_run_id WHERE c.source_date>=r.source_date AND c.id<>p_run) THEN RAISE EXCEPTION 'Cannot publish an older release'; END IF;
 -- Keep searchable history unchanged during historical repair. Live scheduling is not cut over here.
 -- Only rows that differ from history are written; identical rows already satisfy the release's end state.
 IF NOT r.historical THEN
 INSERT INTO nadac_drugs(ndc,drug_name,nadac_per_unit,effective_date,pricing_unit,pharmacy_type,explanation)
 SELECT c.ndc,c.drug_name,c.nadac_per_unit,c.effective_date,c.pricing_unit,c.pharmacy_type,c.explanation
 FROM nadac_release_records c WHERE c.run_id=p_run
 AND NOT EXISTS(SELECT 1 FROM nadac_drugs d WHERE d.ndc=c.ndc AND d.effective_date=c.effective_date
  AND d.drug_name=c.drug_name AND d.nadac_per_unit=c.nadac_per_unit
  AND d.pricing_unit IS NOT DISTINCT FROM c.pricing_unit
  AND d.pharmacy_type IS NOT DISTINCT FROM c.pharmacy_type
  AND d.explanation IS NOT DISTINCT FROM c.explanation)
 ON CONFLICT(ndc,effective_date) DO UPDATE SET drug_name=EXCLUDED.drug_name,nadac_per_unit=EXCLUDED.nadac_per_unit,pricing_unit=EXCLUDED.pricing_unit,pharmacy_type=EXCLUDED.pharmacy_type,explanation=EXCLUDED.explanation;
 END IF;
 SELECT source_date INTO prev_date FROM nadac_import_runs WHERE id=r.previous_run_id;
 INSERT INTO weekly_movers(effective_date,previous_date,top_increases,top_decreases,total_changed,run_id)
 VALUES(r.source_date,prev_date,r.top_increases,r.top_decreases,r.total_changed,p_run)
 ON CONFLICT(effective_date) DO UPDATE SET previous_date=EXCLUDED.previous_date,top_increases=EXCLUDED.top_increases,top_decreases=EXCLUDED.top_decreases,total_changed=EXCLUDED.total_changed,run_id=EXCLUDED.run_id,created_at=now();
 UPDATE nadac_import_runs SET status='completed',freshness_status='completed',completed_at=now(),failure_reason=NULL WHERE id=p_run;
 INSERT INTO nadac_publication(id,current_run_id) VALUES(1,p_run) ON CONFLICT(id) DO UPDATE SET current_run_id=p_run;
 SELECT count(*) INTO n FROM nadac_published_drugs WHERE run_id=p_run AND publication_date=r.source_date;
 IF n<>r.expected_count OR NOT EXISTS(SELECT 1 FROM weekly_movers WHERE run_id=p_run AND effective_date=r.source_date AND previous_date=prev_date AND total_changed=r.total_changed)
 THEN RAISE EXCEPTION 'Public surface release invariant failed'; END IF;
END $$;