export interface User {
  id: string;
  name: string;
  nim?: string;
  email: string;
  username: string;
  role: 'admin' | 'academic';
  createdAt: string;
  updatedAt: string;
}

export interface Letter {
  id: string;
  title: string;
  hash: string;
  fileName: string;
  status: 'active' | 'inactive';
  isApproved: boolean;
  userId: string;
  user: User;
  createdAt: string;
  updatedAt: string;
}

export interface Verification {
  id: string;
  letterId: string;
  verifierId: string;
  result: 'valid' | 'invalid';
  verifiedAt: string;
  txId?: string;
  letter: Letter;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    name: string;
    role: string;
  };
}

export interface GenerateLetterRequest {
  title: string;
  patientId: string;
}

export interface VerifyLetterRequest {
  letterId: string;
  hash: string;
  txId: string;
}