import { 
  Users, 
  ShieldCheck, 
  Activity, 
  Target, 
  GraduationCap, 
  Briefcase, 
  Building2,
  CheckCircle2,
  ArrowRight,
  Github,
  Linkedin,
  Globe,
  Lock,
  Code,
  Terminal,
  Palette,
  Database,
  Cpu,
  Settings,
  Wallet,
  Compass,
  Shield,
  Award,
  XCircle,
  Newspaper,
  UserCheck,
  Info,
  FileSearch,
  Zap,
  LifeBuoy
} from 'lucide-react';
import { Feature } from './types';

export const NAV_ITEMS = [
  { label: 'Problem', href: '#problem' },
  { label: 'Solution', href: '#solution' },
  { label: 'Eligibility', href: '#eligibility' },
  { label: 'Assessments', href: '#assessments' },
  { label: 'Newsroom', href: '#newsroom' },
  { label: 'Mentors', href: '#mentors' },
  { label: 'Community', href: '#community' },
  { label: 'Jobs', href: '#jobs' },
  { label: 'Resume Checker', href: '#resume-checker' },
  { label: 'How it Works', href: '#how-it-works' },
  { label: 'For You', href: '#audience' },
  { label: 'Apply', href: '#apply' },
  { label: 'About', href: '#about' },
  { label: 'Support', href: '#support' },
  { label: 'Disclaimer', href: '#disclaimer' },
];

export const FEATURES: Feature[] = [
  {
    title: 'Curated Access',
    description: 'Not open networking. We hand-pick every connection to ensure quality and relevance.',
    icon: Target,
  },
  {
    title: 'Project-First Visibility',
    description: 'Showcase what you have built. Your work speaks louder than your resume.',
    icon: Activity,
  },
  {
    title: 'No Spam',
    description: 'Structured connections mean no random cold messages. Every interaction is intentional.',
    icon: ShieldCheck,
  },
  {
    title: 'Trusted Ecosystem',
    description: 'A verified community of high-potential talent and industry leaders.',
    icon: Users,
  },
];

export const AUDIENCE = [
  {
    title: 'Students',
    icon: GraduationCap,
    items: [
      'Show what you’ve built.',
      'Get seen for your work.',
      'Access people who matter.',
    ],
    color: 'text-blue-400',
    bg: 'bg-blue-400/10',
  },
  {
    title: 'Professionals',
    icon: Briefcase,
    items: [
      'Mentor without overload.',
      'Discover real talent.',
      'Engage on your terms.',
    ],
    color: 'text-white',
    bg: 'bg-white/10',
  },
  {
    title: 'Companies',
    icon: Building2,
    items: [
      'Access curated talent.',
      'Identify skills early.',
      'Hire beyond resumes.',
    ],
    color: 'text-zinc-400',
    bg: 'bg-zinc-400/10',
  },
];

export const PERSONAS = [
  { id: 'dev', title: 'Developers', icon: 'Code', description: 'Building the future with code.' },
  { id: 'sde', title: 'SDE', icon: 'Terminal', description: 'Software Development Engineers at scale.' },
  { id: 'design', title: 'UI/UX Designers', icon: 'Palette', description: 'Crafting intuitive digital experiences.' },
  { id: 'mgmt', title: 'BBA Management', icon: 'Briefcase', description: 'Leading teams and business strategy.' },
  { id: 'data', title: 'Data Scientists', icon: 'Database', description: 'Turning data into actionable insights.' },
  { id: 'pm', title: 'Product Managers', icon: 'Target', description: 'Bridging business, tech, and design.' }
];

