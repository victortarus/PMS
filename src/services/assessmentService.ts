import { apiClient } from "./api";

export interface Evaluatee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

export interface Evaluator {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

export interface Assessment {
  id: string;
  project_id: string;
  type: "peer" | "self" | "instructor";
  evaluator_id: string;
  evaluatee_id?: string | null;
  evaluator: Evaluator;
  evaluatee: Evaluatee;
  comments?: string | null;
  created_at: string;
  updated_at: string;
}

// ✅ this matches the Flask POST payload
export interface CreateAssessmentData {
  project_id: string;
  evaluator_id: string;
  evaluatee_id?: string;
  type?: "peer" | "self" | "instructor" | "";
  comments?: string;
}

export interface AssessmentFilters {
  page?: number;
  per_page?: number;
  search?: string;
  project_id?: string;
  type?: string;
  created_by?: string;
  sort_by?: "created_at" | "title" | "due_date" | "total_marks";
  sort_order?: "asc" | "desc";
}

export interface UpdateAssessmentData extends Partial<CreateAssessmentData> {
  id: string;
}

export class AssessmentService {
  async getAssessments(
    filters: AssessmentFilters = {}
  ): Promise<{ data: Assessment[]; pagination: any }> {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, value.toString());
      }
    });

    const queryString = params.toString();
    const endpoint = queryString ? `/assessment?${queryString}` : "/assessment";

    const response = await apiClient.get(endpoint);
    return {
      data: response.assessments || response.data || response,
      pagination: response.pagination || response.meta,
    };
  }

  async getAssessment(id: string): Promise<Assessment> {
    const response = await apiClient.get(`/assessment/${id}`);
    return response.assessment || response.data || response;
  }

  // ✅ fixed to match backend
  async createAssessment(data: CreateAssessmentData): Promise<Assessment> {
    const response = await apiClient.post("/assessment", data);
    return response.assessment || response.data || response;
  }

  async updateAssessment(data: UpdateAssessmentData): Promise<Assessment> {
    const { id, ...updateData } = data;
    const response = await apiClient.put(`/assessment/${id}`, updateData);
    return response.assessment || response.data || response;
  }

  async deleteAssessment(id: string): Promise<void> {
    return apiClient.delete(`/assessment/${id}`);
  }
  async getAssessmentStats(
    projectId: string
  ): Promise<{ average_score: number; total_assessments: number }> {
    const response = await apiClient.get(
      `/assessment/stats?project_id=${projectId}`
    );
    return response as { average_score: number; total_assessments: number };
  }

  async getProjects(): Promise<{ id: string; title: string }[]> {
    const response = await apiClient.get("/projects/all");
    return response.projects || response.data || response;
  }
}
