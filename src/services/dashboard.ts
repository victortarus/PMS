import { apiClient } from './api';

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  overdueProjects: number;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  totalTeamMembers: number;
  activeMembers: number;
  projectsThisMonth: number;
  tasksCompletedThisWeek: number;
  averageProjectDuration: number;
  onTimeDeliveryRate: number;
}

export interface DashboardProject {
  id: string;
  title: string;
  description: string;
  status: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
}

export interface DashboardTask {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  project_id: string;
  assignee_id: string | null;
  assignee: {
    email: string;
    firstName: string;
    lastName: string;
  } | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  feedback: Array<{
    id: string;
    message: string;
    senderId: string;
    receiverId: string;
    createdAt: string;
  }>;
}

export interface DashboardData {
  stats: DashboardStats;
  recentProjects: DashboardProject[];
  recentTasks: DashboardTask[];
}

export class DashboardService {
  async getDashboardData(): Promise<DashboardData> {
    return apiClient.get('/dashboard');
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const data = await this.getDashboardData();
    return data.stats;
  }
}

export const dashboardService = new DashboardService();