export const NAV_STRUCTURE = {
  Explore: [
    { label: 'Problem', href: '#problem', icon: 'XCircle', desc: 'The issues with today’s networking.' },
    { label: 'Solution', href: '#solution', icon: 'CheckCircle2', desc: 'How Bridgelyn bridges the gap.' },
    { label: 'Newsroom', href: '#newsroom', icon: 'Newspaper', desc: 'Live success stories and updates.' },
    { label: 'Fireside Chat', href: '#fireside-chat', icon: 'Flame', desc: 'Authentic conversations with industry leaders.' },
    { label: 'Community', href: '#community', icon: 'Users', desc: 'Join our WhatsApp & Telegram groups.' },
    { label: 'Mentors', href: '#mentors', icon: 'UserCheck', desc: 'Connect with industry experts.' },
    { label: 'About', href: '#about', icon: 'Info', desc: 'Learn about the vision and creator.' },
  ],
  Assessments: [
    { label: 'Eligibility', href: '#eligibility', icon: 'ShieldCheck', desc: 'Check if you qualify for the network.' },
    { label: 'Assessments', href: '#assessments', icon: 'Activity', desc: 'Psychometric & behavioral tests.' },
    { label: 'Resume Checker', href: '#resume-checker', icon: 'FileSearch', desc: 'ATS-based resume optimization.' },
  ],
  Career: [
    { label: 'Jobs', href: '#jobs', icon: 'Briefcase', desc: 'Curated job feeds for top talent.' },
    { label: 'How It Works', href: '#how-it-works', icon: 'Zap', desc: 'The 3-stage connection process.' },
    { label: 'For You', href: '#audience', icon: 'Target', desc: 'Tailored paths for every persona.' },
    { label: 'Well-being', href: '#well-being', icon: 'Heart', desc: 'Emotional support and mental strength.' },
    { label: 'Apply', href: '#apply', icon: 'Send', desc: 'Join the exclusive Bridgelyn ecosystem.' },
    { label: 'Support', href: '#support', icon: 'LifeBuoy', desc: 'Get guidance and direct mentorship.' },
  ]
};

export const ASSESSMENT_MODELS = [
  { 
    id: 'ocean', 
    name: 'Big Five (OCEAN)', 
    desc: 'Openness, Conscientiousness, Extraversion, Agreeableness, Neuroticism.',
    icon: 'Compass'
  },
  { 
    id: 'mbti', 
    name: 'MBTI Assessment', 
    desc: '16 personality types based on Jungian theory.',
    icon: 'Users'
  },
  { 
    id: 'hexaco', 
    name: 'HEXACO Model', 
    desc: 'Six dimensions of personality including Honesty-Humility.',
    icon: 'Shield'
  },
  { 
    id: 'hogan', 
    name: 'Hogan Assessments', 
    desc: 'The corporate gold standard for leadership potential.',
    icon: 'Award'
  }
];

export const MENTOR_CATEGORIES = [
  { id: 'product', title: 'Product Based', icon: 'Cpu', companies: ['Google', 'Meta', 'Apple', 'Microsoft', 'Amazon'] },
  { id: 'service', title: 'Service Based', icon: 'Settings', companies: ['TCS', 'Infosys', 'Accenture', 'Wipro', 'HCL'] },
  { id: 'fintech', title: 'FinTech', icon: 'Wallet', companies: ['JP Morgan Chase', 'Goldman Sachs', 'Commonwealth Bank of Australia', 'Razorpay', 'Stripe'] },
  { id: 'edtech', title: 'EdTech', icon: 'GraduationCap', companies: ['CareerTiQ', 'Unacademy', 'Coursera', 'Udemy', 'Khan Academy'] }
];

