import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { normalizePhone } from '@/lib/format';
import { AppError, fail, ok } from '@/server/shared/errors';
import { requireAuth } from '@/server/modules/auth/auth.service';
import { getOrCreateStudentApplication } from '@/server/modules/applications/applications.service';
import { recordAudit } from '@/server/modules/audit/audit.service';
import { dispatchNotification } from '@/server/modules/notifications/notification.service';

export async function GET() {
  try {
    const user = await requireAuth();
    if (!user.studentId) {
      throw new AppError(403, 'STUDENT_PORTAL_ONLY', 'This endpoint requires a student account.');
    }

    const student = await prisma.student.findUnique({
      where: { id: user.studentId },
      include: {
        user: { select: { fullName: true, email: true, phone: true } },
        guardians: true,
        academicRecords: { orderBy: { passingYear: 'desc' } },
        consents: { orderBy: { grantedAt: 'desc' } },
        parentLinks: {
          include: { parentUser: { select: { id: true, fullName: true, phone: true, email: true } } },
        },
        scholarshipApplications: {
          include: { scholarship: { select: { title: true, provider: true, maxBenefitAmount: true } } },
        },
        appointments: {
          include: { counsellor: { select: { fullName: true } } },
          orderBy: { scheduledFor: 'desc' },
        },
      },
    });

    if (!student) {
      throw new AppError(404, 'STUDENT_NOT_FOUND', 'Student profile not found.');
    }

    const application = await getOrCreateStudentApplication(student.id);
    const colleges = await prisma.college.findMany({
      where: { deletedAt: null, isPublished: true },
      include: {
        courses: { where: { deletedAt: null, isPublished: true } },
      },
      orderBy: { name: 'asc' },
    });

    const notifications = await prisma.outboundMessage.findMany({
      where: {
        OR: [
          ...(student.user.phone ? [{ recipient: student.user.phone }] : []),
          ...(student.user.email ? [{ recipient: student.user.email }] : []),
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 15,
    });

    return ok({ student, application, colleges, notifications });
  } catch (err) {
    return fail(err);
  }
}

const updatePortalSchema = z.object({
  action: z.enum([
    'SAVE_PROFILE',
    'SAVE_GUARDIAN',
    'SAVE_ACADEMIC',
    'SAVE_PREFERENCES',
    'SUBMIT_APPLICATION',
    'AUTHORIZE_PARENT',
    'REVOKE_PARENT',
  ]),
  fullName: z.string().min(2).optional(),
  dateOfBirth: z.string().optional(),
  gender: z.string().optional(),
  community: z.string().optional(),
  addressLine: z.string().optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  pincode: z.string().optional(),
  guardianName: z.string().optional(),
  guardianRelationship: z.string().optional(),
  guardianPhone: z.string().optional(),
  guardianEmail: z.string().optional(),
  guardianOccupation: z.string().optional(),
  level: z.string().optional(),
  boardOrUniv: z.string().optional(),
  schoolOrCollege: z.string().optional(),
  passingYear: z.number().int().optional(),
  stream: z.string().optional(),
  percentage: z.number().min(0).max(100).optional(),
  physicsMarks: z.number().min(0).max(100).optional(),
  chemistryMarks: z.number().min(0).max(100).optional(),
  mathsMarks: z.number().min(0).max(100).optional(),
  biologyMarks: z.number().min(0).max(100).optional(),
  preferences: z
    .array(
      z.object({
        collegeId: z.string().uuid(),
        courseId: z.string().uuid(),
        hostelNeeded: z.boolean().default(false),
      })
    )
    .optional(),
  declarationAccepted: z.boolean().optional(),
  parentPhone: z.string().optional(),
  parentName: z.string().optional(),
  parentLinkId: z.string().uuid().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth();
    if (!user.studentId) {
      throw new AppError(403, 'STUDENT_PORTAL_ONLY', 'Student profile required.');
    }

    const body = await req.json();
    const parsed = updatePortalSchema.parse(body);
    const application = await getOrCreateStudentApplication(user.studentId);

    if (parsed.action === 'SAVE_PROFILE') {
      if (parsed.fullName) {
        await prisma.user.update({
          where: { id: user.id },
          data: { fullName: parsed.fullName.trim() },
        });
      }
      await prisma.student.update({
        where: { id: user.studentId },
        data: {
          dateOfBirth: parsed.dateOfBirth,
          gender: parsed.gender,
          community: parsed.community,
          addressLine: parsed.addressLine,
          city: parsed.city,
          district: parsed.district,
          pincode: parsed.pincode,
        },
      });
      await prisma.application.update({
        where: { id: application.id },
        data: { currentStep: Math.max(application.currentStep, 2) },
      });
      return ok({ message: 'Personal profile saved.' });
    }

    if (parsed.action === 'SAVE_GUARDIAN') {
      if (!parsed.guardianName || !parsed.guardianPhone) {
        throw new AppError(400, 'GUARDIAN_REQUIRED', 'Guardian name and phone are required.');
      }
      const existing = await prisma.guardian.findFirst({ where: { studentId: user.studentId } });
      if (existing) {
        await prisma.guardian.update({
          where: { id: existing.id },
          data: {
            fullName: parsed.guardianName,
            relationship: parsed.guardianRelationship || 'Parent',
            phone: normalizePhone(parsed.guardianPhone),
            email: parsed.guardianEmail || null,
            occupation: parsed.guardianOccupation || null,
          },
        });
      } else {
        await prisma.guardian.create({
          data: {
            studentId: user.studentId,
            fullName: parsed.guardianName,
            relationship: parsed.guardianRelationship || 'Parent',
            phone: normalizePhone(parsed.guardianPhone),
            email: parsed.guardianEmail || null,
            occupation: parsed.guardianOccupation || null,
          },
        });
      }
      await prisma.application.update({
        where: { id: application.id },
        data: { currentStep: Math.max(application.currentStep, 3) },
      });
      return ok({ message: 'Parent/Guardian details saved.' });
    }

    if (parsed.action === 'SAVE_ACADEMIC') {
      if (!parsed.level || !parsed.boardOrUniv || !parsed.schoolOrCollege || parsed.percentage === undefined) {
        throw new AppError(400, 'ACADEMIC_REQUIRED', 'Academic level, board, school, and percentage are required.');
      }
      const existing = await prisma.academicRecord.findFirst({
        where: { studentId: user.studentId, level: parsed.level },
      });
      const data = {
        boardOrUniv: parsed.boardOrUniv,
        schoolOrCollege: parsed.schoolOrCollege,
        passingYear: parsed.passingYear ?? 2026,
        stream: parsed.stream || null,
        percentage: parsed.percentage,
        physicsMarks: parsed.physicsMarks ?? null,
        chemistryMarks: parsed.chemistryMarks ?? null,
        mathsMarks: parsed.mathsMarks ?? null,
        biologyMarks: parsed.biologyMarks ?? null,
      };
      if (existing) {
        await prisma.academicRecord.update({ where: { id: existing.id }, data });
      } else {
        await prisma.academicRecord.create({
          data: { studentId: user.studentId, level: parsed.level, ...data },
        });
      }
      await prisma.application.update({
        where: { id: application.id },
        data: { currentStep: Math.max(application.currentStep, 4) },
      });
      return ok({ message: 'Academic details saved.' });
    }

    if (parsed.action === 'SAVE_PREFERENCES') {
      if (!parsed.preferences || parsed.preferences.length === 0) {
        throw new AppError(400, 'PREFERENCES_REQUIRED', 'Select at least one college and course preference.');
      }
      await prisma.applicationPreference.deleteMany({ where: { applicationId: application.id } });
      await prisma.applicationPreference.createMany({
        data: parsed.preferences.map((pref, idx) => ({
          applicationId: application.id,
          rank: idx + 1,
          collegeId: pref.collegeId,
          courseId: pref.courseId,
          hostelNeeded: pref.hostelNeeded,
        })),
      });
      await prisma.application.update({
        where: { id: application.id },
        data: { currentStep: Math.max(application.currentStep, 5) },
      });
      return ok({ message: 'Course & college preferences saved.' });
    }

    if (parsed.action === 'SUBMIT_APPLICATION') {
      if (!parsed.declarationAccepted) {
        throw new AppError(400, 'DECLARATION_REQUIRED', 'Please accept the student declaration before submitting.');
      }
      const prefCount = await prisma.applicationPreference.count({ where: { applicationId: application.id } });
      if (prefCount === 0) {
        throw new AppError(400, 'PREFERENCES_MISSING', 'Add at least one course preference before submitting.');
      }

      const prevStatus = application.status;
      const updated = await prisma.application.update({
        where: { id: application.id },
        data: {
          status: prevStatus === 'DRAFT' ? 'SUBMITTED' : prevStatus,
          declarationAccepted: true,
          submittedAt: application.submittedAt ?? new Date(),
          currentStep: 6,
        },
      });

      if (prevStatus === 'DRAFT') {
        await prisma.applicationStatusHistory.create({
          data: {
            applicationId: application.id,
            fromStatus: 'DRAFT',
            toStatus: 'SUBMITTED',
            changedById: user.id,
            reason: 'Submitted by student from Student Portal.',
          },
        });
      }

      await recordAudit({
        actorId: user.id,
        action: 'APPLICATION_SUBMITTED',
        entityType: 'Application',
        entityId: application.id,
        after: { applicationNumber: updated.applicationNumber },
      });

      if (user.email) {
        await dispatchNotification({
          templateCode: 'APP_SUBMITTED_EMAIL',
          channel: 'EMAIL',
          recipient: user.email,
          variables: { name: user.fullName, appNumber: updated.applicationNumber },
          fallbackBody: `Application ${updated.applicationNumber} submitted to ASK Career Guidance.`,
        });
      }

      return ok({ application: updated, message: `Application ${updated.applicationNumber} submitted successfully.` });
    }

    if (parsed.action === 'AUTHORIZE_PARENT') {
      if (!parsed.parentPhone || !parsed.parentName) {
        throw new AppError(400, 'PARENT_INFO_REQUIRED', 'Parent full name and mobile number are required.');
      }
      const phone = normalizePhone(parsed.parentPhone);
      const parentRole = await prisma.role.findUnique({ where: { code: 'PARENT' } });
      if (!parentRole) {
        throw new AppError(500, 'ROLE_MISSING', 'PARENT role missing.');
      }

      let parentUser = await prisma.user.findUnique({ where: { phone } });
      if (!parentUser) {
        parentUser = await prisma.user.create({
          data: {
            fullName: parsed.parentName.trim(),
            phone,
            userRoles: { create: { roleId: parentRole.id } },
          },
        });
      } else {
        await prisma.userRole.upsert({
          where: { userId_roleId: { userId: parentUser.id, roleId: parentRole.id } },
          update: {},
          create: { userId: parentUser.id, roleId: parentRole.id },
        });
      }

      await prisma.parentLink.upsert({
        where: {
          studentId_parentUserId: { studentId: user.studentId, parentUserId: parentUser.id },
        },
        update: { isAuthorized: true, revokedAt: null, relationship: parsed.guardianRelationship || 'Parent' },
        create: {
          studentId: user.studentId,
          parentUserId: parentUser.id,
          relationship: parsed.guardianRelationship || 'Parent',
          isAuthorized: true,
        },
      });

      await prisma.consentRecord.create({
        data: {
          studentId: user.studentId,
          consentType: 'PARENT_PORTAL_ACCESS',
          granted: true,
        },
      });

      return ok({ message: `Parent access authorized for ${parsed.parentName} (${phone}).` });
    }

    if (parsed.action === 'REVOKE_PARENT') {
      if (!parsed.parentLinkId) {
        throw new AppError(400, 'LINK_ID_REQUIRED', 'Parent link ID is required.');
      }
      await prisma.parentLink.updateMany({
        where: { id: parsed.parentLinkId, studentId: user.studentId },
        data: { isAuthorized: false, revokedAt: new Date() },
      });
      await prisma.consentRecord.create({
        data: {
          studentId: user.studentId,
          consentType: 'PARENT_PORTAL_ACCESS',
          granted: false,
          revokedAt: new Date(),
        },
      });
      return ok({ message: 'Parent access has been revoked.' });
    }

    throw new AppError(400, 'UNSUPPORTED_ACTION', 'Unsupported action.');
  } catch (err) {
    return fail(err);
  }
}
