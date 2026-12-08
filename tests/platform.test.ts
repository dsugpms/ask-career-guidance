import { describe, it, expect } from 'vitest';
import { formatINR, normalizePhone, slugify } from '@/lib/format';
import { evaluateCutoff } from '@/server/modules/cutoff/cutoff.service';
import { createLead } from '@/server/modules/crm/crm.service';
import { getFounderProfile } from '@/server/modules/cms/founder.service';
import prisma from '@/lib/prisma';

describe('Formatting & Input Utilities', () => {
  it('normalizes 10-digit Indian mobile numbers to +91 format', () => {
    expect(normalizePhone('9876543210')).toBe('+919876543210');
    expect(normalizePhone('91 98765 43210')).toBe('+919876543210');
  });

  it('formats INR amounts cleanly', () => {
    expect(formatINR(55000)).toContain('55,000');
    expect(formatINR(null)).toBe('On Request');
  });

  it('generates clean URL slugs', () => {
    expect(slugify('ASK Career Guidance Perambalur!')).toBe('ask-career-guidance-perambalur');
  });
});

describe('Cutoff & Eligibility Rules (DB-Backed)', () => {
  it('computes TNEA Engineering 200-mark cutoff accurately', async () => {
    const res = await evaluateCutoff({
      stream: 'ENGINEERING',
      mathematics: 96,
      physics: 90,
      chemistry: 88,
    });
    expect(res.score).toBe(185);
    expect(res.maxScore).toBe(200);
    expect(res.disclaimer).toContain('TNEA');
  });

  it('rejects out-of-range marks', async () => {
    await expect(
      evaluateCutoff({
        stream: 'ENGINEERING',
        mathematics: 105,
        physics: 80,
        chemistry: 80,
      })
    ).rejects.toThrow();
  });
});

describe('Lead Capture, Deduplication & Assignment', () => {
  it('records public enquiry, detects duplicate phone, and cleans up test record', async () => {
    const uniquePhone = `99900${Math.floor(10000 + Math.random() * 89999)}`;

    const first = await createLead({
      fullName: 'UAT Test Student One',
      phone: uniquePhone,
      district: 'Perambalur',
      interestedStream: 'ENGINEERING',
      sourceCode: 'WEBSITE_ENQUIRY',
    });

    expect(first.referenceCode).toMatch(/^ASK-LD-/);
    expect(first.duplicateFlag).toBe(false);

    const second = await createLead({
      fullName: 'UAT Test Student Duplicate',
      phone: uniquePhone,
      district: 'Perambalur',
      interestedStream: 'ENGINEERING',
      sourceCode: 'CALLBACK_REQUEST',
    });

    expect(second.duplicateFlag).toBe(true);
    expect(second.duplicateOfLeadId).toBe(first.id);

    // Cleanup UAT test leads
    await prisma.lead.deleteMany({
      where: { id: { in: [first.id, second.id] } },
    });
  });
});

describe('Founder & Leadership Profile (DB-Backed)', () => {
  it('loads admin-configured founder details and exact counter values', async () => {
    const founder = await getFounderProfile();
    expect(founder.name).toBe('Kannan Archunan');
    expect(founder.designation).toContain('CEO');
    expect(founder.experienceYears).toBe(15);
    expect(founder.admissionsCount).toBe(20000);
    expect(founder.photoUrl).toBe('/images/founder-kannan.jpg');
  });
});
