import { apiClient } from "./api";

export interface Notification {
  id: string;
  user_id: string;
  type: "task_update" | "comment" | "deadline" | "grade";
  message: string;
  related_id?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationResponse {
  message: string;
  notifications: Notification[];
  page: number;
  pages: number;
  per_page: number;
  total: number;
}

const API_BASE = "/notifications";

/**
 * Get notifications for a user (with pagination metadata)
 */
export const getNotifications = async (
  userId: string,
  perPage = 10,
  page = 1
): Promise<NotificationResponse> => {
  const res = await apiClient.get(
    `${API_BASE}?user_id=${userId}&per_page=${perPage}&page=${page}`
  );
  return res as NotificationResponse;
};

/**
 * Mark a notification as read
 */
export const markAsRead = async (id: string): Promise<Notification> => {
  const res = await apiClient.put(`${API_BASE}/${id}`, { is_read: true });
  return res.data.notification as Notification;
};

/**
 * Create a new notification
 */
export const createNotification = async (payload: {
  user_id: string;
  type: "task_update" | "comment" | "deadline" | "grade";
  message: string;
  related_id?: string;
}): Promise<Notification> => {
  const res = await apiClient.post(API_BASE, payload);
  return res.data as Notification;
};
