import { apiClient } from "./api";
import { ApiResponse, Project, Task } from "../types";

export interface CreateProjectData {
  ownerId?: string; // User ID of the project owner
  title: string;
  projectNumber: string;
  description: string;
  startDate: string;
  endDate: string;
  status: "planning" | "in_progress" | "completed" | "archived";
  members?: string[]; // User IDs
}

export interface UpdateProjectData extends Partial<CreateProjectData> {
  id: string;
}

export interface CreateTaskData {
  title: string;
  description: string;
  projectId: string;
  assigneeId?: string;
  priority: "low" | "medium" | "high";
  status: "todo" | "doing" | "done";
  dueDate?: string;
}

export interface UpdateTaskData extends Partial<CreateTaskData> {
  id: string;
}

export interface ProjectFilters {
  page?: number;
  per_page?: number;
  search?: string;
  status?: "all" | "planning" | "in_progress" | "completed" | "archived";
  owner_id?: string;
  member_id?: string;
  date_from?: string;
  date_to?: string;
  sort_by?: "created_at" | "title" | "start_date" | "end_date" | "status";
  sort_order?: "asc" | "desc";
}

export interface TaskFilters {
  page?: number;
  per_page?: number;
  search?: string;
  project_id?: string;
  assignee_id?: string;
  status?: "all" | "todo" | "doing" | "done";
  priority?: "all" | "low" | "medium" | "high";
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: "created_at" | "title" | "due_date" | "priority" | "status";
  sort_order?: "asc" | "desc";
}

export class ProjectsService {
  async getAllProjects(
    filters: ProjectFilters = {}
  ): Promise<{ data: Project[]; pagination: any }> {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, value.toString());
      }
    });

    const queryString = params.toString();
    const endpoint = queryString
      ? `/projects/all?${queryString}`
      : "/projects/all";

    const response = await apiClient.get(endpoint);
    return {
      data: response.projects,
      pagination: response.meta,
    };
  }
  // Project CRUD operations
  async getProjects(
    filters: ProjectFilters = {}
  ): Promise<{ data: Project[]; pagination: any }> {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, value.toString());
      }
    });

    const queryString = params.toString();
    const endpoint = queryString ? `/projects?${queryString}` : "/projects";

    const response = await apiClient.get(endpoint);
    return {
      data: response.projects,
      pagination: response.meta,
    };
  }

  async getProject(id: string): Promise<Project> {
    return apiClient.get(`/projects/${id}`);
  }

  async createProject(data: CreateProjectData): Promise<Project> {
    const response = await apiClient.post("/projects", data);
    return response.project;
  }

  async updateProject(data: UpdateProjectData): Promise<Project> {
    const { id, ...updateData } = data;
    return apiClient.put(`/projects/${id}`, updateData);
  }

  async deleteProject(id: string): Promise<void> {
    return apiClient.delete(`/projects/${id}`);
  }

  // Project members management
  async addProjectMember(
    projectId: string,
    userId: string,
    role: string
  ): Promise<void> {
    return apiClient.post(`/projects/member/join`, { projectId, userId, role });
  }

  

  async removeProjectMember(projectId: string, userId: string): Promise<void> {
    return apiClient.delete(`/projects/${projectId}/members/${userId}`);
  }

  async updateProjectMemberRole(
    projectId: string,
    userId: string,
    role: string
  ): Promise<void> {
    return apiClient.put(`/projects/${projectId}/members/${userId}`, { role });
  }

  // Task management
  async getTasks(
    filters: TaskFilters = {}
  ): Promise<{ data: Task[]; pagination: any }> {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, value.toString());
      }
    });

    const queryString = params.toString();
    const endpoint = queryString ? `/tasks?${queryString}` : "/tasks";

    const response = await apiClient.get(endpoint);
    return {
      data: response.tasks,
      pagination: response.meta,
    };
  }

  async getTask(id: string): Promise<Task> {
    return apiClient.get(`/tasks/${id}`);
  }

  async createTask(data: CreateTaskData): Promise<Task> {
    return apiClient.post("/tasks", data);
  }

  async updateTask(data: UpdateTaskData): Promise<Task> {
    const { id, ...updateData } = data;
    return apiClient.put(`/tasks/${id}`, updateData);
  }

  async deleteTask(id: string): Promise<void> {
    return apiClient.delete(`/tasks/${id}`);
  }

  // Project statistics and analytics
  async getProjectStats(projectId?: string): Promise<{
    totalProjects: number;
    activeProjects: number;
    completedProjects: number;
    totalTasks: number;
    completedTasks: number;
    overdueTasks: number;
    projectsByStatus: Record<string, number>;
    tasksByPriority: Record<string, number>;
    recentActivity: Array<{ date: string; projects: number; tasks: number }>;
  }> {
    const endpoint = projectId
      ? `/projects/${projectId}/stats`
      : "/projects/stats";
    return apiClient.get(endpoint);
  }

  // Project timeline and activity
  async getProjectTimeline(projectId: string): Promise<{
    events: Array<{
      id: string;
      type:
        | "project_created"
        | "project_updated"
        | "task_created"
        | "task_updated"
        | "member_added"
        | "member_removed";
      description: string;
      userId: string;
      userName: string;
      createdAt: string;
      metadata: any;
    }>;
  }> {
    return apiClient.get(`/projects/${projectId}/timeline`);
  }

  // Bulk operations
  async bulkUpdateProjects(
    updates: Array<{ id: string; status?: string; priority?: string }>
  ): Promise<void> {
    return apiClient.post("/projects/bulk-update", { updates });
  }

  async bulkDeleteProjects(projectIds: string[]): Promise<void> {
    return apiClient.post("/projects/bulk-delete", { projectIds });
  }

  // Export functionality
  async exportProjects(filters: ProjectFilters = {}): Promise<void> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, value.toString());
      }
    });

    const queryString = params.toString();
    const endpoint = queryString
      ? `/projects/export?${queryString}`
      : "/projects/export";

    return apiClient.get(endpoint);
  }

  // Search and filtering helpers
  async searchProjects(query: string, limit: number = 20): Promise<Project[]> {
    if (!query || query.length < 2) {
      return [];
    }

    const response = await apiClient.get(
      `/projects/search?q=${encodeURIComponent(query)}&limit=${limit}`
    );
    return response.projects;
  }

  async getProjectsByUser(userId: string): Promise<Project[]> {
    const response = await apiClient.get(`/projects/user/${userId}`);
    return response.projects;
  }

  async getOverdueProjects(): Promise<Project[]> {
    const response = await apiClient.get("/projects/overdue");
    return response.projects;
  }

  // Dashboard data
  async getDashboardData(): Promise<{
    recentProjects: Project[];
    upcomingDeadlines: Project[];
    myTasks: Task[];
    projectProgress: Array<{
      projectId: string;
      title: string;
      progress: number;
    }>;
    activityFeed: Array<{
      type: string;
      description: string;
      createdAt: string;
    }>;
  }> {
    return apiClient.get("/projects/dashboard");
  }
}

export const projectsService = new ProjectsService();

// Legacy function for backward compatibility
export const getProjects = async (): Promise<ApiResponse> => {
  const response = await projectsService.getProjects();
  return {
    message: "Projects retrieved successfully",
    meta: response.pagination,
    projects: response.data,
  };
};
