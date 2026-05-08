export interface Mentor {
  id: string;
  name: string;
  title: string;
  description: string;
  image: string;
  linkedin?: string;
  company?: string;
  skills?: string[];
  order?: number;
  isFromUser?: boolean;
  createdAt?: any;
}

export interface UserData {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  role: string | null;
  status: 'online' | 'offline';
  lastActive: any;
  createdAt: any;
  isAuthorized?: boolean;
  applicationSubmitted?: boolean;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
}

export interface Feature {
  title: string;
  description: string;
  icon: any;
}
