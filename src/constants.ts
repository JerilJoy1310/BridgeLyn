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
  Lock
} from 'lucide-react';
import { Feature } from './types';

export const NAV_ITEMS = [
  { label: 'Problem', href: '#problem' },
  { label: 'Solution', href: '#solution' },
  { label: 'Eligibility', href: '#eligibility' },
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
    color: 'text-cyan-400',
    bg: 'bg-cyan-400/10',
  },
  {
    title: 'Professionals',
    icon: Briefcase,
    items: [
      'Mentor without overload.',
      'Discover real talent.',
      'Engage on your terms.',
    ],
    color: 'text-blue-400',
    bg: 'bg-blue-400/10',
  },
  {
    title: 'Companies',
    icon: Building2,
    items: [
      'Access curated talent.',
      'Identify skills early.',
      'Hire beyond resumes.',
    ],
    color: 'text-indigo-400',
    bg: 'bg-indigo-400/10',
  },
];
