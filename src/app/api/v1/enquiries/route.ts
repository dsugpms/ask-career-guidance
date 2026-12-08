import { NextRequest } from 'next/server';
import { z } from 'zod';
import { fail, ok } from '@/server/shared/errors';
import { enforceRateLimit } from '@/server/shared/rate-limit';
import { createLead } from '@/server/modules/crm/crm.service';

const enquirySchema = z.object({
  fullName: z.string().min(2, 'Please enter your full name.').max(100),
  phone: z.string().min(10, 'Please enter a valid 10-digit mobile number.').max(16),
  email: z.string().email('Please enter a valid email address.').optional().or(z.literal('')),
  district: z.string().max(80).optional(),
  interestedStream: z.string().max(60).optional(),
  interestedCourse: z.string().max(150).optional(),
  preferredCollege: z.string().max(180).optional(),
  preferredLocation: z.string().max(100).optional(),
  academicSummary: z.string().max(250).optional(),
  enquiryMessage: z.string().max(1000).optional(),
  sourceCode: z
    .enum([
      'WEBSITE_ENQUIRY',
      'CALLBACK_REQUEST',
      'COUNSELLING_BOOKING',
      'SCHOLARSHIP_ENQUIRY',
    ])
    .default('WEBSITE_ENQUIRY'),
  scheduleAppointmentFor: z.string().optional(),
  appointmentMode: z.enum(['IN_PERSON', 'VIDEO', 'PHONE']).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') ?? 'local';
    enforceRateLimit(`enquiry:${ip}`, 15, 60_000);

    const body = await req.json();
    const parsed = enquirySchema.parse(body);

    const lead = await createLead({
      fullName: parsed.fullName,
      phone: parsed.phone,
      email: parsed.email || null,
      district: parsed.district || null,
      interestedStream: parsed.interestedStream || null,
      interestedCourse: parsed.interestedCourse || null,
      preferredCollege: parsed.preferredCollege || null,
      preferredLocation: parsed.preferredLocation || null,
      academicSummary: parsed.academicSummary || null,
      enquiryMessage: parsed.enquiryMessage || null,
      sourceCode: parsed.sourceCode,
      scheduleAppointmentFor: parsed.scheduleAppointmentFor || null,
      appointmentMode: parsed.appointmentMode,
    });

    return ok(
      {
        referenceCode: lead.referenceCode,
        status: lead.status,
        assignedCounsellor: lead.assignedTo?.fullName ?? 'Admissions Desk',
        message: 'Thank you! Your enquiry has been recorded and assigned to our guidance team.',
      },
      201
    );
  } catch (err) {
    return fail(err);
  }
}
