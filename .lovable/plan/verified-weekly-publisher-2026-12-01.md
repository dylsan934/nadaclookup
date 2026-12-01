# Verified weekly publisher

## What changes
- Add one authenticated scheduled endpoint that runs the existing verified release pipeline instead of the legacy importer.
- Process the next unpublished Wednesday in chronological order. The approved catch-up covers October 28 through November 25; future releases then use the same path.
- Reuse the exact CMS artifact parser, checksum and record-count checks, leading-zero NDC handling, per-record effective dates, consecutive-release comparisons, private preview preparation, and transactional publication pointer.
- Advance only review-ready releases with every required stage complete, zero rejected rows, a completed immediate predecessor, and a passing public consistency check. Any failure stops the sequence and leaves the last good snapshot public.
- Keep weekly digest emails paused and do not invoke the legacy saved-drug email sender.

## Schedule cutover
- Verify the new endpoint and a real scheduled callback before pausing the legacy Wednesday NADAC and Movers jobs.
- Keep the existing Wednesday 06:00 UTC cadence and the separate FUL schedule unchanged.
- Run the approved backlog in order, then confirm the latest verified snapshot and public labels agree.

## Verification
- Add tests for automatic chronological advancement, blocked publication on failed safeguards, retries/idempotency, and zero email queue activity.
- Run the full test suite, TypeScript check, production build, and live schedule/publication checks.

## Technical notes
- The cron route will verify the managed scheduling credential before loading privileged backend access.
- Each invocation handles one release so a large backlog does not turn into one long, fragile request; catch-up invocations repeat until current.
