/**
 * CONNEXIONS '26 — Central Editable Configuration
 *
 * Synced directly with the official CONNEXIONS '26 Rulebook,
 * with the fest date overridden to 22 December 2026.
 *
 * Update Google Form registration URLs, timetable schedule slots,
 * or optional faculty portraits here anytime.
 */

export interface EventCoordinator {
  name: string;
  role: string;
  contact?: string;
}

export interface HeadCoordinator {
  role: string;
  name: string;
  contact: string;
}

export interface FestEvent {
  id: string;
  code: string;
  index: number;
  title: string;
  discipline: string;
  accent: 'ferrari' | 'bull';
  posterUrl: string;
  /** Official rulebook posters already carry baked typography */
  hasEmbeddedTitle: boolean;
  summary: string;
  participationFormat: string;
  durationOrRounds: string;
  rules: string[];
  coordinators: EventCoordinator[];
  /** Leave empty string "" to keep the REGISTER NOW button disabled until supplied. */
  registrationFormUrl: string;
}

export interface ScheduleSlot {
  category: string;
  eventTitle: string;
  venue: string;
  time: string;
  variant?: 'default' | 'title' | 'online' | 'valedictory';
}

export interface FacultyProfile {
  id: string;
  indexLabel: string;
  group: 'leadership' | 'faculty';
  name: string;
  designation: string;
  /** Optional italic gold emphasis for designation (e.g. Head-i/c) */
  italicDesignation?: boolean;
  /** Optional third-line department text rendered directly beneath designation */
  departmentLine?: string;
  department: string;
  citation: string;
  /** Leave empty string "" for text-only card layout. */
  photoUrl: string;
}

export interface TunnelAsset {
  id: string;
  kind: 'livery' | 'rulebook' | 'poster' | 'iconic';
  label: string;
  subtitle: string;
  imageUrl: string | null;
  accent: 'ferrari' | 'bull' | 'chrome';
  pageCode?: string;
}

