import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding ASK Career Guidance database...');

  // 1. Permissions
  const permissionDefs = [
    { code: 'leads:read_all', module: 'CRM', description: 'View all leads across counsellors' },
    { code: 'leads:read_assigned', module: 'CRM', description: 'View assigned leads' },
    { code: 'leads:write', module: 'CRM', description: 'Create and update leads, notes and follow-ups' },
    { code: 'leads:assign', module: 'CRM', description: 'Assign or reassign leads to counsellors' },
    { code: 'applications:read_all', module: 'Admissions', description: 'View all student applications' },
    { code: 'applications:verify', module: 'Admissions', description: 'Verify documents and update application status' },
    { code: 'applications:confirm', module: 'Admissions', description: 'Confirm final student admission' },
    { code: 'institutions:manage', module: 'Directory', description: 'Manage universities, colleges, courses and fees' },
    { code: 'scholarships:manage', module: 'Scholarships', description: 'Manage scholarships and cutoff rules' },
    { code: 'cms:manage', module: 'CMS', description: 'Edit website pages, banners, announcements and FAQs' },
    { code: 'reports:view', module: 'Reports', description: 'View and export analytical reports' },
    { code: 'users:manage', module: 'Identity', description: 'Manage users, staff, roles and permissions' },
    { code: 'audit:read', module: 'Audit', description: 'View security and operational audit logs' },
  ];

  const permissions = new Map<string, string>();
  for (const p of permissionDefs) {
    const rec = await prisma.permission.upsert({
      where: { code: p.code },
      update: { module: p.module, description: p.description },
      create: p,
    });
    permissions.set(p.code, rec.id);
  }

  // 2. Roles
  const roleDefs = [
    {
      code: 'ADMIN',
      name: 'Platform Administrator',
      description: 'Full administrative access across CRM, Admissions, CMS, RBAC and Audit.',
      isSystem: true,
      perms: permissionDefs.map((p) => p.code),
    },
    {
      code: 'COUNSELLOR',
      name: 'Admission Counsellor',
      description: 'Manages assigned leads, follow-ups, counselling sessions and student guidance.',
      isSystem: true,
      perms: ['leads:read_assigned', 'leads:write'],
    },
    {
      code: 'STAFF',
      name: 'Operations & Verification Staff',
      description: 'Handles application document verification, directory updates and CMS.',
      isSystem: true,
      perms: ['leads:read_all', 'applications:read_all', 'applications:verify', 'institutions:manage', 'cms:manage'],
    },
    {
      code: 'STUDENT',
      name: 'Student Applicant',
      description: 'Accesses student portal, applications, documents and parent consent.',
      isSystem: true,
      perms: [],
    },
    {
      code: 'PARENT',
      name: 'Parent / Guardian',
      description: 'Authorized read-only access to linked student application progress.',
      isSystem: true,
      perms: [],
    },
  ];

  const roles = new Map<string, string>();
  for (const r of roleDefs) {
    const role = await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description },
      create: { code: r.code, name: r.name, description: r.description, isSystem: r.isSystem },
    });
    roles.set(r.code, role.id);

    for (const permCode of r.perms) {
      const permId = permissions.get(permCode);
      if (permId) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: permId } },
          update: {},
          create: { roleId: role.id, permissionId: permId },
        });
      }
    }
  }

  // 3. Users (Admin, Counsellors, Students, Parent)
  const adminHash = await bcrypt.hash('AskAdmin@2026', 10);
  const counsellorHash = await bcrypt.hash('AskCounsellor@2026', 10);
  const studentHash = await bcrypt.hash('AskStudent@2026', 10);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@askcareerguidance.in' },
    update: {},
    create: {
      email: 'admin@askcareerguidance.in',
      phone: '+919443011001',
      fullName: 'Senthil Nathan A',
      passwordHash: adminHash,
      mfaEnabled: true,
    },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: adminUser.id, roleId: roles.get('ADMIN')! } },
    update: {},
    create: { userId: adminUser.id, roleId: roles.get('ADMIN')! },
  });
  await prisma.staffProfile.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: {
      userId: adminUser.id,
      employeeId: 'ASK-EMP-001',
      designation: 'Managing Director & Principal Counsellor',
      department: 'Executive & Admissions',
      branch: 'Perambalur HQ',
      isAvailableForAutoAssign: false,
    },
  });

  const counsellor1 = await prisma.user.upsert({
    where: { email: 'karthik.counsellor@askcareerguidance.in' },
    update: {},
    create: {
      email: 'karthik.counsellor@askcareerguidance.in',
      phone: '+919443011002',
      fullName: 'Karthikeyan R',
      passwordHash: counsellorHash,
    },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: counsellor1.id, roleId: roles.get('COUNSELLOR')! } },
    update: {},
    create: { userId: counsellor1.id, roleId: roles.get('COUNSELLOR')! },
  });
  await prisma.staffProfile.upsert({
    where: { userId: counsellor1.id },
    update: {},
    create: {
      userId: counsellor1.id,
      employeeId: 'ASK-EMP-002',
      designation: 'Senior Engineering & Medical Counsellor',
      department: 'Admissions Counselling',
      branch: 'Perambalur HQ',
      maxActiveLeads: 60,
      isAvailableForAutoAssign: true,
    },
  });

  const counsellor2 = await prisma.user.upsert({
    where: { email: 'priya.counsellor@askcareerguidance.in' },
    update: {},
    create: {
      email: 'priya.counsellor@askcareerguidance.in',
      phone: '+919443011003',
      fullName: 'Priyadharshini M',
      passwordHash: counsellorHash,
    },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: counsellor2.id, roleId: roles.get('COUNSELLOR')! } },
    update: {},
    create: { userId: counsellor2.id, roleId: roles.get('COUNSELLOR')! },
  });
  await prisma.staffProfile.upsert({
    where: { userId: counsellor2.id },
    update: {},
    create: {
      userId: counsellor2.id,
      employeeId: 'ASK-EMP-003',
      designation: 'Allied Health, Nursing & Scholarship Advisor',
      department: 'Admissions Counselling',
      branch: 'Perambalur HQ',
      maxActiveLeads: 60,
      isAvailableForAutoAssign: true,
    },
  });

  // Students
  const student1User = await prisma.user.upsert({
    where: { phone: '+919876543210' },
    update: {},
    create: {
      email: 'aravind.student@example.in',
      phone: '+919876543210',
      fullName: 'Aravindh Kumar M',
      passwordHash: studentHash,
    },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: student1User.id, roleId: roles.get('STUDENT')! } },
    update: {},
    create: { userId: student1User.id, roleId: roles.get('STUDENT')! },
  });
  const student1 = await prisma.student.upsert({
    where: { userId: student1User.id },
    update: {},
    create: {
      userId: student1User.id,
      studentCode: 'ASK-STU-2026-001',
      dateOfBirth: '2008-05-14',
      gender: 'Male',
      community: 'BC',
      addressLine: '14, Bharathi Nagar, Thuraimangalam',
      city: 'Perambalur',
      district: 'Perambalur',
      state: 'Tamil Nadu',
      pincode: '621212',
    },
  });

  const existingGuardian1 = await prisma.guardian.findFirst({ where: { studentId: student1.id } });
  if (!existingGuardian1) {
    await prisma.guardian.create({
      data: {
        studentId: student1.id,
        fullName: 'Muruganandam K',
        relationship: 'Father',
        phone: '+919876543299',
        email: 'murugan.parent@example.in',
        occupation: 'Agriculture & Small Business',
        annualIncome: 240000,
      },
    });
  }

  const existingAcad1 = await prisma.academicRecord.findFirst({ where: { studentId: student1.id } });
  if (!existingAcad1) {
    await prisma.academicRecord.createMany({
      data: [
        {
          studentId: student1.id,
          level: 'SSLC_10TH',
          boardOrUniv: 'Tamil Nadu State Board',
          schoolOrCollege: 'Govt. Higher Secondary School, Perambalur',
          passingYear: 2024,
          percentage: 91.4,
        },
        {
          studentId: student1.id,
          level: 'HSC_12TH',
          boardOrUniv: 'Tamil Nadu State Board',
          schoolOrCollege: 'Thanthai Hans Roever Hr. Sec. School, Perambalur',
          passingYear: 2026,
          stream: 'PCM + Computer Science',
          percentage: 88.5,
          physicsMarks: 87,
          chemistryMarks: 86,
          mathsMarks: 94,
        },
      ],
    });
  }

  const student2User = await prisma.user.upsert({
    where: { phone: '+919876543211' },
    update: {},
    create: {
      email: 'divya.student@example.in',
      phone: '+919876543211',
      fullName: 'Divya Bharathi S',
      passwordHash: studentHash,
    },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: student2User.id, roleId: roles.get('STUDENT')! } },
    update: {},
    create: { userId: student2User.id, roleId: roles.get('STUDENT')! },
  });
  const student2 = await prisma.student.upsert({
    where: { userId: student2User.id },
    update: {},
    create: {
      userId: student2User.id,
      studentCode: 'ASK-STU-2026-002',
      dateOfBirth: '2008-09-22',
      gender: 'Female',
      community: 'MBC',
      city: 'Ariyalur',
      district: 'Ariyalur',
      state: 'Tamil Nadu',
      pincode: '621704',
    },
  });

  // Parent user linked to Student 1
  const parentUser = await prisma.user.upsert({
    where: { phone: '+919876543299' },
    update: {},
    create: {
      email: 'murugan.parent@example.in',
      phone: '+919876543299',
      fullName: 'Muruganandam K',
      passwordHash: studentHash,
    },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: parentUser.id, roleId: roles.get('PARENT')! } },
    update: {},
    create: { userId: parentUser.id, roleId: roles.get('PARENT')! },
  });
  await prisma.parentLink.upsert({
    where: { studentId_parentUserId: { studentId: student1.id, parentUserId: parentUser.id } },
    update: { isAuthorized: true },
    create: {
      studentId: student1.id,
      parentUserId: parentUser.id,
      relationship: 'Father',
      isAuthorized: true,
    },
  });

  // 4. Universities & Colleges & Courses
  const annaUniv = await prisma.university.upsert({
    where: { slug: 'anna-university-chennai' },
    update: {},
    create: {
      slug: 'anna-university-chennai',
      name: 'Anna University, Chennai',
      shortName: 'Anna University',
      type: 'STATE',
      accreditation: 'NAAC A++ | NIRF Top 15',
      city: 'Chennai',
      state: 'Tamil Nadu',
      website: 'https://www.annauniv.edu',
      overview: 'Premier state technical university affiliating leading engineering institutions across Tamil Nadu.',
    },
  });

  const mgrUniv = await prisma.university.upsert({
    where: { slug: 'tn-dr-mgr-medical-university' },
    update: {},
    create: {
      slug: 'tn-dr-mgr-medical-university',
      name: 'The Tamil Nadu Dr. M.G.R. Medical University',
      shortName: 'TN Dr. MGR Medical Univ',
      type: 'STATE',
      accreditation: 'UGC & NMC / INC Recognised',
      city: 'Chennai',
      state: 'Tamil Nadu',
      website: 'https://www.tnmgrmu.ac.in',
      overview: 'State medical university governing MBBS, Nursing, Pharmacy, Physiotherapy and Allied Health Science programmes.',
    },
  });

  const tnauUniv = await prisma.university.upsert({
    where: { slug: 'tamil-nadu-agricultural-university' },
    update: {},
    create: {
      slug: 'tamil-nadu-agricultural-university',
      name: 'Tamil Nadu Agricultural University (TNAU)',
      shortName: 'TNAU',
      type: 'STATE',
      accreditation: 'ICAR Accredited',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      website: 'https://tnau.ac.in',
      overview: 'Leading agricultural education and research university with constituent and affiliated campuses across Tamil Nadu.',
    },
  });

  const bduUniv = await prisma.university.upsert({
    where: { slug: 'bharathidasan-university' },
    update: {},
    create: {
      slug: 'bharathidasan-university',
      name: 'Bharathidasan University',
      shortName: 'BDU',
      type: 'STATE',
      accreditation: 'NAAC A+',
      city: 'Tiruchirappalli',
      state: 'Tamil Nadu',
      website: 'https://www.bdu.ac.in',
      overview: 'Public state university serving Tiruchirappalli, Perambalur, Ariyalur, Thanjavur and Pudukkottai regions.',
    },
  });

  // Colleges
  const collegeSeeds = [
    {
      slug: 'dhanalakshmi-srinivasan-engineering-perambalur',
      universityId: annaUniv.id,
      name: 'Dhanalakshmi Srinivasan Engineering College (Autonomous)',
      shortCode: 'DSEC Perambalur',
      institutionType: 'ENGINEERING',
      ownership: 'Private Self-Financing (Autonomous)',
      accreditation: 'NAAC A+ | NBA Accredited | Autonomous',
      establishedYear: 2001,
      city: 'Perambalur',
      district: 'Perambalur',
      overview:
        'A premier autonomous engineering institution in Perambalur offering AICTE-approved UG and PG programmes with strong placement tie-ups across IT, core manufacturing, and semiconductor industries.',
      highlights: JSON.stringify([
        'Autonomous curriculum updated for AI, Cloud & Core Engineering',
        'Dedicated Central Placement & Skill Training Cell',
        'Separate Boys and Girls Hostels with 24/7 Wi-Fi & Dining',
        'Bus connectivity across Perambalur, Ariyalur, Trichy & Thuraiyur',
      ]),
      hostelAvailable: true,
      hostelDetails: 'Separate secure residential blocks for boys and girls with study halls, hygienic vegetarian/non-vegetarian dining, and medical care.',
      facilities: JSON.stringify(['AI & Robotics Lab', 'Central Digital Library', 'Indoor Sports Complex', 'Transport Fleet', 'Wi-Fi Campus']),
      placementSummary: '92% placement track record among eligible graduates with recruiters from TCS, Cognizant, Zoho, and core OEMs.',
      latitude: 11.2342,
      longitude: 78.8807,
      isFeatured: true,
      campuses: [
        { name: 'Thuraiyur Road Main Campus', address: 'Thuraiyur Road, Perambalur - 621212', city: 'Perambalur', isMain: true },
      ],
      departments: [
        { name: 'Computer Science & Engineering', hodName: 'Dr. V. Rajeshwari' },
        { name: 'Electronics & Communication Engineering', hodName: 'Dr. S. Balasubramanian' },
      ],
      courses: [
        {
          slug: 'be-computer-science-engineering-dsec',
          name: 'B.E. Computer Science and Engineering',
          degreeLevel: 'UG',
          stream: 'ENGINEERING',
          durationYears: 4,
          intakeSeats: 180,
          overview: 'Core computing, algorithms, full-stack software architecture, cloud platforms and AI foundations.',
          careerProspects: 'Software Engineer, Cloud Architect, Full-Stack Developer, Systems Analyst',
          elig: { minimumPercent: 45, requiredSubjects: 'Physics, Chemistry, Mathematics (10+2)', entranceExam: 'TNEA Counselling / Management Quota' },
          fees: [
            { quotaType: 'TNEA Government Quota', tuitionFeePerYear: 55000, hostelFeePerYear: 68000, otherFees: 12000 },
            { quotaType: 'Management Quota', tuitionFeePerYear: 95000, hostelFeePerYear: 68000, otherFees: 15000 },
          ],
        },
        {
          slug: 'btech-ai-data-science-dsec',
          name: 'B.Tech. Artificial Intelligence & Data Science',
          degreeLevel: 'UG',
          stream: 'ENGINEERING',
          durationYears: 4,
          intakeSeats: 120,
          overview: 'Applied machine learning, statistical modelling, data engineering and enterprise AI systems.',
          careerProspects: 'Data Scientist, ML Engineer, Analytics Consultant',
          elig: { minimumPercent: 45, requiredSubjects: 'Physics, Chemistry, Mathematics (10+2)', entranceExam: 'TNEA Counselling / Management Quota' },
          fees: [
            { quotaType: 'TNEA Government Quota', tuitionFeePerYear: 55000, hostelFeePerYear: 68000, otherFees: 12000 },
            { quotaType: 'Management Quota', tuitionFeePerYear: 105000, hostelFeePerYear: 68000, otherFees: 15000 },
          ],
        },
      ],
    },
    {
      slug: 'sri-lakshmi-narayana-institute-medical-allied',
      universityId: mgrUniv.id,
      name: 'Trichy SRM Medical College Hospital & Research Centre',
      shortCode: 'TSRMMCH',
      institutionType: 'MEDICAL',
      ownership: 'Private Self-Financing',
      accreditation: 'NMC Approved | NABH Teaching Hospital',
      establishedYear: 2008,
      city: 'Tiruchirappalli',
      district: 'Tiruchirappalli',
      overview:
        'A leading medical campus with a 1,100+ bed multi-specialty teaching hospital offering MBBS and allied clinical training near Perambalur-Trichy highway.',
      highlights: JSON.stringify([
        '1,100+ bed tertiary teaching hospital with high clinical exposure',
        'Modern simulation and anatomy skills laboratory',
        'Dedicated NEET counselling documentation desk supported by ASK',
      ]),
      hostelAvailable: true,
      hostelDetails: 'Air-conditioned and non-AC single/twin sharing medical hostels inside the secure hospital campus.',
      facilities: JSON.stringify(['Multi-Specialty Hospital', 'Skill Simulation Lab', 'Medical Library', 'Hostels', 'Auditorium']),
      placementSummary: '100% compulsory rotating medical internship (CRMI) in-house with strong PG NEET preparation support.',
      latitude: 10.9465,
      longitude: 78.7652,
      isFeatured: true,
      campuses: [
        { name: 'Irungalur Medical Campus', address: 'NH-45 Trichy-Chennai Highway, Irungalur, Tiruchirappalli - 621105', city: 'Tiruchirappalli', isMain: true },
      ],
      departments: [{ name: 'Medicine & Surgery', hodName: 'Dr. K. Sivakumar' }],
      courses: [
        {
          slug: 'mbbs-trichy-srm',
          name: 'MBBS (Bachelor of Medicine & Bachelor of Surgery)',
          degreeLevel: 'UG',
          stream: 'MEDICAL',
          durationYears: 5.5,
          intakeSeats: 150,
          overview: '4.5 years pre-clinical, para-clinical & clinical study plus 1-year compulsory rotating internship.',
          careerProspects: 'Medical Practitioner, Resident Doctor, Clinical Researcher, Specialist MD/MS',
          elig: { minimumPercent: 50, requiredSubjects: 'Physics, Chemistry, Biology / Biotechnology & English', entranceExam: 'NEET-UG Qualified + TN DME Counselling' },
          fees: [
            { quotaType: 'State Government Quota', tuitionFeePerYear: 435000, hostelFeePerYear: 120000, otherFees: 35000 },
            { quotaType: 'Management Quota', tuitionFeePerYear: 1350000, hostelFeePerYear: 120000, otherFees: 45000 },
          ],
        },
      ],
    },
    {
      slug: 'roever-college-of-nursing-and-allied-health',
      universityId: mgrUniv.id,
      name: 'Thanthai Roever College of Nursing & Allied Health',
      shortCode: 'Roever Nursing & AHS',
      institutionType: 'NURSING',
      ownership: 'Private Minority Trust',
      accreditation: 'INC & TNNMC Recognised',
      establishedYear: 2006,
      city: 'Perambalur',
      district: 'Perambalur',
      overview:
        'Reputed nursing and allied health institution in Perambalur providing hospital-integrated clinical rotations and global nursing career readiness.',
      highlights: JSON.stringify([
        'Approved by Indian Nursing Council (INC) & TNNMC',
        'Clinical rotations at Government & Multi-Specialty Hospitals',
        'OET / IELTS career readiness orientation in final year',
      ]),
      hostelAvailable: true,
      hostelDetails: 'Safe gated residential hostel for female students with warden supervision and study facilities.',
      facilities: JSON.stringify(['Nursing Foundations Lab', 'Maternity & Paediatric Lab', 'Hospital Tie-Ups', 'Hostel', 'Transport']),
      placementSummary: 'Graduates placed in Apollo, Kauvery, MIOT, and international healthcare pathways.',
      latitude: 11.2401,
      longitude: 78.8673,
      isFeatured: true,
      campuses: [
        { name: 'Elambalur Road Campus', address: 'Elambalur Road, Perambalur - 621212', city: 'Perambalur', isMain: true },
      ],
      departments: [
        { name: 'Nursing Sciences', hodName: 'Prof. S. Meenakshi' },
        { name: 'Allied Health Sciences', hodName: 'Dr. R. Praveen' },
      ],
      courses: [
        {
          slug: 'bsc-nursing-roever',
          name: 'B.Sc. Nursing',
          degreeLevel: 'UG',
          stream: 'NURSING',
          durationYears: 4,
          intakeSeats: 100,
          overview: 'Comprehensive 8-semester clinical nursing curriculum with community health and critical care training.',
          careerProspects: 'Registered Nurse, ICU Specialist, Nursing Officer, International Nurse',
          elig: { minimumPercent: 45, requiredSubjects: 'Physics, Chemistry, Biology & English (10+2)', entranceExam: 'Merit / TN Nursing Counselling' },
          fees: [
            { quotaType: 'Counselling / Merit', tuitionFeePerYear: 65000, hostelFeePerYear: 54000, otherFees: 12000 },
            { quotaType: 'Management Quota', tuitionFeePerYear: 95000, hostelFeePerYear: 54000, otherFees: 14000 },
          ],
        },
        {
          slug: 'bsc-cardiac-perfusion-allied-health',
          name: 'B.Sc. Cardiac Technology & Allied Health',
          degreeLevel: 'UG',
          stream: 'ALLIED_HEALTH',
          durationYears: 4,
          intakeSeats: 40,
          overview: '3 years academic + 1 year clinical hospital internship in cardiac diagnostics and catheterisation care.',
          careerProspects: 'Cardiac Technologist, Cath Lab Specialist, Hospital Clinical Technologist',
          elig: { minimumPercent: 45, requiredSubjects: 'Physics, Chemistry, Biology (10+2)', entranceExam: 'Merit Selection' },
          fees: [
            { quotaType: 'Counselling / Merit', tuitionFeePerYear: 75000, hostelFeePerYear: 54000, otherFees: 10000 },
          ],
        },
      ],
    },
    {
      slug: 'thanthai-roever-institute-agriculture-perambalur',
      universityId: tnauUniv.id,
      name: 'Thanthai Roever Institute of Agriculture and Rural Development',
      shortCode: 'TRIARD Perambalur',
      institutionType: 'AGRICULTURE',
      ownership: 'TNAU Affiliated Self-Financing',
      accreditation: 'TNAU Affiliated | ICAR Aligned Curriculum',
      establishedYear: 2013,
      city: 'Perambalur',
      district: 'Perambalur',
      overview:
        'Affiliated to Tamil Nadu Agricultural University, offering hands-on experimental farm training, soil science labs, and agribusiness exposure.',
      highlights: JSON.stringify([
        '200+ acres of experimental instructional farms',
        'RAWE (Rural Agricultural Work Experience) village immersion',
        'Strong preparation support for TNPSC Agri Officer & NABARD roles',
      ]),
      hostelAvailable: true,
      hostelDetails: 'On-campus boys and girls residential hostels surrounded by green instructional farm blocks.',
      facilities: JSON.stringify(['Instructional Farms', 'Soil & Biotechnology Lab', 'Polyhouse Units', 'Hostels', 'Library']),
      placementSummary: 'Graduates recruited by agri-input firms, banking (IBPS AFO), seed companies, and research fellowships.',
      latitude: 11.2782,
      longitude: 78.8935,
      isFeatured: true,
      campuses: [
        { name: 'Valikandapuram Farm Campus', address: 'Valikandapuram, Perambalur - 621115', city: 'Perambalur', isMain: true },
      ],
      departments: [{ name: 'Agronomy & Crop Sciences', hodName: 'Dr. P. Muthukumar' }],
      courses: [
        {
          slug: 'bsc-hons-agriculture-triard',
          name: 'B.Sc. (Hons.) Agriculture',
          degreeLevel: 'UG',
          stream: 'AGRICULTURE',
          durationYears: 4,
          intakeSeats: 120,
          overview: '4-year TNAU-governed honours degree in crop production, plant pathology, genetics and agri-economics.',
          careerProspects: 'Agricultural Officer, IBPS AFO, Agribusiness Manager, Agronomist',
          elig: { minimumPercent: 55, requiredSubjects: 'Physics, Chemistry, Biology & Mathematics / Agri', entranceExam: 'TNAU Admission Portal Counselling' },
          fees: [
            { quotaType: 'TNAU Single Window Quota', tuitionFeePerYear: 95000, hostelFeePerYear: 58000, otherFees: 15000 },
            { quotaType: 'Management Quota', tuitionFeePerYear: 135000, hostelFeePerYear: 58000, otherFees: 15000 },
          ],
        },
      ],
    },
    {
      slug: 'psg-college-of-technology-coimbatore',
      universityId: annaUniv.id,
      name: 'PSG College of Technology',
      shortCode: 'PSG Tech',
      institutionType: 'ENGINEERING',
      ownership: 'Government Aided & Autonomous',
      accreditation: 'NAAC A++ | NIRF Top 70 Engineering',
      establishedYear: 1951,
      city: 'Coimbatore',
      district: 'Coimbatore',
      overview:
        'Historic autonomous engineering institution in Coimbatore renowned for industry-integrated laboratories, research centres, and top-tier placements.',
      highlights: JSON.stringify([
        'Industry-sponsored centres of excellence (Siemens, Bosch, Fanuc)',
        'Government-aided fee structure for merit seats',
        'Vibrant alumni network across global tech and manufacturing',
      ]),
      hostelAvailable: true,
      hostelDetails: 'Large residential hostel complex adjacent to Peelamedu academic campus.',
      facilities: JSON.stringify(['Centre of Excellence Labs', 'Incubation Hub', 'Library', 'Hostels', 'Auditorium']),
      placementSummary: '96%+ placement rate across software product, semiconductor and core engineering companies.',
      latitude: 11.0247,
      longitude: 77.0028,
      isFeatured: true,
      campuses: [
        { name: 'Peelamedu Campus', address: 'Avinashi Road, Peelamedu, Coimbatore - 641004', city: 'Coimbatore', isMain: true },
      ],
      departments: [{ name: 'Mechanical & Automation Engineering', hodName: 'Dr. N. Ganesh' }],
      courses: [
        {
          slug: 'be-ece-psg-tech',
          name: 'B.E. Electronics & Communication Engineering',
          degreeLevel: 'UG',
          stream: 'ENGINEERING',
          durationYears: 4,
          intakeSeats: 120,
          overview: 'VLSI, embedded systems, RF communication, and signal processing with industrial lab immersion.',
          careerProspects: 'VLSI Design Engineer, Embedded Architect, Telecom Systems Engineer',
          elig: { minimumPercent: 50, requiredSubjects: 'Physics, Chemistry, Mathematics (10+2)', entranceExam: 'TNEA State Merit Counselling' },
          fees: [
            { quotaType: 'TNEA Government Aided', tuitionFeePerYear: 55000, hostelFeePerYear: 72000, otherFees: 14000 },
          ],
        },
      ],
    },
    {
      slug: 'st-josephs-college-autonomous-trichy',
      universityId: bduUniv.id,
      name: "St. Joseph's College (Autonomous), Tiruchirappalli",
      shortCode: 'SJC Trichy',
      institutionType: 'ARTS_SCIENCE',
      ownership: 'Government Aided Autonomous',
      accreditation: 'NAAC A++ | NIRF Top 30 Colleges',
      establishedYear: 1844,
      city: 'Tiruchirappalli',
      district: 'Tiruchirappalli',
      overview:
        'Heritage autonomous arts, science and commerce institution offering research-driven UG and PG programmes with affordable aided tuition.',
      highlights: JSON.stringify([
        'Over 180 years of academic excellence',
        'Strong civil services & competitive exam coaching cell',
        'Affordable aided & self-financing shift options',
      ]),
      hostelAvailable: true,
      hostelDetails: 'Well-disciplined student residences with library access and sports grounds.',
      facilities: JSON.stringify(['Central Research Library', 'Science Labs', 'Sports Stadium', 'Placement Cell']),
      placementSummary: 'Top recruiters in banking, IT services, analytics, and academic research.',
      latitude: 10.8295,
      longitude: 78.6931,
      isFeatured: false,
      campuses: [
        { name: 'Chatram Bus Stand Main Campus', address: 'College Road, Tiruchirappalli - 620002', city: 'Tiruchirappalli', isMain: true },
      ],
      departments: [{ name: 'Commerce & Management', hodName: 'Dr. L. Francis' }],
      courses: [
        {
          slug: 'bcom-professional-accounting-sjc',
          name: 'B.Com. (Honours / Professional Accounting)',
          degreeLevel: 'UG',
          stream: 'ARTS_SCIENCE',
          durationYears: 3,
          intakeSeats: 120,
          overview: 'Corporate accounting, taxation, auditing, financial markets and CA/CMA foundation alignment.',
          careerProspects: 'Chartered Accountant Track, Financial Analyst, Audit Associate, Tax Consultant',
          elig: { minimumPercent: 60, requiredSubjects: 'Commerce / Accountancy / Mathematics (10+2)', entranceExam: 'College Merit Admission' },
          fees: [
            { quotaType: 'Merit / Shift II', tuitionFeePerYear: 38000, hostelFeePerYear: 48000, otherFees: 6000 },
          ],
        },
      ],
    },
  ];

  const createdCourses: { id: string; collegeId: string; name: string }[] = [];

  for (const c of collegeSeeds) {
    const college = await prisma.college.upsert({
      where: { slug: c.slug },
      update: {
        name: c.name,
        overview: c.overview,
        isFeatured: c.isFeatured,
      },
      create: {
        slug: c.slug,
        universityId: c.universityId,
        name: c.name,
        shortCode: c.shortCode,
        institutionType: c.institutionType,
        ownership: c.ownership,
        accreditation: c.accreditation,
        establishedYear: c.establishedYear,
        city: c.city,
        district: c.district,
        overview: c.overview,
        highlights: c.highlights,
        hostelAvailable: c.hostelAvailable,
        hostelDetails: c.hostelDetails,
        facilities: c.facilities,
        placementSummary: c.placementSummary,
        latitude: c.latitude,
        longitude: c.longitude,
        isFeatured: c.isFeatured,
        isPublished: true,
      },
    });

    const existingCampus = await prisma.campus.findFirst({ where: { collegeId: college.id } });
    if (!existingCampus) {
      for (const camp of c.campuses) {
        await prisma.campus.create({ data: { collegeId: college.id, ...camp } });
      }
    }

    let firstDeptId: string | null = null;
    const existingDept = await prisma.department.findFirst({ where: { collegeId: college.id } });
    if (!existingDept) {
      for (const d of c.departments) {
        const dept = await prisma.department.create({ data: { collegeId: college.id, ...d } });
        if (!firstDeptId) firstDeptId = dept.id;
      }
    } else {
      firstDeptId = existingDept.id;
    }

    for (const courseSeed of c.courses) {
      const course = await prisma.course.upsert({
        where: { slug: courseSeed.slug },
        update: {},
        create: {
          slug: courseSeed.slug,
          collegeId: college.id,
          departmentId: firstDeptId,
          name: courseSeed.name,
          degreeLevel: courseSeed.degreeLevel,
          stream: courseSeed.stream,
          durationYears: courseSeed.durationYears,
          intakeSeats: courseSeed.intakeSeats,
          overview: courseSeed.overview,
          careerProspects: courseSeed.careerProspects,
        },
      });
      createdCourses.push({ id: course.id, collegeId: college.id, name: course.name });

      const existingElig = await prisma.eligibilityRule.findFirst({ where: { courseId: course.id } });
      if (!existingElig) {
        await prisma.eligibilityRule.create({
          data: { courseId: course.id, ...courseSeed.elig },
        });
      }

      const existingFee = await prisma.feeStructure.findFirst({ where: { courseId: course.id } });
      if (!existingFee) {
        for (const fee of courseSeed.fees) {
          await prisma.feeStructure.create({
            data: { courseId: course.id, academicYear: '2026-27', ...fee },
          });
        }
      }
    }
  }

  // 5. Lead Sources & Sample Leads
  const sources = [
    { code: 'WEBSITE_ENQUIRY', name: 'Website Quick Enquiry' },
    { code: 'CALLBACK_REQUEST', name: 'Callback Request' },
    { code: 'COUNSELLING_BOOKING', name: 'Counselling Appointment Booking' },
    { code: 'SCHOLARSHIP_ENQUIRY', name: 'Scholarship Eligibility Enquiry' },
    { code: 'WALK_IN', name: 'Perambalur Office Walk-in' },
    { code: 'REFERRAL', name: 'Student / Alumni Referral' },
    { code: 'IMPORT', name: 'Bulk Campaign Import' },
  ];

  const sourceMap = new Map<string, string>();
  for (const s of sources) {
    const rec = await prisma.leadSource.upsert({
      where: { code: s.code },
      update: { name: s.name },
      create: s,
    });
    sourceMap.set(s.code, rec.id);
  }

  const leadSeeds = [
    {
      referenceCode: 'ASK-LD-2026-0001',
      fullName: 'Aravindh Kumar M',
      phone: '+919876543210',
      email: 'aravind.student@example.in',
      district: 'Perambalur',
      interestedStream: 'ENGINEERING',
      interestedCourse: 'B.E. Computer Science and Engineering',
      preferredCollege: 'Dhanalakshmi Srinivasan Engineering College (Autonomous)',
      preferredLocation: 'Perambalur',
      academicSummary: '12th PCM 88.5% | Cutoff 181.5/200',
      status: 'APPLIED',
      priority: 'HIGH',
      sourceId: sourceMap.get('COUNSELLING_BOOKING')!,
      assignedToId: counsellor1.id,
      convertedStudentId: student1.id,
      nextFollowUpAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    },
    {
      referenceCode: 'ASK-LD-2026-0002',
      fullName: 'Divya Bharathi S',
      phone: '+919876543211',
      email: 'divya.student@example.in',
      district: 'Ariyalur',
      interestedStream: 'NURSING',
      interestedCourse: 'B.Sc. Nursing',
      preferredCollege: 'Thanthai Roever College of Nursing & Allied Health',
      preferredLocation: 'Perambalur',
      academicSummary: '12th PCB 84.0%',
      status: 'APPLICATION_STARTED',
      priority: 'HIGH',
      sourceId: sourceMap.get('WEBSITE_ENQUIRY')!,
      assignedToId: counsellor2.id,
      convertedStudentId: student2.id,
      nextFollowUpAt: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    },
    {
      referenceCode: 'ASK-LD-2026-0003',
      fullName: 'Kishore Babu V',
      phone: '+919876543222',
      email: 'kishore.v@example.in',
      district: 'Tiruchirappalli',
      interestedStream: 'MEDICAL',
      interestedCourse: 'MBBS',
      preferredCollege: 'Trichy SRM Medical College Hospital & Research Centre',
      preferredLocation: 'Tiruchirappalli',
      academicSummary: 'NEET Expected 535/720',
      status: 'COUNSELLING',
      priority: 'HIGH',
      sourceId: sourceMap.get('COUNSELLING_BOOKING')!,
      assignedToId: counsellor1.id,
      nextFollowUpAt: new Date(Date.now() + 4 * 60 * 60 * 1000),
    },
    {
      referenceCode: 'ASK-LD-2026-0004',
      fullName: 'Nivetha Krishnan',
      phone: '+919876543233',
      email: 'nivetha.k@example.in',
      district: 'Perambalur',
      interestedStream: 'AGRICULTURE',
      interestedCourse: 'B.Sc. (Hons.) Agriculture',
      preferredLocation: 'Perambalur / Coimbatore',
      academicSummary: '12th PCB+Agri 89.2%',
      status: 'ASSIGNED',
      priority: 'NORMAL',
      sourceId: sourceMap.get('CALLBACK_REQUEST')!,
      assignedToId: counsellor2.id,
      nextFollowUpAt: new Date(Date.now() + 12 * 60 * 60 * 1000),
    },
    {
      referenceCode: 'ASK-LD-2026-0005',
      fullName: 'Harishankar P',
      phone: '+919876543244',
      district: 'Cuddalore',
      interestedStream: 'ENGINEERING',
      interestedCourse: 'B.Tech. AI & Data Science',
      preferredLocation: 'Perambalur / Coimbatore',
      academicSummary: '12th PCM 82.0%',
      status: 'NEW',
      priority: 'NORMAL',
      sourceId: sourceMap.get('WEBSITE_ENQUIRY')!,
    },
    {
      referenceCode: 'ASK-LD-2026-0006',
      fullName: 'Santhiya Ramesh',
      phone: '+919876543255',
      district: 'Perambalur',
      interestedStream: 'ALLIED_HEALTH',
      interestedCourse: 'B.Sc. Cardiac Technology',
      academicSummary: '12th Biology 86.5%',
      status: 'ADMISSION_CONFIRMED',
      priority: 'NORMAL',
      sourceId: sourceMap.get('WALK_IN')!,
      assignedToId: counsellor2.id,
    },
  ];

  for (const l of leadSeeds) {
    await prisma.lead.upsert({
      where: { referenceCode: l.referenceCode },
      update: {},
      create: {
        ...l,
        createdById: adminUser.id,
      },
    });
  }

  // 6. Sample Application for Student 1
  const firstCourse = createdCourses[0];
  if (firstCourse) {
    const app1 = await prisma.application.upsert({
      where: { applicationNumber: 'ASK-APP-2026-0001' },
      update: {},
      create: {
        applicationNumber: 'ASK-APP-2026-0001',
        studentId: student1.id,
        academicYear: '2026-27',
        status: 'UNDER_REVIEW',
        currentStep: 4,
        declarationAccepted: true,
        submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        remarks: 'Initial HSC marksheet verified; awaiting Transfer Certificate upload after school issuance.',
      },
    });

    const existingPref = await prisma.applicationPreference.findFirst({ where: { applicationId: app1.id } });
    if (!existingPref) {
      await prisma.applicationPreference.create({
        data: {
          applicationId: app1.id,
          rank: 1,
          collegeId: firstCourse.collegeId,
          courseId: firstCourse.id,
          hostelNeeded: true,
        },
      });
    }

    const existingHist = await prisma.applicationStatusHistory.findFirst({ where: { applicationId: app1.id } });
    if (!existingHist) {
      await prisma.applicationStatusHistory.createMany({
        data: [
          {
            applicationId: app1.id,
            fromStatus: null,
            toStatus: 'DRAFT',
            changedById: student1User.id,
            reason: 'Application started by student.',
          },
          {
            applicationId: app1.id,
            fromStatus: 'DRAFT',
            toStatus: 'SUBMITTED',
            changedById: student1User.id,
            reason: 'Student submitted preferences and personal details.',
          },
          {
            applicationId: app1.id,
            fromStatus: 'SUBMITTED',
            toStatus: 'UNDER_REVIEW',
            changedById: adminUser.id,
            reason: 'Assigned to verification desk for academic document review.',
          },
        ],
      });
    }
  }

  // 7. Scholarships
  const scholarshipSeeds = [
    {
      slug: 'tn-first-graduate-tuition-waiver',
      title: 'Tamil Nadu First Graduate Tuition Fee Concession',
      provider: 'Government of Tamil Nadu',
      category: 'FIRST_GRADUATE',
      maxBenefitAmount: 27500,
      benefitSummary: 'Annual tuition fee waiver of ₹25,000–₹27,500 for first-generation college students admitted via TNEA counselling.',
      eligibilityCriteria: 'Applicant must be the first graduate in the family with valid Tahsildar First Graduate Certificate and TNEA allotment.',
      applicableStreams: 'ENGINEERING, AGRICULTURE',
      deadlineDate: new Date('2026-09-30'),
    },
    {
      slug: 'post-matric-bc-mbc-sc-st-scholarship',
      title: 'Post-Matric Scholarship (BC / MBC / DNC / SC / ST)',
      provider: 'State Welfare Department',
      category: 'COMMUNITY',
      maxBenefitAmount: 50000,
      benefitSummary: 'Tuition and hostel maintenance reimbursement subject to community and annual family income norms.',
      eligibilityCriteria: 'Tamil Nadu resident; family annual income within statutory limits (₹2.5 Lakh for SC/ST/BC/MBC categories as notified).',
      applicableStreams: 'ENGINEERING, MEDICAL, NURSING, ALLIED_HEALTH, AGRICULTURE, ARTS_SCIENCE',
      deadlineDate: new Date('2026-10-15'),
    },
    {
      slug: 'ask-merit-guidance-fellowship',
      title: 'ASK Rural Merit & Career Support Grant',
      provider: 'ASK Career Guidance Trust Initiative',
      category: 'MERIT',
      maxBenefitAmount: 20000,
      benefitSummary: 'Up to ₹20,000 first-year academic book & fee support for deserving students from Perambalur and Ariyalur districts scoring 90%+ in 12th.',
      eligibilityCriteria: 'Minimum 90% in 12th Board Exam; verified family income below ₹3,00,000/year; admitted through ASK Career Guidance.',
      applicableStreams: 'ENGINEERING, NURSING, ALLIED_HEALTH, AGRICULTURE, ARTS_SCIENCE',
      deadlineDate: new Date('2026-08-31'),
    },
    {
      slug: 'pudhumai-penn-tamil-pudhalvan-scheme',
      title: 'Pudhumai Penn & Tamil Pudhalvan Monthly Assistance',
      provider: 'Government of Tamil Nadu',
      category: 'MERIT',
      maxBenefitAmount: 12000,
      benefitSummary: '₹1,000 per month direct benefit transfer throughout UG degree duration for eligible government school students.',
      eligibilityCriteria: 'Studied Classes 6 to 12 in Government / Government-aided schools in Tamil Nadu and enrolled in recognised UG programmes.',
      applicableStreams: 'ENGINEERING, MEDICAL, NURSING, ALLIED_HEALTH, AGRICULTURE, ARTS_SCIENCE',
      deadlineDate: new Date('2026-11-30'),
    },
  ];

  for (const sch of scholarshipSeeds) {
    await prisma.scholarship.upsert({
      where: { slug: sch.slug },
      update: {},
      create: sch,
    });
  }

  // 8. Admin-Maintained Cutoff Rules (Dated & with Disclaimers)
  const existingCutoff = await prisma.cutoffRule.findFirst();
  if (!existingCutoff) {
    await prisma.cutoffRule.createMany({
      data: [
        {
          stream: 'ENGINEERING',
          title: 'TNEA B.E. / B.Tech. 200-Mark Cutoff Formula',
          formulaSummary: 'Cutoff (200) = Mathematics (100) + [Physics (100) / 2] + [Chemistry (100) / 2]',
          maxScore: 200,
          weightsJson: JSON.stringify({ mathematics: 1.0, physics: 0.5, chemistry: 0.5 }),
          bandsJson: JSON.stringify([
            { min: 190, max: 200, band: 'Tier-1 Autonomous / Top Govt Colleges (CSE/ECE)' },
            { min: 170, max: 189.99, band: 'Leading Autonomous Institutions & Aided Seats' },
            { min: 145, max: 169.99, band: 'Strong Regional Engineering Colleges (Core & IT)' },
            { min: 100, max: 144.99, band: 'Eligible for TNEA Counselling & Choice Filling Guidance' },
          ]),
          disclaimer:
            'Indicative guidance only based on 2026-27 Tamil Nadu Engineering Admissions (TNEA) standard normalisation. Final college allotment depends on community category, vacancy and official DoTE rank list.',
          effectiveDate: new Date('2026-06-01'),
        },
        {
          stream: 'AGRICULTURE',
          title: 'TNAU B.Sc. (Hons.) Agriculture 200-Mark Cutoff Formula',
          formulaSummary: 'Cutoff (200) = [Physics (100) / 2] + [Chemistry (100) / 2] + [Biology (100) / 2] + [Maths or 4th Subject (100) / 2]',
          maxScore: 200,
          weightsJson: JSON.stringify({ physics: 0.5, chemistry: 0.5, biology: 0.5, mathematics: 0.5 }),
          bandsJson: JSON.stringify([
            { min: 185, max: 200, band: 'TNAU Constituent Colleges High Probability' },
            { min: 165, max: 184.99, band: 'TNAU Constituent & Top Affiliated Colleges' },
            { min: 135, max: 164.99, band: 'TNAU Affiliated Self-Financing Campuses' },
          ]),
          disclaimer:
            'Calculated per Tamil Nadu Agricultural University (TNAU) 4-subject aggregate guidelines. Official cutoffs vary yearly by community reservation and applicant pool.',
          effectiveDate: new Date('2026-06-01'),
        },
        {
          stream: 'NURSING',
          title: 'B.Sc. Nursing & Allied Health 200-Mark PCB Aggregate',
          formulaSummary: 'Cutoff (200) = Biology (100) + [Physics (100) / 2] + [Chemistry (100) / 2]',
          maxScore: 200,
          weightsJson: JSON.stringify({ biology: 1.0, physics: 0.5, chemistry: 0.5 }),
          bandsJson: JSON.stringify([
            { min: 175, max: 200, band: 'Government Medical College Nursing & AHS Seats' },
            { min: 145, max: 174.99, band: 'Top INC-Approved Private Nursing & Allied Health Colleges' },
            { min: 110, max: 144.99, band: 'Recognised Nursing & Paramedical Institutions' },
          ]),
          disclaimer:
            'Indicative aggregate used by TN Paramedical & Nursing Counselling. Minimum 45% aggregate in PCB + English required per INC guidelines.',
          effectiveDate: new Date('2026-06-01'),
        },
        {
          stream: 'MEDICAL',
          title: 'NEET-UG MBBS / BDS Score Band Guidance (720 Scale)',
          formulaSummary: 'Total NEET-UG Score out of 720 (Physics 180 + Chemistry 180 + Biology 360)',
          maxScore: 720,
          weightsJson: JSON.stringify({ neetScore: 1.0 }),
          bandsJson: JSON.stringify([
            { min: 610, max: 720, band: 'All India Quota & Top TN Government Medical Colleges' },
            { min: 520, max: 609, band: 'TN State Quota Govt & Self-Financing Medical Colleges (Category Dependent)' },
            { min: 350, max: 519, band: 'Private Self-Financing Medical / Deemed & BDS Counselling Options' },
            { min: 140, max: 349, band: 'NEET Qualified — Management / NRI / BDS & Allied Pathways' },
          ]),
          disclaimer:
            'NEET-UG qualifying percentile and state quota closing ranks are notified annually by MCC and TN DME Selection Committee. Consult an ASK counsellor for category-specific rank mapping.',
          effectiveDate: new Date('2026-06-01'),
        },
      ],
    });
  }

  // 9. CMS Content: Banners, Announcements, FAQs, Testimonials, Templates, Settings
  const existingBanner = await prisma.banner.findFirst();
  if (!existingBanner) {
    await prisma.banner.create({
      data: {
        placement: 'HOME_HERO',
        title: 'Admissions 2026–27 Open Across Tamil Nadu & Leading Indian Campuses',
        subtitle:
          'Structured career guidance, transparent fee comparison, TNEA/NEET/TNAU counselling support, and verified admission processing from Perambalur to premier campuses.',
        ctaLabel: 'Start Your Application',
        ctaHref: '/apply',
        isActive: true,
        sortOrder: 1,
      },
    });
  }

  const existingAnn = await prisma.announcement.findFirst();
  if (!existingAnn) {
    await prisma.announcement.createMany({
      data: [
        {
          title: '2026–27 Engineering, Nursing & Agriculture Early Counselling Desk Open',
          category: 'ADMISSION_ALERT',
          summary: 'Book free 1-on-1 career guidance sessions at our Perambalur office or online via video call.',
          content:
            'Students awaiting 12th board results or holding provisional mark statements can register now for early college shortlisting, scholarship screening, and TNEA/TNAU choice-filling preparation.',
          isPinned: true,
        },
        {
          title: 'TN First Graduate & Pudhumai Penn Document Checklist Released',
          category: 'SCHOLARSHIP',
          summary: 'Prepare Tahsildar certificates and EMIS records ahead of admission verification.',
          content:
            'To avoid delays during counselling allotment, students eligible for First Graduate tuition concession or Post-Matric scholarships should keep community, nativity, and income certificates ready.',
          isPinned: true,
        },
        {
          title: 'NEET-UG & Allied Health Career Orientation Seminar — Perambalur',
          category: 'COUNSELLING',
          summary: 'Saturday seminar covering MBBS, BDS, B.Sc. Nursing, Cardiac Care & Physiotherapy pathways.',
          content:
            'Parents and students from Perambalur, Ariyalur, and Trichy districts are invited to attend our interactive session comparing government quota, management seats, and accredited clinical campuses.',
          isPinned: false,
        },
      ],
    });
  }

  const existingFaq = await prisma.faqItem.findFirst();
  if (!existingFaq) {
    await prisma.faqItem.createMany({
      data: [
        {
          category: 'Admissions',
          question: 'How does ASK Career Guidance help with college admissions?',
          answer:
            'We assess your academic marks, career interests, budget, and location preferences, recommend accredited colleges with transparent fee structures, manage document verification, and support you through counselling and final seat confirmation.',
          sortOrder: 1,
        },
        {
          category: 'Fees & Transparency',
          question: 'Are fee structures shown on the platform official and transparent?',
          answer:
            'Yes. Every listed course displays separate Counselling/Merit and Management fee estimates along with hostel charges where applicable, maintained and dated by our academic administration team.',
          sortOrder: 2,
        },
        {
          category: 'Documents & Privacy',
          question: 'How securely are my 10th/12th marksheets and Aadhaar stored?',
          answer:
            'All uploaded documents are stored in private access-controlled storage—never public URLs. Only you and authorised verification staff can inspect them, with every review decision logged in an audit trail.',
          sortOrder: 3,
        },
        {
          category: 'Parent Access',
          question: 'Can my parents track my application status?',
          answer:
            'Yes. From your Student Portal, you can explicitly link and authorize a parent or guardian account. You remain in full control and can revoke access at any time.',
          sortOrder: 4,
        },
      ],
    });
  }

  const existingTesti = await prisma.testimonial.findFirst();
  if (!existingTesti) {
    await prisma.testimonial.createMany({
      data: [
        {
          studentName: 'Vigneshwaran K.',
          courseAndCollege: 'B.E. CSE — PSG College of Technology',
          quote:
            'ASK counsellors helped me arrange my TNEA choice order cleanly and verified my First Graduate documents before counselling began.',
          batchYear: '2025 Batch',
        },
        {
          studentName: 'Swetha Lakshmi R.',
          courseAndCollege: 'B.Sc. Nursing — Roever College of Nursing',
          quote:
            'My parents and I visited the Perambalur office with zero clarity on clinical colleges. The step-by-step portal made tracking every document effortless.',
          batchYear: '2025 Batch',
        },
        {
          studentName: 'Prakash Rajendran',
          courseAndCollege: 'B.Sc. (Hons.) Agriculture — TNAU Affiliated',
          quote:
            'Honest guidance on fee structures, hostel safety, and scholarship deadlines without any pushy sales tactics.',
          batchYear: '2024 Batch',
        },
      ],
    });
  }

  const templates = [
    {
      code: 'ENQUIRY_ACK_WHATSAPP',
      channel: 'WHATSAPP',
      name: 'Enquiry Acknowledgement (WhatsApp)',
      body: 'Vanakkam {{name}}, thank you for contacting ASK Career Guidance (Perambalur). Your enquiry reference is {{ref}}. A senior counsellor will reach out shortly.',
    },
    {
      code: 'APP_SUBMITTED_EMAIL',
      channel: 'EMAIL',
      name: 'Application Submitted Acknowledgement',
      subject: 'Application Received — {{appNumber}} | ASK Career Guidance',
      body: 'Dear {{name}}, your admission application {{appNumber}} has been submitted. You can track verification status anytime in your Student Portal.',
    },
    {
      code: 'OTP_LOGIN_SMS',
      channel: 'SMS',
      name: 'Student Portal Login OTP',
      body: 'Your ASK Career Guidance verification OTP is {{otp}}. Valid for 10 minutes. Do not share this code.',
    },
  ];

  for (const t of templates) {
    await prisma.messageTemplate.upsert({
      where: { code: t.code },
      update: {},
      create: t,
    });
  }

  const settings = [
    { key: 'ORG_NAME', value: 'ASK Career Guidance', description: 'Official Brand Name' },
    { key: 'OFFICE_ADDRESS', value: 'Amma Complex, 1st Floor, Perambalur Collector Office Road, Thuraimangalam, Perambalur, Tamil Nadu 621 212', description: 'Primary Office Address' },
    { key: 'CONTACT_PHONE', value: '7904820780, 8344179408', description: 'Primary Helpline Numbers' },
    { key: 'CONTACT_EMAIL', value: 'kannanarchunan@gmail.com', description: 'Official Admissions Email' },
    { key: 'AUTO_ASSIGN_STRATEGY', value: 'ROUND_ROBIN', description: 'Lead assignment rule: ROUND_ROBIN or MANUAL' },
    { key: 'FOUNDER_SECTION_HEADING', value: 'Meet Our Founder & Leadership', description: 'About Us founder section heading' },
    { key: 'FOUNDER_NAME', value: 'Kannan Archunan', description: 'Founder full name' },
    { key: 'FOUNDER_DESIGNATION', value: 'Founder & Chief Executive Officer (CEO)', description: 'Founder title/designation' },
    { key: 'FOUNDER_EXPERIENCE_YEARS', value: '15', description: 'Years of experience counter' },
    { key: 'FOUNDER_ADMISSIONS_COUNT', value: '20000', description: 'Successful student admissions counter' },
    {
      key: 'FOUNDER_BIO',
      value: [
        'Kannan Archunan, Founder and CEO of ASK Career Guidance, brings over 15 years of experience in the education consultancy and student admission guidance sector.',
        'With more than 20,000 successful student admissions, he has built extensive experience in helping students identify the right colleges, universities and academic opportunities.',
        'His vision is to empower students through professional career counselling, transparent admission guidance and personalised educational support.',
      ].join('\n\n'),
      description: 'Founder biography paragraphs',
    },
    { key: 'FOUNDER_PHOTO_URL', value: '/images/founder-kannan.jpg', description: 'Uploaded founder photograph URL' },
    { key: 'FOUNDER_TAGLINE', value: 'ASK Career Guidance – Your Future. Our Guidance. Your Success.', description: 'Founder leadership motto' },
  ];

  for (const st of settings) {
    await prisma.systemSetting.upsert({
      where: { key: st.key },
      update: { value: st.value, description: st.description },
      create: st,
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
