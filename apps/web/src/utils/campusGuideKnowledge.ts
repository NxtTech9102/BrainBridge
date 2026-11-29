export interface GuideLink {
  label: string;
  href: string;
}

export interface GuideReply {
  title: string;
  summary: string;
  steps: readonly string[];
  links: readonly GuideLink[];
}

export interface GuideQuickPrompt {
  id: string;
  label: string;
  query: string;
}

/**
 * Returns page-aware Gemini-style quick prompt chips matching real implemented routes.
 */
export function getContextPrompts(pathname: string): readonly GuideQuickPrompt[] {
  if (pathname.startsWith('/students')) {
    return [
      {
        id: 'students-match',
        label: 'How Match Score works',
        query: 'How is Match Score calculated?',
      },
      {
        id: 'students-filter',
        label: 'Filter by teach / learn skill',
        query: 'How do I search and filter students by skill?',
      },
      {
        id: 'students-connect',
        label: 'Send a skill request',
        query: 'How do I connect and send an exchange request?',
      },
    ];
  }

  if (pathname.startsWith('/requests')) {
    return [
      {
        id: 'requests-docs',
        label: 'Find Notes & AI Roadmap',
        query: 'Where do I find shared notes and AI study roadmaps?',
      },
      {
        id: 'requests-schedule',
        label: 'Schedule a study session',
        query: 'How do I schedule a meeting or video session?',
      },
      {
        id: 'requests-status',
        label: 'Accept or track requests',
        query: 'How do exchange requests work?',
      },
    ];
  }

  if (pathname.startsWith('/profile')) {
    return [
      {
        id: 'profile-skills',
        label: 'Add teach & learn skills',
        query: 'How do I update my profile and skills?',
      },
      {
        id: 'profile-badge',
        label: 'Verified College Badge',
        query: 'How do I get my verified college badge?',
      },
      {
        id: 'profile-theme',
        label: 'Switch Dark / Light mode',
        query: 'How do I switch between dark and light theme?',
      },
    ];
  }

  if (
    pathname.startsWith('/claim-account') ||
    pathname.startsWith('/sign-in') ||
    pathname.startsWith('/sign-up')
  ) {
    return [
      {
        id: 'auth-claim',
        label: 'Claim college roster ID',
        query: 'How do I claim my college student account?',
      },
      {
        id: 'auth-otp',
        label: 'OTP verification help',
        query: 'How does sign in and OTP verification work?',
      },
    ];
  }

  return [
    {
      id: 'home-tour',
      label: 'How BrainBridge works',
      query: 'Give me a quick tour of BrainBridge features',
    },
    {
      id: 'home-docs',
      label: 'Find Notes & Roadmaps',
      query: 'Where do I find shared notes and AI study roadmaps?',
    },
    {
      id: 'home-claim',
      label: 'Verify college ID',
      query: 'How do I claim my college student account?',
    },
  ];
}

export function getContextAreaLabel(pathname: string): string {
  if (pathname.startsWith('/students/')) return 'Student Profile';
  if (pathname.startsWith('/students')) return 'Browse Students';
  if (pathname.startsWith('/requests')) return 'My Requests & Study Rooms';
  if (pathname.startsWith('/profile')) return 'My Profile';
  if (pathname.startsWith('/claim-account')) return 'College ID Verification';
  if (pathname.startsWith('/sign-in')) return 'Sign In';
  if (pathname.startsWith('/sign-up')) return 'Create Account';
  return 'Home';
}

export const INITIAL_GUIDE_REPLY: GuideReply = {
  title: 'BrainBridge Guide',
  summary:
    'Ask where to find any campus feature, study document, roadmap, or account step—just like an in-app assistant.',
  steps: [
    'Use the quick chips above for help tailored to the page you are viewing.',
    'Or ask in plain English (e.g. "Where are my shared notes?" or "How do I verify my student ID?").',
  ],
  links: [
    { label: 'Browse Students', href: '/students' },
    { label: 'My Requests', href: '/requests' },
  ],
};

function matchesAny(text: string, keywords: readonly string[]): boolean {
  return keywords.some((kw) => text.includes(kw));
}

/**
 * Resolves a student's question against implemented BrainBridge features & routes.
 */
