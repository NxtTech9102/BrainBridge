import type { RequestParticipant, RoadmapSession, Student } from '../types';

type RoadmapParticipant =
  | Pick<
      Student,
      'name' | 'teachSkills' | 'learnSkills' | 'skillsToTeach' | 'skillsToLearn'
    >
  | Pick<RequestParticipant, 'name' | 'teachSkills' | 'learnSkills'>
  | null
  | undefined;

function clean(skills: readonly string[] = []): string[] {
  return skills.map((s) => s.trim()).filter(Boolean);
}

function getTeachList(participant: RoadmapParticipant): string[] {
  if (!participant) return [];
  if (participant.teachSkills?.length) return clean(participant.teachSkills);
  if ('skillsToTeach' in participant && participant.skillsToTeach?.length) {
    return clean(participant.skillsToTeach);
  }
  return [];
}

function getLearnList(participant: RoadmapParticipant): string[] {
  if (!participant) return [];
  if (participant.learnSkills?.length) return clean(participant.learnSkills);
  if ('skillsToLearn' in participant && participant.skillsToLearn?.length) {
    return clean(participant.skillsToLearn);
  }
  return [];
}

function findExchangePair(
  studentA: RoadmapParticipant,
  studentB: RoadmapParticipant
): { aTeaches: string; bTeaches: string } {
  const teachA = getTeachList(studentA);
  const learnA = getLearnList(studentA);
  const teachB = getTeachList(studentB);
  const learnB = getLearnList(studentB);

  const learnBSet = new Set(learnB.map((s) => s.toLowerCase()));
  const learnASet = new Set(learnA.map((s) => s.toLowerCase()));

  const aTeaches =
    teachA.find((s) => learnBSet.has(s.toLowerCase())) ??
    teachA[0] ??
    'Technical Skill';
  const bTeaches =
    teachB.find((s) => learnASet.has(s.toLowerCase())) ??
    teachB[0] ??
    'Practical Skill';

  return { aTeaches, bTeaches };
}

/**
 * Generates an intelligent 3-session syllabus tailored to two students.
 */
export function generateSwapRoadmap(
  studentA: RoadmapParticipant,
  studentB: RoadmapParticipant
): RoadmapSession[] {
  const nameA = studentA?.name ?? 'Partner A';
  const nameB = studentB?.name ?? 'Partner B';
  const { aTeaches, bTeaches } = findExchangePair(studentA, studentB);

  return [
    {
      id: 'session-1',
      title: 'Session 1: Foundations & Environment Setup',
      duration: '45 mins',
      completed: false,
      goals: [
        `${nameA} introduces key mental models and setup for ${aTeaches}`,
        `${nameB} walks through essential principles and tools for ${bTeaches}`,
        'Set up development/design environment or study workspace',
      ],
      deliverable: `Working starter template or cheat sheet for both ${aTeaches} & ${bTeaches}`,
    },
    {
      id: 'session-2',
      title: 'Session 2: Core Techniques & Hands-On Practice',
      duration: '50 mins',
      completed: false,
      goals: [
        `Deep dive into intermediate workflows in ${aTeaches} led by ${nameA}`,
        `Practical walkthrough of real-world patterns in ${bTeaches} led by ${nameB}`,
        'Live peer troubleshooting and Q&A on tricky concepts',
      ],
      deliverable:
        'A mini exercise or working component combining both disciplines',
    },
    {
      id: 'session-3',
      title: 'Session 3: Live Co-Building & Review',
      duration: '40 mins',
      completed: false,
      goals: [
        'Co-build a small combined portfolio piece or solve an exam challenge together',
        'Peer code/work review: exchange constructive feedback',
        'Plan ongoing learning resources and next milestones',
      ],
      deliverable:
        'Finished mini-project or study summary card ready for portfolio/resume',
    },
  ];
}
