import prisma from '@/lib/prisma';

export interface FounderProfile {
  sectionHeading: string;
  name: string;
  designation: string;
  experienceYears: number;
  admissionsCount: number;
  bio: string;
  photoUrl: string;
  tagline: string;
}

export const DEFAULT_FOUNDER_PROFILE: FounderProfile = {
  sectionHeading: 'Meet Our Founder & Leadership',
  name: 'Kannan Archunan',
  designation: 'Founder & Chief Executive Officer (CEO)',
  experienceYears: 15,
  admissionsCount: 20000,
  bio: [
    'Kannan Archunan, Founder and CEO of ASK Career Guidance, brings over 15 years of experience in the education consultancy and student admission guidance sector.',
    'With more than 20,000 successful student admissions, he has built extensive experience in helping students identify the right colleges, universities and academic opportunities.',
    'His vision is to empower students through professional career counselling, transparent admission guidance and personalised educational support.',
  ].join('\n\n'),
  photoUrl: '/images/founder-kannan.jpg',
  tagline: 'ASK Career Guidance – Your Future. Our Guidance. Your Success.',
};

const SETTING_KEYS = [
  'FOUNDER_SECTION_HEADING',
  'FOUNDER_NAME',
  'FOUNDER_DESIGNATION',
  'FOUNDER_EXPERIENCE_YEARS',
  'FOUNDER_ADMISSIONS_COUNT',
  'FOUNDER_BIO',
  'FOUNDER_PHOTO_URL',
  'FOUNDER_TAGLINE',
] as const;

export async function getFounderProfile(): Promise<FounderProfile> {
  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: [...SETTING_KEYS] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const expParsed = Number(map.get('FOUNDER_EXPERIENCE_YEARS'));
  const admParsed = Number(map.get('FOUNDER_ADMISSIONS_COUNT'));

  return {
    sectionHeading: map.get('FOUNDER_SECTION_HEADING') || DEFAULT_FOUNDER_PROFILE.sectionHeading,
    name: map.get('FOUNDER_NAME') || DEFAULT_FOUNDER_PROFILE.name,
    designation: map.get('FOUNDER_DESIGNATION') || DEFAULT_FOUNDER_PROFILE.designation,
    experienceYears: Number.isFinite(expParsed) && expParsed >= 0 ? expParsed : DEFAULT_FOUNDER_PROFILE.experienceYears,
    admissionsCount: Number.isFinite(admParsed) && admParsed >= 0 ? admParsed : DEFAULT_FOUNDER_PROFILE.admissionsCount,
    bio: map.get('FOUNDER_BIO') || DEFAULT_FOUNDER_PROFILE.bio,
    photoUrl: map.get('FOUNDER_PHOTO_URL') || DEFAULT_FOUNDER_PROFILE.photoUrl,
    tagline: map.get('FOUNDER_TAGLINE') || DEFAULT_FOUNDER_PROFILE.tagline,
  };
}