export function resolveGuideQuery(rawQuery: string): GuideReply {
  const text = rawQuery.trim().toLowerCase();

  if (!text) {
    return INITIAL_GUIDE_REPLY;
  }

  if (
    matchesAny(text, [
      'note',
      'roadmap',
      'doc',
      'document',
      'file',
      'study room',
      'video',
      'meeting',
      'schedule',
      'calendar',
      'spot',
    ])
  ) {
    return {
      title: 'Find Notes, AI Roadmaps & Sessions',
      summary:
        'All exchange documents, collaborative notes, AI study roadmaps, and meeting links live inside your Request Study Room.',
      steps: [
        'Open My Requests from the top navigation bar.',
        'Pick an exchange request and click Open Room to launch the workspace.',
        'Switch between the Chat, Shared Notes, AI Roadmap, and Video Room tabs, or use Schedule Session to set a time and get a Google Calendar link.',
      ],
      links: [{ label: 'Open My Requests', href: '/requests' }],
    };
  }

  if (
    matchesAny(text, [
      'claim',
      'roster',
      'roll',
      'college id',
      'student id',
      'badge',
      'verif',
    ])
  ) {
    return {
      title: 'Claim College Account & Verified Badge',
      summary:
        'Students verify enrollment via Dual-Binding Roster Verification using your Student ID (Roll No) and college email.',
      steps: [
        'Open Claim Account and enter your Institution slug, Student ID / Roll No, and registered college email.',
        'Verify the 6-digit OTP sent to that college email to link your official roster record.',
        'Once activated, your Verified College Student Badge appears on My Profile.',
      ],
      links: [
        { label: 'Go to Claim Account', href: '/claim-account' },
        { label: 'View My Profile', href: '/profile' },
      ],
    };
  }

  if (
    matchesAny(text, [
      'match',
      'score',
      'filter',
      'search',
      'browse',
      'find student',
      'peer',
    ])
  ) {
    return {
      title: 'Finding Matches & Filters',
      summary:
        'Browse Students ranks peers using your teach and learn skills and lets you filter by topic, course, and match compatibility.',
      steps: [
        'Make sure your own teach and learn skills are saved on My Profile so Match Score can compare pairs.',
        'On Browse Students, use the Search bar or Filter Panel to narrow by skill, course, or minimum match score.',
        'Click any student card to inspect their full profile and send an exchange request.',
      ],
      links: [
        { label: 'Browse Students', href: '/students' },
        { label: 'Update My Skills', href: '/profile' },
      ],
    };
  }

  if (matchesAny(text, ['profile', 'teach', 'learn', 'skill', 'bio', 'course', 'edit'])) {
    return {
      title: 'Set Up & Edit Your Profile',
      summary:
        'Your profile tells peers what subjects you can teach, what you want to learn, and powers bidirectional Match Scores.',
      steps: [
        'Open My Profile from the top-right navigation link.',
        'Fill in your display name, course, and short bio.',
        'Add tags under Skills I Can Teach and Skills I Want to Learn, then save your profile.',
      ],
      links: [{ label: 'Open My Profile', href: '/profile' }],
    };
  }

  if (matchesAny(text, ['request', 'connect', 'accept', 'decline', 'cancel', 'chat', 'message'])) {
    return {
      title: 'Sending & Managing Exchange Requests',
      summary:
        'Connect with a peer from their student card or profile, then track incoming and sent requests on My Requests.',
      steps: [
        'Find a peer on Browse Students and submit a short intro message via Send Request.',
        'Visit My Requests to accept, decline, cancel, or open an active Study Room.',
        'Accepted exchanges unlock real-time chat, Shared Notes, AI Study Roadmaps, and session scheduling.',
      ],
      links: [
        { label: 'Open My Requests', href: '/requests' },
        { label: 'Browse Students', href: '/students' },
      ],
    };
  }

  if (matchesAny(text, ['sign', 'login', 'otp', 'password', 'account', 'dark', 'light', 'theme'])) {
    return {
      title: 'Sign-In, OTP & Appearance Settings',
      summary:
        'Sign in with email/password, 6-digit email OTP, or social OAuth, and toggle Light/Dark mode from the navigation bar.',
      steps: [
        'Use Sign In or Create Account to authenticate via email password or Email OTP.',
        'Use the Sun/Moon toggle in the top navigation bar anytime to switch between Light and Dark mode.',
      ],
      links: [
        { label: 'Sign In', href: '/sign-in' },
        { label: 'Create Account', href: '/sign-up' },
      ],
    };
  }

  if (matchesAny(text, ['tour', 'how', 'work', 'start', 'help', 'guide', 'feature'])) {
    return {
      title: 'Quick Tour: BrainBridge',
      summary:
        'Here is the 4-step workflow to start teaching and learning with peers across your campus.',
      steps: [
        '1. Sign in or claim your official college roster ID so peers know you are verified.',
        '2. Add your teach and learn skills on My Profile.',
        '3. Browse Students sorted by Match Score and send an exchange request.',
        '4. Collaborate in My Requests using Chat, Shared Notes, AI Study Roadmaps, and scheduled sessions.',
      ],
      links: [
        { label: 'Claim College ID', href: '/claim-account' },
        { label: 'My Profile', href: '/profile' },
        { label: 'Browse Students', href: '/students' },
      ],
    };
  }

  return {
    title: 'Where Would You Like to Go?',
    summary:
      'I can guide you through BrainBridge features like finding peers, study notes & AI roadmaps, scheduling sessions, or claiming your college ID.',
    steps: [
      'Browse & filter students: /students',
      'Notes, AI roadmaps, chat & scheduled meetings: /requests',
      'Edit teach/learn skills & view verified badge: /profile',
      'Verify official college student roster ID: /claim-account',
    ],
    links: [
      { label: 'Browse Students', href: '/students' },
      { label: 'My Requests', href: '/requests' },
      { label: 'My Profile', href: '/profile' },
      { label: 'Claim Account', href: '/claim-account' },
    ],
  };
}