export const SUCCESS_STORIES = [
  {
    id: 1,
    title: "IIT Madras Grad's 'BhashaAI' wins Global Innovation Award 2026",
    author: "Sarthak Gupta",
    field: "Artificial Intelligence",
    content: "Sarthak developed a localized LLM framework supporting 22 Indian languages with 95% accuracy, now adopted by several state governments.",
    image: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=1000",
    fullStory: "A graduate of IIT Madras, Sarthak Gupta dedicated his final year project to solving the digital language barrier in India. His project, BhashaAI, outshone entries from 50 countries to win the Global Innovation Award 2026. The model uses a unique architecture optimized for low-resource languages, making AI accessible to millions of non-English speakers across rural India."
  },
  {
    id: 2,
    title: "Manipal Team's 'Surya-Sat' Successfully Deployed by ISRO",
    author: "Ananya Sharma",
    field: "Space Tech",
    content: "Ananya led a team of 40 students to build India's most advanced student-made cubesat, focused on real-time climate monitoring.",
    image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=1000",
    fullStory: "Surya-Sat, a project born in the labs of MIT Manipal, was successfully launched into orbit last month. Under Ananya's leadership, the team developed a high-resolution imaging system that provides real-time data on crop health to farmers. This achievement marks a new era for student contribution to India's space program."
  },
  {
    id: 3,
    title: "Bridgelyn Community Celebrates 50+ GSoC 2026 Selections",
    author: "Karthik R.",
    field: "Open Source",
    content: "A record-breaking 52 students from the Bridgelyn ecosystem were selected for Google Summer of Code (GSoC) 2026.",
    image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&q=80&w=1000",
    fullStory: "Bridgelyn's commitment to building real-world projects paid off this season. From specialized mentorship to peer review sessions, the community supported dozens of students in their open-source journey. Karthik, one of the selected students, will be working with the Linux Foundation on enhancing kernel security modules."
  },
  {
    id: 4,
    title: "FinTech Breakthrough: AI-Driven Micro-Credit for Artisans",
    author: "Tanvi Mohanty",
    field: "FinTech",
    content: "Tanvi's app 'Karigar' secured $1M in seed funding after helping 5,000+ local artisans access formal credit without collateral.",
    image: "https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&q=80&w=1000",
    fullStory: "While still a final year student, Tanvi Mohanty developed 'Karigar', a platform that uses alternative data points like community trust and historical trade to provide credit scores for rural artisans. Her vision has transformed lives in Odisha, allowing craftsmen to scale their businesses through fair and transparent micro-loans."
  }
];

export const MOCK_JOBS = [
  {
    title: "AI Ethics Specialist (Graduate Role)",
    company: "Google India",
    location: "Bangalore, India",
    experience: "0-1 Years",
    description: "Shape the future of responsible AI. Work on bias detection, fairness algorithms, and safety guardrails for multilingual LLMs. Looking for strong ethics-focused engineers.",
    link: "https://careers.google.com/"
  },
  {
    title: "L3 Software Development Engineer",
    company: "Meta",
    location: "Hyderabad, India",
    experience: "Fresher/New Grad",
    description: "Join our core infrastructure team building the next generation of social connectivity. Focus on low-latency data streaming and global-scale distributed systems.",
    link: "https://www.metacareers.com/"
  },
  {
    title: "Quantum Computing Intern",
    company: "TCS Research",
    location: "Mumbai, India",
    experience: "Final Year Student",
    description: "Explore the frontiers of quantum algorithms. You will work alongside PhD researchers on real-world optimization problems using noisy intermediate-scale quantum (NISQ) devices.",
    link: "https://www.tcs.com/careers"
  }
];

export const MOCK_EVENTS = [
  {
    id: '1',
    name: 'India Tech Summit 2026',
    date: 'August 15, 2026',
    location: 'Bangalore / Virtual',
    organizer: 'MeitY & Industry Partners',
    description: 'The largest gathering of tech talent in India, focusing on the $1 Trillion Digital Economy vision and deep-tech innovation.',
    link: 'https://indiatechsummit2026.gov.in',
    banner: 'https://images.unsplash.com/photo-1540575861501-7ce0e220bed1?auto=format&fit=crop&q=80&w=2070'
  },
  {
    id: '2',
    name: 'Web3 & AI Convergence 2026',
    date: 'Sept 10-12, 2026',
    location: 'Hyderabad, India',
    organizer: 'Bridgelyn Labs',
    description: 'Exploring the intersection of decentralized identity and generative AI. Exclusive access for Bridgelyn verified members.',
    link: 'https://bridgelyn.com/events/convergence',
    banner: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&q=80&w=2070'
  }
];
