import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  saveWebsiteDraftSchema,
  subdomainSlugSchema,
  updateLeadStatusSchema,
} from '@fitpro/validation';
import { LeadStatus } from '@fitpro/constants';
import { normalizeSlug, validateSlugFormat } from '../modules/trainers/slug.service.js';

describe('Subdomain slug rules', () => {
  it('normalizes messy names into clean slugs', () => {
    assert.equal(normalizeSlug('  Coach Rahul Fitness! '), 'coach-rahul-fitness');
    assert.equal(normalizeSlug('iron--temple___99'), 'iron-temple-99');
    assert.equal(normalizeSlug('---abc---'), 'abc');
  });

  it('rejects reserved subdomains', () => {
    for (const reserved of ['admin', 'www', 'api', 'preview', 'fitpro']) {
      assert.equal(subdomainSlugSchema.safeParse(reserved).success, false);
      assert.notEqual(validateSlugFormat(reserved), null);
    }
  });

  it('accepts valid coach handles and rejects bad syntax', () => {
    assert.equal(subdomainSlugSchema.safeParse('coach-rahul').success, true);
    assert.equal(subdomainSlugSchema.safeParse('iron99').success, true);
    assert.equal(subdomainSlugSchema.safeParse('ab').success, false);
    assert.equal(subdomainSlugSchema.safeParse('-leading').success, false);
    assert.equal(subdomainSlugSchema.safeParse('double--dash').success, false);
  });
});

describe('Website draft & lead validation', () => {
  it('accepts a valid website draft payload', () => {
    const res = saveWebsiteDraftSchema.safeParse({
      slug: 'iron-rahul',
      templateKey: 'clinical-forest',
      theme: {
        accentColor: '#0D8075',
        surfaceMode: 'light',
        buttonStyle: 'rounded',
      },
      content: {
        brandName: 'Iron Rahul Coaching',
        logoUrl: '/images/workout-active-hero.jpg',
        heroHeadline: 'Get strong for life',
      },
    });
    assert.equal(res.success, true);
  });

  it('rejects javascript: logo URLs and invalid template keys', () => {
    const badLogo = saveWebsiteDraftSchema.safeParse({
      templateKey: 'clinical-forest',
      theme: { accentColor: '#0D8075', surfaceMode: 'light', buttonStyle: 'rounded' },
      content: { brandName: 'Test Brand', logoUrl: 'javascript:alert(1)' },
    });
    assert.equal(badLogo.success, false);

    const badTpl = saveWebsiteDraftSchema.safeParse({
      templateKey: 'unknown-theme',
      theme: { accentColor: '#0D8075', surfaceMode: 'light', buttonStyle: 'rounded' },
      content: { brandName: 'Test Brand' },
    });
    assert.equal(badTpl.success, false);
  });

  it('validates lead status transitions', () => {
    assert.equal(updateLeadStatusSchema.safeParse({ status: LeadStatus.CONTACTED }).success, true);
    assert.equal(updateLeadStatusSchema.safeParse({ status: LeadStatus.CONVERTED }).success, true);
    assert.equal(updateLeadStatusSchema.safeParse({ status: 'bogus' }).success, false);
  });
});
