// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import checkout from '../../api/create-checkout-session';
import generate from '../../api/generate';

const call = async (handler, req) => {
  const res = {
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
  };
  await handler({ method: 'POST', headers: {}, ...req }, res);
  return res;
};

afterEach(() => vi.unstubAllEnvs());

describe('generate', () => {
  it('rejects other methods and missing input', async () => {
    expect((await call(generate, { method: 'GET' })).code).toBe(405);
    expect((await call(generate, {})).code).toBe(400);
  });
  it.each(['price', 'warranty', 'partnerContact', 'constructor'])('will not write %s', async (fieldName) => {
    expect((await call(generate, { body: { fieldName, currentFormData: {} } })).code).toBe(400);
  });
  it('says so when no key is set', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    vi.stubEnv('VITE_GEMINI_API_KEY', '');
    expect((await call(generate, { body: { fieldName: 'productName', currentFormData: {} } })).code).toBe(503);
  });
});

describe('checkout', () => {
  it('rejects unknown plans', async () => {
    expect((await call(checkout, { body: { tier: 'gold' } })).code).toBe(400);
  });
  it('does not pretend to succeed without a Stripe key', async () => {
    vi.stubEnv('STRIPE_SECRET_KEY', '');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect((await call(checkout, { body: { tier: 'pro' } })).code).toBe(503);
  });
});
