import { expect, it } from 'vitest';
import { estimateMailto } from './estimate';

it('carries every field and cannot be broken out of', () => {
  const link = estimateMailto('hi@example.com', {
    firstName: 'Ann', lastName: 'Lee', email: 'ann@example.com', details: 'Two rooms & a hall\n&bcc=x@example.com',
  });
  const url = new URL(link);
  expect(url.pathname).toBe('hi@example.com');
  expect([...url.searchParams.keys()]).toEqual(['subject', 'body']);
  expect(url.searchParams.get('body')).toBe('Name: Ann Lee\nEmail: ann@example.com\n\nTwo rooms & a hall\n&bcc=x@example.com');
});
