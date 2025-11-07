// services/gradesService.ts
import { apiClient } from "./api";

// {
//     "grade": {
//         "comments": "Great teamwork and communication skills.",
//         "entered_at": "2025-09-21T05:43:57.185951",
//         "entered_by": {
//             "first_name": "System",
//             "id": "b3771630-cfe4-4cda-b167-84e6a9faebf0",
//             "last_name": "Administrator"
//         },
//         "grade": 85.0,
//         "id": "19774e45-f5ce-4b7c-9e23-16b2468c571b",
//         "project": {
//             "id": "1b697fb7-e2ec-42ac-b599-fdfc8f9309bd",
//             "name": "Test project members join"
//         },
//         "student": {
//             "first_name": "Samuel",
//             "id": "c23bbc96-4721-4eb9-91e7-bc4174fa105d",
//             "last_name": "Kago"
//         },
//         "updated_at": "2025-09-21T05:43:57.185951"
//     },
//     "message": "Grade created successfully"
// }
export interface Grade {
  id: string;
  grade: number;
  comments?: string;
  entered_at: string;
  updated_at: string;
  project: {
    id: string;
    name: string;
  };
  student: {
    id: string;
    first_name: string;
    last_name: string;
  };
  entered_by: {
    id: string;
    first_name: string;
    last_name: string;
  };
}

// Fetch all grades (optionally by project or student)
export const getGrades = async (params?: {
  project_id?: string;
  student_id?: string;
}): Promise<Grade[]> => {
  const queryParams = params
    ? `?${params.project_id ? `project_id=${params.project_id}` : ""}${
        params.student_id
          ? `${params.project_id ? "&" : ""}student_id=${params.student_id}`
          : ""
      }`
    : "";
  const res = await apiClient.get(`/grades${queryParams}`);
  return res;
};

// Fetch single grade
export const getGrade = async (id: string): Promise<Grade> => {
  const res = await apiClient.get(`/grades/${id}`);
  return res.data;
};

// Create grade
export const createGrade = async (grade: {
  project_id: string;
  student_id: string;
  grade: number;
  comments?: string;
}): Promise<Grade> => {
  const res = await apiClient.post("/grades", grade);
  return res.data;
};

// Update grade
export const updateGrade = async (
  id: string,
  grade: {
    grade?: number;
    comments?: string;
  }
): Promise<Grade> => {
  const res = await apiClient.put(`/grades/${id}`, grade);
  return res.data;
};

// Delete grade
export const deleteGrade = async (id: string): Promise<void> => {
  await apiClient.delete(`/grades/${id}`);
};
