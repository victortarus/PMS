// src/services/feedbackService.ts
import { apiClient } from "./api";

export interface Project {
  id: string;
  title: string;
}

export interface Sender {
  id: string;
  first_name: string;
  last_name: string;
}

export interface Receiver {
  id: string;
  first_name: string;
  last_name: string;
}

export interface Feedback {
  id: string;
  project_id: string;
  project: Project;
  task_id?: string | null;
  sender_id: string;
  receiver_id: string;
  sender: Sender;
  receiver: Receiver;
  message: string;
  created_at: string;
}

const API_BASE = "/feedback";

/**
 * Get feedback (optionally filter by project_id or task_id)
 */
export const getFeedbacks = async (): Promise<Feedback[]> => {
  const res = await apiClient.get(`${API_BASE}`);
  return res.feedback as Feedback[];
};

/**
 * Create feedback
 */
export const createFeedback = async (payload: {
  project_id: string;
  task_id?: string;
  sender_id: string;
  receiver_id: string;
  message: string;
}): Promise<Feedback> => {
  const res = await apiClient.post(API_BASE, payload);
  return res.data.feedback as Feedback;
};

/**
 * Update feedback
 */
export const updateFeedback = async (
  id: string,
  payload: Partial<Omit<Feedback, "id" | "created_at">>
): Promise<Feedback> => {
  const res = await apiClient.put(`${API_BASE}/${id}`, payload);
  return res.data.feedback as Feedback;
};

/**
 * Delete feedback
 */
export const deleteFeedback = async (id: string): Promise<void> => {
  await apiClient.delete(`${API_BASE}/${id}`);
};
