import {describe,expect,it} from 'vitest';
import {describePublicationError} from '@/lib/publication-error';

describe('publication failure reporting', () => {
  it('keeps the database reason from a Supabase RPC failure', () => {
    const rpcError = {code: '42P01', message: 'relation "nadac_release_records" does not exist', details: 'Stage: freshness'};
    expect(describePublicationError(rpcError)).toBe('42P01 · relation "nadac_release_records" does not exist · Stage: freshness');
  });

  it('keeps the message from a thrown Error', () => {
    expect(describePublicationError(new Error('Public surface release invariant failed'))).toBe('Public surface release invariant failed');
    expect(describePublicationError(new Error(''))).toBe('Error with no message');
  });

  it('serializes other objects instead of reporting nothing', () => {
    expect(describePublicationError({status: 503, text: 'upstream unavailable'})).toBe('{"status":503,"text":"upstream unavailable"}');
  });

  it('falls back to Unknown error for values with no usable detail', () => {
    expect(describePublicationError(undefined)).toBe('Unknown error');
    expect(describePublicationError(null)).toBe('Unknown error');
    expect(describePublicationError('boom')).toBe('Unknown error');
    expect(describePublicationError({})).toBe('Unknown error');
  });
});
