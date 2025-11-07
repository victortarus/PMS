import { apiClient } from "./api";

export interface ProjectMember {
  email: string;
  firstName: string;
  joinedAt: string;
  lastName: string;
  roleInProject: string;
  id?: string;
  userId?: string;
}

export interface ProjectTask {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  project_id: string;
  assignee?: string | null;
  assignee_id?: string | null;
  created_at: string;
  updated_at: string;
  due_date?: string | null;
  feedback: any[];
}

export interface Project {
  id: string;
  title: string;
  description: string;
  status: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
  members: ProjectMember[];
  tasks: ProjectTask[];
  assessments: any[];
  feedback: any[];
  grades: any[];
}

export interface ProjectsResponse {
  message: string;
  meta: {
    has_next: boolean;
    has_prev: boolean;
    page: number;
    per_page: number;
    total_items: number;
    total_pages: number;
  };
  projects: Project[];
}

export interface JoinProjectRequest {
  projectId: string;
  userId: string;
  roleInProject?: string;
}

export interface JoinProjectResult {
  projectId: string;
  status: "joined" | "already_member";
  message: string;
  member?: ProjectMember;
}

export interface JoinProjectResponse {
  results: JoinProjectResult[];
  summary: {
    total_projects: number;
    successful_joins: number;
    already_members: number;
    errors: number;
  };
  errors?: Array<{
    projectId: string;
    error: string;
  }>;
}

class SetupService {
  async getProjects(
    page: number = 1,
    perPage: number = 10
  ): Promise<ProjectsResponse> {
    const { data } = await apiClient.get(
      `/projects?page=${page}&per_page=${perPage}`
    );
    // Log response for debugging
    console.log("Raw API response in getProjects:", data);
    // Validate response structure
    if (!data || typeof data !== "object") {
      throw new Error(
        "Invalid projects response: Response is empty or not an object"
      );
    }
    if (!Array.isArray(data.projects)) {
      throw new Error(
        "Invalid projects response: Projects field is not an array"
      );
    }
    if (!data.meta || typeof data.meta !== "object") {
      throw new Error(
        "Invalid projects response: Meta field is missing or invalid"
      );
    }
    return data as ProjectsResponse;
  }

  async getAllProjects(perPage: number = 100): Promise<Project[]> {
    try {
      const firstPage = await this.getProjects(1, perPage);
      let allProjects = [...firstPage.projects];

      if (firstPage.meta.has_next) {
        const totalPages = firstPage.meta.total_pages;
        const promises = [];
        for (let page = 2; page <= totalPages; page++) {
          promises.push(this.getProjects(page, perPage));
        }
        const additionalPages = await Promise.all(promises);
        additionalPages.forEach((p) => {
          allProjects = [...allProjects, ...p.projects];
        });
      }
      return allProjects;
    } catch (err) {
      console.error("Error fetching all projects:", err);
      throw new Error("Failed to fetch all projects");
    }
  }

  async joinProjects(
    projectId: string,
    userId: string,
    roleInProject: string
  ): Promise<JoinProjectResponse> {
    const payload: JoinProjectRequest = { projectId, userId, roleInProject };
    const { data } = await apiClient.post("/projects/assign", payload);
    return data as JoinProjectResponse;
  }

  async joinProject(
    projectId: string,
    userId: string,
    roleInProject: string = "member"
  ): Promise<JoinProjectResponse> {
    return this.joinProjects([projectId], userId, roleInProject);
  }

  async getProjectById(projectId: string): Promise<Project> {
    const { data } = await apiClient.get(`/projects/${projectId}`);
    if (!data || (!data.project && !data.id)) {
      throw new Error("Invalid project data received");
    }
    return (data.project || data) as Project;
  }

  async checkMembership(
    projectIds: string[],
    userId: string
  ): Promise<Record<string, boolean>> {
    const results = [];
    for (const projectId of projectIds) {
      try {
        const project = await this.getProjectById(projectId);
        // Check userId or email as fallback
        const isMember = project.members.some(
          (m) =>
            (m.userId && m.userId === userId) || (m.email && m.email === userId)
        );
        results.push({ [projectId]: isMember });
        // Simple throttle: wait 100ms between requests
        await new Promise((resolve) => setTimeout(resolve, 100));
      } catch {
        results.push({ [projectId]: false });
      }
    }
    return results.reduce((acc, r) => ({ ...acc, ...r }), {});
  }
}

export const setupService = new SetupService();

export const formatProjectsForStepper = (projects: Project[]) =>
  projects.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    status: p.status,
    startDate: p.startDate,
    endDate: p.endDate,
    memberCount: p.members.length,
    isActive: p.status === "active" || p.status === "planning",
  }));

export const getProjectStatusColor = (() => {
  const cache = new Map<string, string>();
  return (status: string) => {
    if (cache.has(status)) return cache.get(status)!;
    const color = (() => {
      switch (status.toLowerCase()) {
        case "active":
          return "bg-gradient-to-br from-green-500 to-green-600";
        case "planning":
          return "bg-gradient-to-br from-blue-500 to-blue-600";
        case "completed":
          return "bg-gradient-to-br from-gray-500 to-gray-600";
        case "on-hold":
          return "bg-gradient-to-br from-orange-500 to-orange-600";
        case "in_progress":
          return "bg-gradient-to-br from-purple-500 to-purple-600";
        default:
          return "bg-gradient-to-br from-blue-400 to-blue-500";
      }
    })();
    cache.set(status, color);
    return color;
  };
})();
