// types.ts

export interface Meta {
  has_next: boolean;
  has_prev: boolean;
  page: number;
  per_page: number;
  total_items: number;
  total_pages: number;
}

export interface Feedback {
  created_at: string;
  id: string;
  message: string;
  project_id: string;
  receiver_id: string;
  sender_id: string;
  task_id: string;
}

export interface Member {
  email: string;
  firstName: string;
  joinedAt: string;
  lastName: string;
  roleInProject: string;
}

export interface Assignee {
  email: string;
  firstName: string;
  lastName: string;
}

export interface TaskFeedback {
  createdAt: string;
  id: string;
  message: string;
  receiverId: string;
  senderId: string;
}

export interface Task {
  assignee: Assignee | null;
  assignee_id: string | null;
  created_at: string;
  description: string;
  due_date: string | null;
  feedback: TaskFeedback[];
  id: string;
  priority: string;
  project_id: string;
  status: string;
  title: string;
  updated_at: string;
}

export interface Project {
  assessments: any[]; // Assuming empty array, can be typed further if needed
  createdAt: string;
  description: string;
  endDate: string;
  feedback: Feedback[];
  grades: any[]; // Assuming empty array, can be typed further if needed
  id: string;
  projectNumber: string;
  members: Member[];
  ownerId: string;
  startDate: string;
  status: any;
  tasks: Task[];
  projectArea: string;
  title: string;
  updatedAt: string;
}

export interface ApiResponse {
  message: string;
  meta: Meta;
  projects: Project[];
}

export interface User {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  roles: string[];
  permissions: string[];
  createdAt: string;
}

export interface Role {
  id: number;
  name: string;
  description: string;
  permissions: string[];
}

export interface Permission {
  id: number;
  name: string;
  description: string;
}
