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
    title: "UPSC AIR 1: Journey from IIT Kanpur to Civil Services",
    author: "Aditya Srivastava",
    field: "Civil Services",
    content: "Aditya Srivastava, an IIT Kanpur alumnus, topped the UPSC Civil Services Examination 2023. His journey is an inspiration for engineers aiming for administrative roles.",
    image: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=1000",
    fullStory: "Aditya Srivastava, a graduate from IIT Kanpur, secured the top rank in the UPSC Civil Services Examination 2023. He chose Electrical Engineering as his optional subject. Aditya's success highlights the importance of consistent preparation and a strong foundation in one's core subjects. He previously worked at Goldman Sachs before dedicating himself fully to the UPSC journey."
  },
  {
    id: 2,
    title: "From NIT to Google SDE: A Story of Persistence",
    author: "Abhishek Kumar",
    field: "Software Engineering",
    content: "Abhishek Kumar, a student from NIT, secured a placement at Google India with a record-breaking package in 2024.",
    image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&q=80&w=1000",
    fullStory: "Abhishek Kumar, a Computer Science student from NIT, focused heavily on Data Structures and Algorithms from his second year. He participated in numerous competitive programming contests and contributed to open-source projects. His dedication paid off when he cleared multiple rounds of interviews at Google, securing a Software Development Engineer role with a package exceeding 50 LPA."
  },
  {
    id: 3,
    title: "Cracking SBI PO 2024: The Power of Strategy",
    author: "Priyanka Das",
    field: "Banking & Finance",
    content: "Priyanka Das cleared the SBI PO 2024 exam, one of the most competitive banking exams in India, through disciplined self-study and mock tests.",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=1000",
    fullStory: "Priyanka Das, a commerce graduate, aimed for a career in the banking sector. She developed a strict 8-hour study schedule, focusing on quantitative aptitude, reasoning, and general awareness. By solving over 100 mock tests and analyzing her mistakes, she managed to clear the SBI PO 2024 exam in her first attempt, securing a position in one of India's largest public sector banks."
  },
  {
    id: 4,
    title: "FinTech Innovation: Building for Digital India",
    author: "Rohan Mehta",
    field: "FinTech",
    content: "Rohan Mehta, a young developer, created a micro-payment solution that is now being used by thousands of small vendors across India.",
    image: "https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&q=80&w=1000",
    fullStory: "Rohan Mehta, a 22-year-old developer, identified a gap in the digital payment ecosystem for small-scale vendors. He developed a lightweight, secure micro-payment gateway that integrates seamlessly with existing UPI systems. His innovation has empowered local businesses to accept digital payments without high transaction fees, contributing significantly to the Digital India initiative."
  }
];

export const MOCK_JOBS = [
  {
    title: "Graduate Engineer Trainee",
    company: "Tech Mahindra",
    location: "Pune, India",
    experience: "Fresher",
    description: "Join our next-gen developer program focusing on cloud architecture and full-stack development. Looking for curious minds with strong foundations in Java or Python.",
    link: "https://www.techmahindra.com/en-in/careers/"
  },
  {
    title: "Junior Software Engineer",
    company: "ZOHO Corporation",
    location: "Chennai, India",
    experience: "0-1 Years",
    description: "Building scalable enterprise applications. Strong problem-solving skills and passion for clean code required. Exposure to web technologies is a plus.",
    link: "https://www.zoho.com/careers/"
  },
  {
    title: "Associate Product Analyst",
    company: "Paytm",
    location: "Noida, India",
    experience: "Fresher",
    description: "Help us shape the future of digital payments. Analyze user behavior, conduct market research, and work closely with product and engineering teams.",
    link: "https://paytm.com/careers"
  }
];

export const MOCK_EVENTS = [
  {
    id: '1',
    name: 'Google I/O 2024',
    date: 'May 14, 2024',
    location: 'Mountain View, CA',
    organizer: 'Google',
    description: 'The year\'s most anticipated technical summit focusing on AI, Cloud, and the future of Computing.',
    link: 'https://io.google/2024/',
    banner: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&q=80&w=2070'
  },
  {
    id: 'ind-1',
    name: 'NASSCOM Technology & Leadership Forum',
    date: 'Feb 20-22, 2025',
    location: 'Mumbai, India',
    organizer: 'NASSCOM',
    description: 'Asia\'s largest tech leadership forum bringing together global executives, tech entrepreneurs, and policy makers.',
    link: 'https://nasscom.in/ntlf2025',
    banner: 'https://images.unsplash.com/photo-1475721027187-402474426028?auto=format&fit=crop&q=80&w=2070'
  }
];
