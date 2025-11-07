// const API_BASE_URL = "https://proj-api.avaberg.com/api";
// const API_BASE_URL = "http://192.168.10.131:4000/api";
const API_BASE_URL = "http://localhost:4000/api";

// Render api url

// const API_BASE_URL = "https://project-management.onrender.com";

// API client with authentication
class ApiClient {
  private baseURL: string;
  private token: string | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    this.token = localStorage.getItem("auth_token");
  }

  setToken(token: string) {
    this.token = token;
    localStorage.setItem("auth_token", token);
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem("auth_token");
    localStorage.removeItem("userId");
    localStorage.removeItem("roles");
    window.location.href = "/login"; // Redirect to login page
  }

  private getHeaders(
    isFormData = false,
    customHeaders: HeadersInit = {}
  ): HeadersInit {
    const headers: Record<string, string> = {};

    // Convert Headers object to plain object if needed
    if (customHeaders instanceof Headers) {
      customHeaders.forEach((value, key) => {
        headers[key] = value;
      });
    } else if (Array.isArray(customHeaders)) {
      for (const [key, value] of customHeaders) {
        headers[key] = value;
      }
    } else {
      Object.assign(headers, customHeaders);
    }

    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }

    // Only set JSON content type if not sending FormData
    if (!isFormData && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    return headers;
  }

  private async handleResponse(response: Response) {
    if (!response.ok) {
      if (response.status === 401) {
        console.log("401 Unauthorized - clearing token");
        this.clearToken();
      }
      const error = await response
        .json()
        .catch(() => ({ error: "Network error" }));
      throw new Error(error.error || "Request failed");
    }
    return response.json();
  }

  async get(endpoint: string, customHeaders: HeadersInit = {}) {
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: "GET",
      headers: this.getHeaders(false, customHeaders),
    });
    return this.handleResponse(response);
  }

  async post(endpoint: string, data: any, customHeaders: HeadersInit = {}) {
    const isFormData = data instanceof FormData;

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: "POST",
      headers: this.getHeaders(isFormData, customHeaders),
      body: isFormData ? data : JSON.stringify(data),
    });
    return this.handleResponse(response);
  }

  async put(endpoint: string, data: any, customHeaders: HeadersInit = {}) {
    const isFormData = data instanceof FormData;

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: "PUT",
      headers: this.getHeaders(isFormData, customHeaders),
      body: isFormData ? data : JSON.stringify(data),
    });
    return this.handleResponse(response);
  }

  async delete(endpoint: string, customHeaders: HeadersInit = {}) {
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: "DELETE",
      headers: this.getHeaders(false, customHeaders),
    });
    return this.handleResponse(response);
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
