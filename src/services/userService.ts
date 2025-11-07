import { apiClient } from "./api";
import { getProjects } from "./projects";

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

export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  roles: string[];
  permissions: string[];
  createdAt: string;
}

export interface CreateUserData {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  roles?: string[];
}

export interface UpdateUserData {
  id: string;
  username?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  isActive?: boolean;
  roles?: string[];
}

export interface UserFilters {
  page?: number;
  per_page?: number;
  search?: string;
  role?: string;
  status?: "all" | "active" | "inactive";
  sort_by?: "created_at" | "firstName" | "lastName" | "email";
  sort_order?: "asc" | "desc";
}

export class UserService {
  // Get all users with filtering
  // /users/project-members

  static async getProjectsMembers() {
    const endpoint = "/admin/users/project-members";

    const response = await apiClient.get(endpoint);

    return {
      data: response,
    };
  }

  static async getUsers(
    filters: UserFilters = {}
  ): Promise<{ data: User[]; pagination: any }> {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, value.toString());
      }
    });

    const queryString = params.toString();
    const endpoint = queryString
      ? `/admin/users?${queryString}`
      : "/admin/users";

    const response = await apiClient.get(endpoint);

    // Handle both array response and paginated response
    if (Array.isArray(response)) {
      return {
        data: response,
        pagination: {
          page: 1,
          pages: 1,
          per_page: response.length,
          total: response.length,
          has_next: false,
          has_prev: false,
        },
      };
    }

    return {
      data: response.users || response.data || response,
      pagination: response.pagination || response.meta,
    };
  }

  // Get single user
  static async getUser(id: string): Promise<User> {
    return apiClient.get(`/admin/users/${id}`);
  }

  // Create new user
  static async createUser(data: CreateUserData): Promise<User> {
    const response = await apiClient.post("/admin/users", data);
    return response.user || response.data || response;
  }

  // Update user
  static async updateUser(data: UpdateUserData): Promise<User> {
    const { id, ...updateData } = data;
    const response = await apiClient.put(`/admin/users/${id}`, updateData);
    return response.user || response.data || response;
  }

  // Delete user
  static async deleteUser(id: string): Promise<void> {
    return apiClient.delete(`/admin/users/${id}`);
  }

  // Toggle user active status
  static async toggleUserStatus(id: string, isActive: boolean): Promise<User> {
    const response = await apiClient.put(`/admin/users/${id}/status`, {
      isActive,
    });
    return response.user || response.data || response;
  }

  // Get available roles
  static async getRoles(): Promise<Role[]> {
    try {
      const response = await apiClient.get("/admin/roles");
      return Array.isArray(response)
        ? response
        : response.roles || response.data || [];
    } catch (error) {
      console.error("Failed to fetch roles:", error);
      return [];
    }
  }

  // Get available permissions
  static async getPermissions(): Promise<Permission[]> {
    try {
      const response = await apiClient.get("/admin/permissions");
      return Array.isArray(response)
        ? response
        : response.permissions || response.data || [];
    } catch (error) {
      console.error("Failed to fetch permissions:", error);
      return [];
    }
  }

  // Assign role to user
  static async assignRoleToUser(userId: string, roleId: string): Promise<void> {
    await apiClient.post(`/admin/users/${userId}/roles`, { roleId });
  }

  // Remove role from user
  static async removeRoleFromUser(
    userId: string,
    roleId: string
  ): Promise<void> {
    await apiClient.delete(`/admin/users/${userId}/roles/${roleId}`);
  }

  // Create new role
  static async createRole(
    name: string,
    description: string,
    permissions: string[] = []
  ): Promise<Role> {
    const response = await apiClient.post("/admin/roles", {
      name,
      description,
      permissions,
    });
    return response.role || response.data || response;
  }

  // Update role
  static async updateRole(id: number, data: Partial<Role>): Promise<Role> {
    const response = await apiClient.put(`/admin/roles/${id}`, data);
    return response.role || response.data || response;
  }

  // Delete role
  static async deleteRole(id: number): Promise<void> {
    return apiClient.delete(`/admin/roles/${id}`);
  }

  // Bulk operations
  static async bulkUpdateUsers(
    updates: Array<{ id: string; isActive?: boolean; roles?: string[] }>
  ): Promise<void> {
    return apiClient.post("/admin/users/bulk-update", { updates });
  }

  static async bulkDeleteUsers(userIds: string[]): Promise<void> {
    return apiClient.post("/admin/users/bulk-delete", { userIds });
  }

  // Search users
  static async searchUsers(query: string, limit: number = 20): Promise<User[]> {
    if (!query || query.length < 2) {
      return [];
    }

    const response = await apiClient.get(
      `/admin/users/search?q=${encodeURIComponent(query)}&limit=${limit}`
    );
    return response.users || response.data || response;
  }

  static async bulkCreateUsers(formData: FormData): Promise<any> {
    const response = await apiClient.post(
      "/admin/users/bulk_upload",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      }
    );
    return response;
  }
  // Get user statistics
  static async getUserStats(): Promise<{
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    usersByRole: Record<string, number>;
    recentUsers: User[];
  }> {
    const response = await apiClient.get("/admin/users/stats");
    return response;
  }
}
