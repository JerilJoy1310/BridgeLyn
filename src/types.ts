import { LucideIcon } from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
}

export interface Feature {
  title: string;
  description: string;
  icon: LucideIcon;
}

export interface Testimonial {
  name: string;
  role: string;
  content: string;
  avatar: string;
}

export interface StudentApplication {
  name: string;
  college: string;
  degree: string;
  year: string;
  skills: string;
  tools: string;
  linkedin: string;
  github: string;
  portfolio: string;
  project1: string;
  project2: string;
  statement: string;
}
