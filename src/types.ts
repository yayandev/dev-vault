import { Timestamp } from 'firebase/firestore';

export interface Credential {
  id?: string;
  title: string;
  category: string;
  usernameEnc: string;
  passwordEnc: string;
  hostIpEnc: string;
  notesEnc: string;
  userId: string;
  createdAt: Timestamp | any;
  updatedAt: Timestamp | any;
}

export type CategoryType = 
  | 'SSH Key'
  | 'API Token'
  | 'Database Password'
  | 'Server Login'
  | 'Web Service'
  | 'Cloud Provider'
  | 'Other';

export const CATEGORIES: CategoryType[] = [
  'SSH Key',
  'API Token',
  'Database Password',
  'Server Login',
  'Web Service',
  'Cloud Provider',
  'Other'
];
