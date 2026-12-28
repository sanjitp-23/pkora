/** All wording on the site lives here, so text can change without touching the design. */
export const content = {
  brand: 'pkora',
  name: 'Prem Kumar K',
  headline: 'Electronics and Communication Engineer, graduating 2027',
  skip: 'Skip to the content',
  loader: { busy: 'Searching for signal', done: 'Signal locked', by: 'Portfolio of Prem Kumar K' },
  nav: [
    { label: 'About', href: '#about' },
    { label: 'Projects', href: '#projects' },
    { label: 'Contact', href: '#contact' },
    { label: 'Resume', href: './Prem-Kumar-K-Resume.pdf' },
  ],
  hero: { title: 'Making Waves', button: 'Meet the operator' },
  // **bold**, and [A|B] for a word that keeps changing.
  about: {
    title: 'The operator',
    photo: 'Prem Kumar K',
    text: [
      'I’m **PREM KUMAR,** an **ELECTRONICS AND COMMUNICATION ENGINEERING** undergraduate in Chennai, **[“BUILDING”|“DESIGNING”]** real-time data systems and app prototypes.',
      'I work in **Python, Java, C** and **SQL,** and have interned in **networking infrastructure** and **UI/UX design.**',
    ],
  },
  experienceTitle: 'Experience and education',
  // In date order. "start" is the card shown first.
  start: 2,
  experience: [
    {
      kind: 'Education', art: 'school', year: '2023', short: 'MKM School',
      title: 'Higher Secondary (12th)', place: 'MKM Matriculation Higher Secondary School', dates: '2023',
    },
    {
      kind: 'Experience', art: 'design', year: '2024', short: 'Arjun Vision Tech',
      title: 'UI/UX Design Intern', place: 'Arjun Vision Tech Solution (NSIC)', dates: 'Jun – Jul 2024',
      text: 'Designed 10+ Figma wireframes and prototypes for mobile and web, and improved usability by iterating with designers and developers.',
    },
    {
      kind: 'Experience', art: 'telecom', year: '2025', short: 'BSNL',
      title: 'Telecommunication and Data Networks Intern', place: 'BSNL', dates: 'Jul – Aug 2025',
      text: 'Analysed switching and transmission workflows on live systems, and documented data transmission and network management operations.',
    },
    {
      kind: 'Education', art: 'degree', year: '2027', short: 'Saveetha',
      title: 'B.E. Electronics and Communication Engineering', place: 'Saveetha Engineering College', dates: '2023 – 2027 (expected)',
    },
  ],
  projects: {
    title: 'Projects',
    lead: 'A radar tracker, a hackathon app and two courses. **Power them up.**',
    on: 'Power the board', off: 'Power down', hint: 'Pick a part',
    close: 'Close', back: 'Back to the board', next: 'Next part',
    // A part can also have "link: { label, href }", for a repository or demo.
    parts: [
      {
        art: 'radar', kind: 'Project', name: 'Object Detection using RADAR',
        text: 'A detection system in Python that reads live sensor data to find objects and track how they move.',
        points: ['Detection logic that identifies movement patterns, for more accurate monitoring', 'Data structures and algorithms for efficient real-time signal processing'],
        tools: ['Python', 'Data Structures and Algorithms', 'Embedded Systems'],
      },
      {
        art: 'app', kind: 'Project', name: 'Athelentiq', note: 'Smart India Hackathon',
        text: 'An application prototype built by a five-member team within a competitive timeline.',
        points: ['Led the UI/UX design and workflow planning', 'Presented the design reasoning, workflow and build approach to the evaluators'],
        tools: ['Figma', 'Application prototyping', 'Team collaboration tools'],
      },
      {
        art: 'network', kind: 'Course', name: 'CCNA: Introduction to Networks', note: 'Cisco Networking Academy',
        text: 'How networks are built, connected and addressed.',
        tools: ['Networking fundamentals', 'IP addressing'],
      },
      {
        art: 'iot', kind: 'Course', name: 'Introduction to IoT', note: 'NPTEL',
        text: 'What connected devices are, where they are used, and how they talk to each other.',
        tools: ['IoT concepts', 'Applications', 'Communication models'],
      },
    ],
  },
  skills: {
    title: 'Skills',
    lead: 'The tools that stay in range. Spin the orbit, or open a group.',
    portrait: 'Prem Kumar K',
    orbit: [
      { art: 'python', name: 'Python' }, { art: 'figma', name: 'Figma' }, { art: 'java', name: 'Java' }, { art: 'git', name: 'Git' },
      { art: 'c', name: 'C' }, { art: 'excel', name: 'MS Excel' }, { art: 'sql', name: 'SQL' }, { art: 'github', name: 'GitHub' },
    ],
    groups: [
      { name: 'Programming', items: ['Python', 'Java', 'C', 'SQL'] },
      { name: 'Core computer science', items: ['Data Structures and Algorithms', 'Computer networking', 'Real-time data processing'] },
      { name: 'Design', items: ['Figma', 'UI/UX design', 'Wireframing', 'Prototyping'] },
      { name: 'Tools', items: ['Git', 'GitHub', 'Version control', 'MS Excel'] },
      { name: 'Soft skills', items: ['Problem solving', 'Team collaboration', 'Communication', 'Adaptability', 'Time management'] },
    ],
  },
  focus: {
    title: 'Focus areas',
    lead: 'Four working instruments, one for each thing I do.',
    previous: 'Previous instrument', next: 'Next instrument',
    // In the order they sit on the wheel. "start" is the one shown first.
    start: 0,
    areas: [
      { art: 'radar', name: 'Real-Time Data Processing', text: 'Reading sensor data in Python as it arrives, to detect objects and track how they move.', hint: 'Touch the screen to place a target' },
      { art: 'scope', name: 'Software Engineering', text: 'Python, Java, C and SQL, on a foundation of data structures and algorithms.', hint: 'Move across the screen to change the code' },
      { art: 'network', name: 'Computer Networking', text: 'Switching and transmission at BSNL, network fundamentals and IP addressing.', hint: 'Pick a node to send it a packet' },
      { art: 'design', name: 'UI/UX Design', text: 'Wireframes and prototypes in Figma, improved with designers and developers.', hint: 'Slide between wireframe and prototype' },
    ],
  },
  contact: {
    title: 'Over to you',
    ask: 'Have a role, an internship or a project in mind?',
    reply: 'I’m listening.', typed: 'GO AHEAD!',
    slide: 'Slide to transmit', send: 'Send Prem an email', sent: 'Opening email',
    help: 'If your email app does not open, copy the address below.',
    or: 'OR',
    // Public details only.
    email: 'premkumark301205@gmail.com', subject: 'Hello Prem', copy: 'Copy', copied: 'Copied', copiedNote: 'Email address copied',
    more: ['You can also', 'find me', 'on these channels'],
    links: [
      { art: 'linkedin', name: 'LinkedIn', href: 'https://www.linkedin.com/in/prem-kumar-07aa6031b' },
      { art: 'github', name: 'GitHub', href: 'https://github.com/Premkumar-30' },
    ],
  },
  footer: { top: 'Back to top', place: 'Broadcasting from Chennai, India' },
} satisfies Content

export type Card = {
  kind: 'Experience' | 'Education'
  art: 'school' | 'design' | 'telecom' | 'degree'
  year: string
  short: string
  title: string
  place: string
  dates: string
  text?: string
}
export type Part = {
  art: 'radar' | 'app' | 'network' | 'iot'
  kind: 'Project' | 'Course'
  name: string
  note?: string
  text: string
  points?: string[]
  tools: string[]
  link?: { label: string; href: string }
}
export type Skill = { art: 'python' | 'java' | 'c' | 'sql' | 'git' | 'github' | 'figma' | 'excel'; name: string }
export type Area = { art: 'radar' | 'scope' | 'network' | 'design'; name: string; text: string; hint: string }
type Content = {
  skills: { orbit: Skill[]; [key: string]: unknown }; focus: { areas: Area[]; [key: string]: unknown }; experience: Card[]; projects: { parts: Part[]; [key: string]: unknown }; [key: string]: unknown }