export const FEST_CONFIG = {
  name: 'CONNEXIONS ’26',
  presenter: 'Luca Fama Presents',
  organizer: 'Luca Fama',
  department: 'Department of B.Com Accounting & Finance',
  college: 'DG Vaishnav College',
  collegeFullName: 'Dwaraka Doss Goverdhan Doss Vaishnav College (Autonomous)',
  collegeAccreditation:
    'Reaccredited with A++ Grade by NAAC (3rd Cycle) · Arumbakkam, Chennai – 600 106',
  venue: 'Dwaraka Auditorium · 9:00 AM Onwards',
  /** Official fest date overriding the old rulebook date */
  eventDate: '22 December 2026',
  eventDateShort: '22 DEC 2026',
  closingStatement: 'THE GRID IS SET. THE REST IS UP TO YOU.',

  /**
   * Official Local Assets (stored in public/assets/)
   */
  assets: {
    heroParticleLogoPath: '/assets/connexions26-logo.png',
    collegeLogoPath: '/assets/college-logo.jpg',
    lucaFamaLogoPath: '/assets/lucafama-logo.png',
  },

  /**
   * External Links
   */
  links: {
    /** Official CONNEXIONS '26 Rulebook PDF */
    rulebookDriveUrl:
      '/assets/aistudio/Connexions26_Cover_Borderless-pages-deleted_5fe7b274.pdf',
  },

  /**
   * Official Race Schedule — CONNEXIONS '26 Timetable (22 December 2026)
   */
  schedule: {
    statusLabel: 'Official Race-Day Timetable',
    announcementNote:
      'Dwaraka Auditorium, KB Seminar Hall & Classrooms · 22 December 2026.',
    slots: [
      {
        category: 'Debate',
        eventTitle: 'DRIVERS DUEL',
        venue: 'KB Seminar Hall',
        time: '10:30 AM – 12:30 PM',
        variant: 'default',
      },
      {
        category: 'Quiz Round 1',
        eventTitle: 'GRID QUIZ',
        venue: 'Classroom',
        time: '11:30 AM – 12:30 PM',
        variant: 'default',
      },
      {
        category: 'Quiz Round 2',
        eventTitle: 'GRID QUIZ',
        venue: 'Classroom',
        time: '1:00 PM – 2:00 PM',
        variant: 'default',
      },
      {
        category: 'Crime Analysis',
        eventTitle: 'RACE INVESTIGATION',
        venue: 'Classroom',
        time: '10:30 AM – 1:30 PM',
        variant: 'default',
      },
      {
        category: 'Shipwreck',
        eventTitle: 'THE LAST LAP',
        venue: 'Classroom',
        time: '10:30 AM – 1:00 PM',
        variant: 'default',
      },
      {
        category: 'Green Screen',
        eventTitle: 'PADDOCK TV',
        venue: 'Dwaraka',
        time: '10:30 AM – 1:00 PM',
        variant: 'default',
      },
      {
        category: 'TITLE EVENT',
        eventTitle: 'POLE POSITION',
        venue: 'Dwaraka',
        time: '1:30 PM – 3:30 PM',
        variant: 'title',
      },
      {
        category: 'Digital Poster',
        eventTitle: 'LIVERY',
        venue: 'Online',
        time: 'Online',
        variant: 'online',
      },
      {
        category: 'Photography',
        eventTitle: 'GRIDSHOTS',
        venue: 'Online',
        time: 'Online',
        variant: 'online',
      },
      {
        category: 'VALEDICTORY',
        eventTitle: 'VALEDICTORY CEREMONY',
        venue: 'Dwaraka',
        time: '3:30 PM – 4:30 PM',
        variant: 'valedictory',
      },
    ] as ScheduleSlot[],
  },

  /**
   * Exact General Rules from the official CONNEXIONS '26 Rulebook (Page 3)
   */
  generalRegulations: [
    {
      code: 'REG-01',
      title: 'Registered Participants Only',
      detail: 'Only registered participants are allowed to take part in the event.',
    },
    {
      code: 'REG-02',
      title: 'Zero Tolerance for Unfair Means',
      detail: 'Plagiarism, cheating, or use of unfair means is strictly prohibited.',
    },
    {
      code: 'REG-03',
      title: 'Finality of Judging',
      detail: 'Judges’ decision will be final.',
    },
    {
      code: 'REG-04',
      title: 'Event Decorum',
      detail: 'Participants are expected to maintain decorum throughout the event.',
    },
    {
      code: 'REG-05',
      title: 'Conduct & College Rules',
      detail:
        'Any form of vulgarity, disrespect, misbehaviour and violation of college rules will lead to immediate disqualification.',
    },
    {
      code: 'REG-06',
      title: 'Language Discipline',
      detail: 'Usage of foul language is not allowed.',
    },
    {
      code: 'REG-07',
      title: 'Strict Submission Deadlines',
      detail: 'Late submissions will not be considered.',
    },
  ],

  /**
   * Head Co-ordinators & Cultural Secretaries — Luca Fama
   */
  headCoordinators: [
    {
      role: 'President',
      name: 'Tejaswi Diwakar',
      contact: '9363032704',
    },
    {
      role: 'President',
      name: 'Barath M',
      contact: '6379483379',
    },
    {
      role: 'Vice-President',
      name: 'Ritvik Ram',
      contact: '9840182438',
    },
    {
      role: 'Cultural Secretary',
      name: 'Abhijith Manoj',
      contact: '9345625509',
    },
    {
      role: 'Assistant Cultural Secretary',
      name: 'Pradeep',
      contact: '9444073752',
    },
  ] as HeadCoordinator[],

  /**
   * Eight Official Events — Exact Summaries, Rules, Posters & Coordinators from Rulebook
   */
  events: [
    {
      id: 'drivers-duel',
      code: 'EVT-01',
      index: 1,
      title: 'DRIVERS DUEL',
      discipline: 'Debate',
      accent: 'ferrari',
      posterUrl: '/assets/rulebook/page-04.jpg',
      hasEmbeddedTitle: true,
      summary:
        'Lights out, minds on! Enter the debate grid where sharp arguments are your DRS, confidence is your downforce, and every point takes you closer to the podium. Challenge, counter, and defend your position — because in this race, only the strongest argument crosses the finish line!',
      participationFormat: 'Duo Event · 2 minutes per speaker',
      durationOrRounds: 'Structured On-Spot Debate · 22 December 2026',
      rules: [
        'It is a duo event.',
        'Time allotted: 2 minutes per speaker.',
        'Participants will engage in structured debate and the topic will be given on the spot.',
        'Participants are evaluated based on argument strength, rebuttal, effectiveness, presentation style and spontaneity.',
        'Any form of vulgarity will lead to disqualification.',
        'The Judge’s decision will be final.',
      ],
      coordinators: [
        { name: 'Sathya', role: 'Event Co-ordinator', contact: '9962279521' },
        { name: 'Drithi', role: 'Event Co-ordinator', contact: '8072201206' },
      ],
      registrationFormUrl:
        'https://docs.google.com/forms/d/e/1FAIpQLSf1taDVQVrHMvooBoxV1TeDL85lO86r7Q7ZIiO2PEKDebLGiw/viewform?usp=sharing&ouid=107445346797897107459',
    },
    {
      id: 'grid-quiz',
      code: 'EVT-02',
      index: 2,
      title: 'GRID QUIZ',
      discipline: 'Quiz',
      accent: 'bull',
      posterUrl: '/assets/rulebook/page-06.jpg',
      hasEmbeddedTitle: true,
      summary:
        'Ready for lights out? Put your knowledge on the grid and race through questions that test how fast you can think. Stay sharp, trust your instincts, and don’t let the competition pull ahead. Every question counts. Every second matters.',
      participationFormat: 'Duo Event · 2 Rounds',
      durationOrRounds: '20-Min Written Prelims & On-Spot Round 2 · 22 December 2026',
      rules: [
        'It is a duo event.',
        'There will be two rounds.',
        'The preliminary round will be a written round where the participants will be given 20 minutes to answer questions relating to: Movies (fantasy fandoms), Sports, and Automotive.',
        'The second round will be revealed on the spot.',
        'Any form of vulgarity will lead to disqualification.',
        'The Judge’s decision will be final.',
      ],
      coordinators: [
        { name: 'Vruthika', role: 'Event Co-ordinator', contact: '9840090428' },
        { name: 'Thirukumaran', role: 'Event Co-ordinator', contact: '8015157606' },
      ],
      registrationFormUrl:
        'https://docs.google.com/forms/d/e/1FAIpQLSdRHgfVgnK8xxTCfXlmzwpmLU_jPS1xneZV22b8EMw3bnxE4Q/viewform?usp=dialog',
    },
    {
      id: 'race-investigation',
      code: 'EVT-03',
      index: 3,
      title: 'RACE INVESTIGATION',
      discipline: 'Crime Analysis',
      accent: 'ferrari',
      posterUrl: '/assets/rulebook/page-08.jpg',
      hasEmbeddedTitle: true,
      summary:
        'Every crime leaves a trail. Put your instincts to the test, connect the clues, and piece together the story before someone else cracks the case. Think sharp, read between the lines, and race to the truth.',
      participationFormat: 'Trio Event · 2 Rounds',
      durationOrRounds: 'Two On-Spot Investigative Rounds · 22 December 2026',
      rules: [
        'It is a trio event.',
        'The event consists of two rounds and the nature of rounds will be revealed on spot.',
        'Usage of electronic devices is strictly prohibited.',
        'Any form of vulgarity will lead to disqualification.',
        'The judge’s decision will be final.',
      ],
      coordinators: [
        { name: 'Sathya', role: 'Event Co-ordinator', contact: '9962279521' },
        { name: 'Kamesh B', role: 'Event Co-ordinator', contact: '9940247666' },
        { name: 'Rakshana', role: 'Event Co-ordinator', contact: '9345461800' },
      ],
      registrationFormUrl:
        'https://docs.google.com/forms/d/e/1FAIpQLSdmRjjlV8vkv7sTmjuzWZCKaxoENglQS7rEYxJn6IK0LAwnZg/viewform?usp=dialog',
    },
    {
      id: 'the-last-lap',
      code: 'EVT-04',
      index: 4,
      title: 'THE LAST LAP',
      discipline: 'Shipwreck',
      accent: 'ferrari',
      posterUrl: '/assets/rulebook/page-10.jpg',
      hasEmbeddedTitle: true,
      summary:
        'The grid is set, the pressure is high, and there’s no room for a pit stop! Defend your character, outsmart the competition, and race your way to survival. Think fast, overtake with your arguments, and prove you deserve to stay in the race!',
      participationFormat: 'Individual Event · On-Spot Character Assignment',
      durationOrRounds: 'Live Stage Defense for the Life Jacket · 22 December 2026',
      rules: [
        'It is an individual event.',
        'Participants are assigned characters on the spot.',
        'Participants must convince the captain for the life jacket.',
        'Participants are evaluated based on humour, spontaneity and creativity.',
        'Any form of vulgarity will lead to disqualification.',
        'The judge’s decision will be final.',
      ],
      coordinators: [
        { name: 'Vineeth', role: 'Event Co-ordinator', contact: '7305164053' },
        { name: 'Keerti', role: 'Event Co-ordinator', contact: '9080771419' },
      ],
      registrationFormUrl:
        'https://docs.google.com/forms/d/e/1FAIpQLSeQJTyI9_8_PxXlMdVfR7fevx44pSeqJ4OypBQeWn2lqEz0JA/viewform?usp=dialog',
    },
    {
      id: 'paddock-tv',
      code: 'EVT-05',
      index: 5,
      title: 'PADDOCK TV',
      discipline: 'Green Screen',
      accent: 'ferrari',
      posterUrl: '/assets/rulebook/page-12.jpg',
      hasEmbeddedTitle: true,
      summary:
        'Where the grid is set, the cameras are rolling, and the pressure is on! Decode the scene, catch every clue, and make your move before the clock runs out. Stay sharp, find the racing line, and overtake the competition with your instincts!',
      participationFormat: 'Individual Event · Blindfolded Live Narration',
      durationOrRounds: 'Muted Video Clip Narration & Guess · 22 December 2026',
      rules: [
        'It is an individual event.',
        'Participants are blindfolded.',
        'A muted video clip will be played on the screen.',
        'Clips can be from movies, songs, cartoons, speeches, etc.',
        'Judges will provide clues during the clip.',
        'Participants must narrate according to the clues and guess the clip.',
        'Participants will be evaluated based on their narration skills and humour.',
        'Any form of vulgarity will lead to disqualification.',
        'The Judge’s decision will be final.',
      ],
      coordinators: [
        { name: 'Abhinav', role: 'Event Co-ordinator', contact: '7397427829' },
      ],
      registrationFormUrl:
        'https://docs.google.com/forms/d/e/1FAIpQLSeQelvFtVNgBklNwlAnskUrvBwmKyJeCI7Z7ocXtEopWETW7g/viewform?usp=dialog',
    },
    {
      id: 'pole-position',
      code: 'EVT-06',
      index: 6,
      title: 'POLE POSITION',
      discipline: 'Title Event',
      accent: 'bull',
      posterUrl: '/assets/rulebook/page-14.jpg',
      hasEmbeddedTitle: true,
      summary:
        'Lights out, and we’re racing! Step onto the grid, bring your confidence, personality, and talent, and fight your way through every round. With eliminations at each stage, only the strongest drivers will reach the final lap and compete for the ultimate titles — Mr. & Ms. Connexions!',
      participationFormat: 'Individual Event · Crowning Mr. & Ms. Connexions',
      durationOrRounds: 'Multi-Round Elimination Gauntlet · 22 December 2026',
      rules: [
        'It is an individual event.',
        'Participants will progress through multiple competitive rounds.',
        'Elimination takes place after each round based on participant’s performance.',
        'At the end one outstanding boy and one outstanding girl will be crowned as Mr. & Ms. Connexions.',
        'Participants are evaluated based on humour, spontaneity and creativity.',
        'Any form of vulgarity will lead to disqualification.',
        'The judge’s decision will be final.',
      ],
      coordinators: [
        { name: 'Deekshitha', role: 'Event Co-ordinator', contact: '6369735448' },
        { name: 'Pradeep', role: 'Event Co-ordinator', contact: '9444073752' },
      ],
      registrationFormUrl:
        'https://docs.google.com/forms/d/e/1FAIpQLSfJx2i9RfOhpU6DTJAttmj_wO9fXMsfpCtCovw7a9b1fo2Dgw/viewform?usp=sharing&ouid=107445346797897107459',
    },
    {
      id: 'livery',
      code: 'EVT-07',
      index: 7,
      title: 'LIVERY',
      discipline: 'Digital Poster Making',
      accent: 'ferrari',
      posterUrl: '/assets/rulebook/page-16.jpg',
      hasEmbeddedTitle: true,
      summary:
        'Your canvas. Your concept. Your grid. Turn a blank screen into something that demands attention. Play with ideas, push your creativity, and design a poster that’s impossible to scroll past. No limits. Just your vision racing to the finish line.',
      participationFormat:
        'Online Submission Event · Theme: "A poster on any F1 Driver of your choice"',
      durationOrRounds: 'Online Submission before Deadline · 22 December 2026',
      rules: [
        'It is an online submission event.',
        'Participants have to design a digital poster on the given theme: "A poster on any F1 Driver of your choice" and submit it within the deadline.',
        'Participants can use any editing software like Canva, Photoshop, etc.',
        'Plagiarism will lead to disqualification.',
        'Posters will be evaluated based on originality and creativity.',
        'Late submission will not be accepted.',
        'The judge’s decision will be final.',
      ],
      coordinators: [
        { name: 'Keerti', role: 'Event Co-ordinator', contact: '9080771419' },
      ],
      registrationFormUrl:
        'https://docs.google.com/forms/d/e/1FAIpQLScBmwRvgDEBXVqNFtFOP_T2VJniuqCi2gYxvpJ6x3xlM1KQHw/viewform?usp=sharing&ouid=107445346797897107459',
    },
    {
      id: 'gridshots',
      code: 'EVT-08',
      index: 8,
      title: 'GRIDSHOTS',
      discipline: 'Photography',
      accent: 'bull',
      posterUrl: '/assets/rulebook/page-18.jpg',
      hasEmbeddedTitle: true,
      summary:
        'Lights out, camera ready! Catch the action, find the perfect racing line, and freeze the moment before it’s gone. From the starting grid to the chequered flag, your camera is your car — now go for pole position!',
      participationFormat:
        'Online Submission Event · Theme: "The Art we miss / Under the radar" (RAW/JPEG)',
      durationOrRounds: 'Unedited RAW/JPEG Submission via Google Drive · 22 December 2026',
      rules: [
        'It is an online submission event.',
        'Participants have to capture a photo based on the given theme: "The Art we miss / Under the radar" and submit the unedited file in RAW/JPEG file through Google Drive.',
        'Both mobile and camera can be used.',
        'Plagiarism will lead to disqualification.',
        'Pictures will be evaluated based on originality and creativity.',
        'Late submission will not be considered.',
        'The judge’s decision will be final.',
      ],
      coordinators: [
        { name: 'Adthiya Kishore', role: 'Event Co-ordinator', contact: '8431161182' },
      ],
      registrationFormUrl:
        'https://docs.google.com/forms/d/e/1FAIpQLSeyTJ2eTZ31ODVdL0sSGMxtnOqtozqruWliBucUgTR0f0EekQ/viewform?usp=dialog',
    },
  ] as FestEvent[],

  /**
   * Institutional Leadership & Faculty Co-ordinators — Official Names & Designations
   */
  managementAndFaculty: [
    {
      id: 'hod',
      indexLabel: '01',
      group: 'leadership',
      name: 'Dr. D. Jayaprakash',
      designation: 'Head-i/c',
      italicDesignation: true,
      departmentLine: 'Dept. Of B.Com Accounting and Finance',
      department: 'Department of B.Com Accounting & Finance',
      citation: '',
      photoUrl: '',
    },
    {
      id: 'principal',
      indexLabel: '02',
      group: 'leadership',
      name: 'Capt. Dr. S. Santhosh Baboo',
      designation: 'Principal',
      department: 'Dwaraka Doss Goverdhan Doss Vaishnav College (Autonomous)',
      citation: '',
      photoUrl: '',
    },
    {
      id: 'secretary',
      indexLabel: '03',
      group: 'leadership',
      name: 'Shri. Ashok Kumar Mundhra',
      designation: 'Secretary',
      department: 'Dwaraka Doss Goverdhan Doss Vaishnav College (Autonomous)',
      citation: '',
      photoUrl: '',
    },
    {
      id: 'faculty-tamilselvi',
      indexLabel: '04',
      group: 'faculty',
      name: 'Dr. K. Tamilselvi',
      designation: 'Assistant Professor',
      department: 'Department of B.Com Accounting & Finance',
      citation: '',
      photoUrl: '',
    },
    {
      id: 'faculty-balaji',
      indexLabel: '05',
      group: 'faculty',
      name: 'Mr. Balaji U',
      designation: 'Assistant Professor',
      department: 'Department of B.Com Accounting & Finance',
      citation: '',
      photoUrl: '',
    },
  ] as FacultyProfile[],

  /**
   * Hyperspace Tunnel 3D Floating Planes
   * Interweaves iconic Formula 1 archive photographs, Ferrari & Red Bull liveries,
   * and the real extracted Rulebook page images (pages 2–19).
   */
  tunnelAssets: [
    {
      id: 'tn-f1-senna',
      kind: 'iconic',
      label: 'AYRTON SENNA',
      subtitle: 'BRAZILIAN GP · ICONIC PODIUM',
      imageUrl: '/assets/aistudio/___4__a0c5c476.jpeg',
      accent: 'ferrari',
    },
    {
      id: 'tn-ferrari-1',
      kind: 'livery',
      label: 'SCUDERIA AERO SPEC',
      subtitle: 'CARBON MONOCOQUE · 2026',
      imageUrl: '/src/assets/images/livery_ferrari_red_1796918447463.jpg',
      accent: 'ferrari',
    },
    {
      id: 'tn-rb-p02',
      kind: 'rulebook',
      label: 'RULEBOOK · INDEX & HEADS',
      subtitle: 'PAGE 02 · CONNEXIONS ’26',
      imageUrl: '/assets/rulebook/page-02.jpg',
      accent: 'ferrari',
      pageCode: 'P.02',
    },
    {
      id: 'tn-f1-podium',
      kind: 'iconic',
      label: 'PODIUM LEGENDS',
      subtitle: 'FERRARI × RED BULL × MERCEDES',
      imageUrl: '/assets/aistudio/_____5f79e6dd.jpeg',
      accent: 'ferrari',
    },
    {
      id: 'tn-rb-p03',
      kind: 'rulebook',
      label: 'GENERAL RULES',
      subtitle: 'PAGE 03 · SPORTING CODE',
      imageUrl: '/assets/rulebook/page-03.jpg',
      accent: 'ferrari',
      pageCode: 'P.03',
    },
    {
      id: 'tn-redbull-1',
      kind: 'livery',
      label: 'MIDNIGHT TELEMETRY',
      subtitle: 'WIND TUNNEL CHASSIS · 2026',
      imageUrl: '/src/assets/images/livery_redbull_navy_1796918448253.jpg',
      accent: 'bull',
    },
    {
      id: 'tn-rb-p04',
      kind: 'poster',
      label: 'DRIVERS DUEL',
      subtitle: 'DEBATE · PAGE 04',
      imageUrl: '/assets/rulebook/page-04.jpg',
      accent: 'ferrari',
      pageCode: 'P.04',
    },
    {
      id: 'tn-f1-ricciardo',
      kind: 'iconic',
      label: 'THE SHOEY',
      subtitle: 'DANIEL RICCIARDO · RED BULL RACING',
      imageUrl: '/assets/aistudio/___6__4b8891d7.jpeg',
      accent: 'bull',
    },
    {
      id: 'tn-rb-p05',
      kind: 'rulebook',
      label: 'DRIVERS DUEL RULES',
      subtitle: 'PAGE 05',
      imageUrl: '/assets/rulebook/page-05.jpg',
      accent: 'chrome',
      pageCode: 'P.05',
    },
    {
      id: 'tn-rb-p06',
      kind: 'poster',
      label: 'GRID QUIZ',
      subtitle: 'QUIZ · PAGE 06',
      imageUrl: '/assets/rulebook/page-06.jpg',
      accent: 'bull',
      pageCode: 'P.06',
    },
    {
      id: 'tn-rb-p07',
      kind: 'rulebook',
      label: 'GRID QUIZ RULES',
      subtitle: 'PAGE 07',
      imageUrl: '/assets/rulebook/page-07.jpg',
      accent: 'bull',
      pageCode: 'P.07',
    },
    {
      id: 'tn-f1-calderon',
      kind: 'iconic',
      label: 'TATIANA CALDERÓN',
      subtitle: 'F1 PIONEER · COCKPIT ARCHIVE',
      imageUrl: '/assets/aistudio/Tatiana_Calderon_2cf946d7.jpeg',
      accent: 'bull',
    },
    {
      id: 'tn-rb-p08',
      kind: 'poster',
      label: 'RACE INVESTIGATION',
      subtitle: 'CRIME ANALYSIS · PAGE 08',
      imageUrl: '/assets/rulebook/page-08.jpg',
      accent: 'ferrari',
      pageCode: 'P.08',
    },
    {
      id: 'tn-rb-p09',
      kind: 'rulebook',
      label: 'RACE INVESTIGATION RULES',
      subtitle: 'PAGE 09',
      imageUrl: '/assets/rulebook/page-09.jpg',
      accent: 'ferrari',
      pageCode: 'P.09',
    },
    {
      id: 'tn-ferrari-2',
      kind: 'livery',
      label: 'CRIMSON DOWNFORCE',
      subtitle: 'FRONT WING ASSEMBLY',
      imageUrl: '/src/assets/images/livery_ferrari_red_1796918447463.jpg',
      accent: 'ferrari',
    },
    {
      id: 'tn-rb-p10',
      kind: 'poster',
      label: 'THE LAST LAP',
      subtitle: 'SHIPWRECK · PAGE 10',
      imageUrl: '/assets/rulebook/page-10.jpg',
      accent: 'ferrari',
      pageCode: 'P.10',
    },
    {
      id: 'tn-f1-amati',
      kind: 'iconic',
      label: 'GIOVANNA AMATI',
      subtitle: 'ITALIA · 35MM PADDOCK ARCHIVE',
      imageUrl: '/assets/aistudio/Donne_Al_Volante_-_Italy_Segreta_da228442.jpeg',
      accent: 'chrome',
    },
    {
      id: 'tn-rb-p11',
      kind: 'rulebook',
      label: 'THE LAST LAP RULES',
      subtitle: 'PAGE 11',
      imageUrl: '/assets/rulebook/page-11.jpg',
      accent: 'chrome',
      pageCode: 'P.11',
    },
    {
      id: 'tn-rb-p12',
      kind: 'poster',
      label: 'PADDOCK TV',
      subtitle: 'GREEN SCREEN · PAGE 12',
      imageUrl: '/assets/rulebook/page-12.jpg',
      accent: 'ferrari',
      pageCode: 'P.12',
    },
    {
      id: 'tn-rb-p13',
      kind: 'rulebook',
      label: 'PADDOCK TV RULES',
      subtitle: 'PAGE 13',
      imageUrl: '/assets/rulebook/page-13.jpg',
      accent: 'chrome',
      pageCode: 'P.13',
    },
    {
      id: 'tn-redbull-2',
      kind: 'livery',
      label: 'COBALT VELOCITY',
      subtitle: 'AERO PACKAGE · RB-26',
      imageUrl: '/src/assets/images/livery_redbull_navy_1796918448253.jpg',
      accent: 'bull',
    },
    {
      id: 'tn-f1-defilippis',
      kind: 'iconic',
      label: 'MARIA TERESA DE FILIPPIS',
      subtitle: 'FIRST WOMAN IN F1 · MASERATI #38',
      imageUrl: '/assets/aistudio/women_maria_teresa_de_filippis_maserati_cde3ba09.jpeg',
      accent: 'chrome',
    },
    {
      id: 'tn-rb-p14',
      kind: 'poster',
      label: 'POLE POSITION',
      subtitle: 'TITLE EVENT · PAGE 14',
      imageUrl: '/assets/rulebook/page-14.jpg',
      accent: 'bull',
      pageCode: 'P.14',
    },
    {
      id: 'tn-rb-p15',
      kind: 'rulebook',
      label: 'POLE POSITION RULES',
      subtitle: 'PAGE 15',
      imageUrl: '/assets/rulebook/page-15.jpg',
      accent: 'bull',
      pageCode: 'P.15',
    },
    {
      id: 'tn-rb-p16',
      kind: 'poster',
      label: 'LIVERY',
      subtitle: 'DIGITAL POSTER MAKING · PAGE 16',
      imageUrl: '/assets/rulebook/page-16.jpg',
      accent: 'ferrari',
      pageCode: 'P.16',
    },
    {
      id: 'tn-rb-p17',
      kind: 'rulebook',
      label: 'LIVERY RULES',
      subtitle: 'PAGE 17',
      imageUrl: '/assets/rulebook/page-17.jpg',
      accent: 'ferrari',
      pageCode: 'P.17',
    },
    {
      id: 'tn-rb-p18',
      kind: 'poster',
      label: 'GRIDSHOTS',
      subtitle: 'PHOTOGRAPHY · PAGE 18',
      imageUrl: '/assets/rulebook/page-18.jpg',
      accent: 'bull',
      pageCode: 'P.18',
    },
    {
      id: 'tn-rb-p19',
      kind: 'rulebook',
      label: 'GRIDSHOTS RULES',
      subtitle: 'PAGE 19',
      imageUrl: '/assets/rulebook/page-19.jpg',
      accent: 'bull',
      pageCode: 'P.19',
    },
    {
      id: 'tn-f1-finale-ferrari',
      kind: 'iconic',
      label: 'GRAND PRIX · FERRARI V12',
      subtitle: 'ICONIC COCKPIT FINALE · 1966 ARCHIVE',
      imageUrl: '/assets/aistudio/___7__453184ff.jpeg',
      accent: 'ferrari',
    },
  ] as TunnelAsset[],
};

export function isLinkConfigured(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return /^https?:\/\/.+/i.test(trimmed) || /^\/(?!\/).+/.test(trimmed);
}
