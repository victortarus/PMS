import React, { useState, useEffect } from "react";
import {
  Users,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Eye,
  UserCheck,
  UserX,
  Shield,
  Mail,
  Calendar,
  MoreVertical,
  X,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Download,
  UserPlus,
  Settings,
  Crown,
  Activity,
  UploadCloud, // Added for bulk upload icon
  FileText, // Added for CSV preview icon
} from "lucide-react";
import {
  User,
  UserService,
  CreateUserData,
  UpdateUserData,
  Role,
} from "../../services/userService";
import { useAuth } from "../../context/AuthContext";
import { usePaginatedApi } from "../../hooks/useApi";
import { format } from "date-fns";
import { ExportService } from "../../utils/exportUtils";
import Papa from "papaparse"; // You'll need to install papaparse: npm install papaparse

const UserPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false); // New state for bulk upload modal
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [userStats, setUserStats] = useState<any>(null);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

  // Bulk Upload states
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvPreviewData, setCsvPreviewData] = useState<any[]>([]);
  const [bulkUploadErrors, setBulkUploadErrors] = useState<string | null>(null);
  const [isBulkUploading, setIsBulkUploading] = useState(false);
  const [bulkUploadResults, setBulkUploadResults] = useState<any | null>(null); // To store success/skipped users

  // Form state for single user creation/edit
  const [formData, setFormData] = useState<CreateUserData>({
    username: "",
    email: "",
    firstName: "",
    lastName: "",
    password: "",
    roles: [],
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    data: users,
    pagination,
    loading,
    error,
    updateParams,
    refetch,
  } = usePaginatedApi(
    (params) => UserService.getUsers(params),
    {
      page: 1,
      per_page: 10,
      search: "",
      role: "all",
      status: "all",
      sort_by: "created_at",
      sort_order: "desc",
    },
    { immediate: true }
  );

  // Load roles and stats
  useEffect(() => {
    const loadData = async () => {
      try {
        const [rolesData, statsData] = await Promise.all([
          UserService.getRoles(),
          UserService.getUserStats().catch(() => null),
        ]);
        setRoles(rolesData);
        setUserStats(statsData);
      } catch (error) {
        console.error("Failed to load data:", error);
      }
    };

    loadData();
  }, []);

  // Update filters when state changes
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      updateParams({
        page: 1,
        search: searchTerm,
        role: roleFilter,
        status: statusFilter,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, roleFilter, statusFilter, sortBy, sortOrder]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
      const statsData = await UserService.getUserStats().catch(() => null);
      setUserStats(statsData);
    } finally {
      setIsRefreshing(false);
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.username.trim()) {
      errors.username = "Username is required";
    }

    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = "Email is invalid";
    }

    if (!formData.firstName.trim()) {
      errors.firstName = "First name is required";
    }

    if (!formData.lastName.trim()) {
      errors.lastName = "Last name is required";
    }

    if (!selectedUser && !formData.password.trim()) {
      errors.password = "Password is required";
    } else if (!selectedUser && formData.password.length < 6) {
      errors.password = "Password must be at least 6 characters";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateUser = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await UserService.createUser(formData);
      await refetch();
      setShowCreateModal(false);
      resetForm();
    } catch (error: any) {
      setFormErrors({ submit: error.message || "Failed to create user" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateUser = async () => {
    if (!selectedUser || !validateForm()) return;

    setIsSubmitting(true);
    try {
      const updateData: UpdateUserData = {
        id: selectedUser.id,
        username: formData.username,
        email: formData.email,
        firstName: formData.firstName,
        lastName: formData.lastName,
        roles: formData.roles,
      };

      await UserService.updateUser(updateData);
      await refetch();
      setShowEditModal(false);
      setSelectedUser(null);
      resetForm();
    } catch (error: any) {
      setFormErrors({ submit: error.message || "Failed to update user" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (
      !window.confirm(
        `Are you sure you want to delete ${user.firstName} ${user.lastName}? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await UserService.deleteUser(user.id);
      await refetch();
    } catch (error: any) {
      alert(error.message || "Failed to delete user");
    }
  };

  const handleToggleUserStatus = async (user: User) => {
    try {
      await UserService.toggleUserStatus(user.id, !user.isActive);
      await refetch();
    } catch (error: any) {
      alert(error.message || "Failed to update user status");
    }
  };

  const resetForm = () => {
    setFormData({
      username: "",
      email: "",
      firstName: "",
      lastName: "",
      password: "",
      roles: [],
    });
    setFormErrors({});
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const openEditModal = (user: User) => {
    setSelectedUser(user);
    setFormData({
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      password: "",
      roles: user.roles,
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  const openViewModal = (user: User) => {
    setSelectedUser(user);
    setShowViewModal(true);
  };

  const handleExportCSV = async () => {
    try {
      const allUsers = await UserService.getUsers({ per_page: 1000 });
      const exportData = allUsers.data.map((user) => ({
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        roles: user.roles.join(", "),
        status: user.isActive ? "Active" : "Inactive",
        createdAt: format(new Date(user.createdAt), "yyyy-MM-dd HH:mm:ss"),
      }));

      ExportService.exportToCSV({
        filename: "users_report",
        title: "Users Report",
        columns: [
          { key: "username", label: "Username" },
          { key: "email", label: "Email" },
          { key: "firstName", label: "First Name" },
          { key: "lastName", label: "Last Name" },
          { key: "roles", label: "Roles" },
          { key: "status", label: "Status" },
          { key: "createdAt", label: "Created Date" },
        ],
        data: exportData,
      });
    } catch (error) {
      console.error("Failed to export users:", error);
    }
  };

  const handlePageChange = (page: number) => {
    updateParams({ page });
  };

  const getRoleColor = (role: string) => {
    switch (role.toLowerCase()) {
      case "admin":
        return "bg-red-100 text-red-800 border-red-200";
      case "manager":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "student":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "instructor":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role.toLowerCase()) {
      case "admin":
        return <Crown className="h-3 w-3" />;
      case "manager":
        return <Shield className="h-3 w-3" />;
      case "instructor":
        return <Settings className="h-3 w-3" />;
      default:
        return <Users className="h-3 w-3" />;
    }
  };

  // --- Bulk Upload Handlers ---
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      const file = event.target.files[0];
      if (file.type !== "text/csv") {
        setBulkUploadErrors("Only CSV files are allowed.");
        setCsvFile(null);
        setCsvPreviewData([]);
        return;
      }
      setCsvFile(file);
      setBulkUploadErrors(null);
      setBulkUploadResults(null); // Clear previous results

      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          if (results.errors.length) {
            setBulkUploadErrors(
              "CSV parsing errors: " +
                results.errors.map((err) => err.message).join(", ")
            );
            setCsvPreviewData([]);
          } else {
            setCsvPreviewData(results.data);
            if (results.data.length === 0) {
              setBulkUploadErrors(
                "CSV file is empty or has no valid data rows."
              );
            } else {
              const requiredHeaders = [
                "username",
                "email",
                "firstName",
                "lastName",
              ];
              const missingHeaders = requiredHeaders.filter(
                (header) => !Object.keys(results.data[0]).includes(header)
              );
              if (missingHeaders.length > 0) {
                setBulkUploadErrors(
                  `Missing required CSV headers: ${missingHeaders.join(
                    ", "
                  )}. Ensure headers match: username, email, firstName, lastName, roles (optional).`
                );
                setCsvPreviewData([]); // Clear preview if headers are bad
              }
            }
          }
        },
        error: (err: Error) => {
          setBulkUploadErrors("Failed to parse CSV: " + err.message);
          setCsvPreviewData([]);
        },
      });
    } else {
      setCsvFile(null);
      setCsvPreviewData([]);
      setBulkUploadErrors(null);
      setBulkUploadResults(null);
    }
  };

  const handleBulkUploadSubmit = async () => {
    if (!csvFile || csvPreviewData.length === 0) {
      setBulkUploadErrors(
        "Please select a valid CSV file with data to upload."
      );
      return;
    }

    const requiredHeaders = ["username", "email", "firstName", "lastName"];
    const hasAllRequiredHeaders =
      csvPreviewData.length > 0 &&
      requiredHeaders.every((header) =>
        Object.keys(csvPreviewData[0]).includes(header)
      );

    if (!hasAllRequiredHeaders) {
      setBulkUploadErrors(
        `Missing required CSV headers: ${requiredHeaders.join(
          ", "
        )}. Please check your CSV file.`
      );
      return;
    }

    setIsBulkUploading(true);
    setBulkUploadErrors(null);
    setBulkUploadResults(null);

    const formData = new FormData();
    formData.append("file", csvFile);

    try {
      const response = await UserService.bulkCreateUsers(formData);
      setBulkUploadResults(response);
      await refetch(); // Refresh user list
      setCsvFile(null);
      setCsvPreviewData([]);
    } catch (error: any) {
      console.error("Bulk upload failed:", error);
      setBulkUploadErrors(error.message || "Failed to bulk upload users.");
    } finally {
      setIsBulkUploading(false);
    }
  };
  // --- End Bulk Upload Handlers ---

  if (!hasPermission("users.read")) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Shield className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Access Denied
          </h1>
          <p className="text-gray-600">
            You don't have permission to view users.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mr-4">
            <Users className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              User Management
            </h1>
            <p className="text-gray-500 mt-1">
              Manage system users, roles, and permissions
            </p>
          </div>
        </div>

        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing || loading}
            className="flex items-center px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>

          <div className="relative group">
            <button className="flex items-center px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
              <Download className="h-4 w-4 mr-2" />
              Export
            </button>
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
              <div className="py-2">
                <button
                  onClick={handleExportCSV}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  Export as CSV
                </button>
              </div>
            </div>
          </div>

          {hasPermission("users.create") && (
            <>
              <button
                onClick={() => setShowBulkUploadModal(true)} // Button to open bulk upload modal
                className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                <UploadCloud className="h-4 w-4 mr-2" />
                Bulk Upload
              </button>
              <button
                onClick={openCreateModal}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add User
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      {userStats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Total Users</p>
                <p className="text-xl font-bold text-gray-900">
                  {userStats.totalUsers}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <UserCheck className="h-5 w-5 text-green-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">
                  Active Users
                </p>
                <p className="text-xl font-bold text-gray-900">
                  {userStats.activeUsers}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                <UserX className="h-5 w-5 text-red-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">
                  Inactive Users
                </p>
                <p className="text-xl font-bold text-gray-900">
                  {userStats.inactiveUsers}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Shield className="h-5 w-5 text-purple-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Roles</p>
                <p className="text-xl font-bold text-gray-900">
                  {roles.length}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full sm:w-64 pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Role Filter */}
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Roles</option>
              {roles.map((role) => (
                <option key={role.name} value={role.name}>
                  {role.name.charAt(0).toUpperCase() + role.name.slice(1)}
                </option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            {/* Sort */}
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split("-");
                setSortBy(field);
                setSortOrder(order);
              }}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="created_at-desc">Newest First</option>
              <option value="created_at-asc">Oldest First</option>
              <option value="firstName-asc">Name A-Z</option>
              <option value="firstName-desc">Name Z-A</option>
              <option value="email-asc">Email A-Z</option>
            </select>
          </div>

          {/* Clear Filters */}
          {(searchTerm || roleFilter !== "all" || statusFilter !== "all") && (
            <button
              onClick={() => {
                setSearchTerm("");
                setRoleFilter("all");
                setStatusFilter("all");
              }}
              className="flex items-center px-3 py-2 text-sm text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <X className="h-4 w-4 mr-2" />
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Users</h3>
            <div className="flex items-center space-x-2">
              {loading && (
                <div className="flex items-center text-sm text-gray-500">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                  Loading...
                </div>
              )}
              <span className="text-sm text-gray-500">
                {pagination?.total || users.length} users
              </span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Error Loading Users
              </h3>
              <p className="text-gray-500 mb-4">{error}</p>
              <button
                onClick={refetch}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Try Again
              </button>
            </div>
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-12">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {searchTerm || roleFilter !== "all" || statusFilter !== "all"
                ? "No users found"
                : "No users yet"}
            </h3>
            <p className="text-gray-500 mb-6">
              {searchTerm || roleFilter !== "all" || statusFilter !== "all"
                ? "Try adjusting your search criteria"
                : "Create your first user to get started"}
            </p>
            {hasPermission("users.create") && (
              <button
                onClick={openCreateModal}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Create User
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Roles
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Created
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white text-sm font-medium flex items-center justify-center">
                          {user.firstName[0]}
                          {user.lastName[0]}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {user.firstName} {user.lastName}
                          </div>
                          <div className="text-sm text-gray-500">
                            @{user.username}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-900">
                        <Mail className="h-4 w-4 text-gray-400 mr-2" />
                        {user.email}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-wrap gap-1">
                        {user.roles.map((role) => (
                          <span
                            key={role}
                            className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full border ${getRoleColor(
                              role
                            )}`}
                          >
                            {getRoleIcon(role)}
                            <span className="ml-1">{role}</span>
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full border ${
                          user.isActive
                            ? "bg-green-100 text-green-800 border-green-200"
                            : "bg-red-100 text-red-800 border-red-200"
                        }`}
                      >
                        {user.isActive ? (
                          <>
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Active
                          </>
                        ) : (
                          <>
                            <X className="h-3 w-3 mr-1" />
                            Inactive
                          </>
                        )}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-500">
                        <Calendar className="h-4 w-4 mr-2" />
                        {format(new Date(user.createdAt), "MMM dd, yyyy")}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => openViewModal(user)}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {hasPermission("users.update") && (
                          <>
                            <button
                              onClick={() => openEditModal(user)}
                              className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                              title="Edit User"
                            >
                              <Edit className="h-4 w-4" />
                            </button>

                            <button
                              onClick={() => handleToggleUserStatus(user)}
                            >
                              {user.isActive ? (
                                <UserX className="h-4 w-4" />
                              ) : (
                                <UserCheck className="h-4 w-4" />
                              )}
                            </button>
                          </>
                        )}

                        {hasPermission("users.delete") && (
                          <button
                            onClick={() => handleDeleteUser(user)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete User"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 bg-gray-50 border-t border-gray-200">
            <div className="flex items-center text-sm text-gray-700">
              <span>
                Showing {(pagination.page - 1) * pagination.per_page + 1} to{" "}
                {Math.min(
                  pagination.page * pagination.per_page,
                  pagination.total
                )}{" "}
                of {pagination.total} users
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={!pagination.has_prev}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>

              {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => {
                const page = Math.max(1, pagination.page - 2) + i;
                if (page > pagination.pages) return null;
                return (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`px-3 py-2 text-sm font-medium rounded-lg ${
                      pagination.page === page
                        ? "bg-blue-600 text-white"
                        : "text-gray-700 bg-white border border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    {page}
                  </button>
                );
              })}

              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={!pagination.has_next}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create User Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Create New User
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="space-y-4">
                {formErrors.submit && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
                    <AlertCircle className="h-5 w-5 text-red-600 mr-3" />
                    <span className="text-red-700 text-sm">
                      {formErrors.submit}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      First Name *
                    </label>
                    <input
                      type="text"
                      value={formData.firstName}
                      onChange={(e) =>
                        setFormData({ ...formData, firstName: e.target.value })
                      }
                      className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        formErrors.firstName
                          ? "border-red-300"
                          : "border-gray-300"
                      }`}
                      placeholder="Enter first name"
                    />
                    {formErrors.firstName && (
                      <p className="mt-1 text-sm text-red-600">
                        {formErrors.firstName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      value={formData.lastName}
                      onChange={(e) =>
                        setFormData({ ...formData, lastName: e.target.value })
                      }
                      className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        formErrors.lastName
                          ? "border-red-300"
                          : "border-gray-300"
                      }`}
                      placeholder="Enter last name"
                    />
                    {formErrors.lastName && (
                      <p className="mt-1 text-sm text-red-600">
                        {formErrors.lastName}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Username *
                  </label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) =>
                      setFormData({ ...formData, username: e.target.value })
                    }
                    className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      formErrors.username ? "border-red-300" : "border-gray-300"
                    }`}
                    placeholder="Enter username"
                  />
                  {formErrors.username && (
                    <p className="mt-1 text-sm text-red-600">
                      {formErrors.username}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      formErrors.email ? "border-red-300" : "border-gray-300"
                    }`}
                    placeholder="Enter email address"
                  />
                  {formErrors.email && (
                    <p className="mt-1 text-sm text-red-600">
                      {formErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Password *
                  </label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      formErrors.password ? "border-red-300" : "border-gray-300"
                    }`}
                    placeholder="Enter password"
                  />
                  {formErrors.password && (
                    <p className="mt-1 text-sm text-red-600">
                      {formErrors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Roles
                  </label>
                  <div className="space-y-2">
                    {roles.map((role) => (
                      <label key={role.name} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={formData.roles?.includes(role.name) || false}
                          onChange={(e) => {
                            const currentRoles = formData.roles || [];
                            if (e.target.checked) {
                              setFormData({
                                ...formData,
                                roles: [...currentRoles, role.name],
                              });
                            } else {
                              setFormData({
                                ...formData,
                                roles: currentRoles.filter(
                                  (r) => r !== role.name
                                ),
                              });
                            }
                          }}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">
                          {role.name}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-end space-x-3">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateUser}
                disabled={isSubmitting}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Creating...
                  </>
                ) : (
                  "Create User"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && selectedUser && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Edit User</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="space-y-4">
                {formErrors.submit && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
                    <AlertCircle className="h-5 w-5 text-red-600 mr-3" />
                    <span className="text-red-700 text-sm">
                      {formErrors.submit}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      First Name *
                    </label>
                    <input
                      type="text"
                      value={formData.firstName}
                      onChange={(e) =>
                        setFormData({ ...formData, firstName: e.target.value })
                      }
                      className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        formErrors.firstName
                          ? "border-red-300"
                          : "border-gray-300"
                      }`}
                      placeholder="Enter first name"
                    />
                    {formErrors.firstName && (
                      <p className="mt-1 text-sm text-red-600">
                        {formErrors.firstName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      value={formData.lastName}
                      onChange={(e) =>
                        setFormData({ ...formData, lastName: e.target.value })
                      }
                      className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        formErrors.lastName
                          ? "border-red-300"
                          : "border-gray-300"
                      }`}
                      placeholder="Enter last name"
                    />
                    {formErrors.lastName && (
                      <p className="mt-1 text-sm text-red-600">
                        {formErrors.lastName}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Username *
                  </label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) =>
                      setFormData({ ...formData, username: e.target.value })
                    }
                    className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      formErrors.username ? "border-red-300" : "border-gray-300"
                    }`}
                    placeholder="Enter username"
                  />
                  {formErrors.username && (
                    <p className="mt-1 text-sm text-red-600">
                      {formErrors.username}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      formErrors.email ? "border-red-300" : "border-gray-300"
                    }`}
                    placeholder="Enter email address"
                  />
                  {formErrors.email && (
                    <p className="mt-1 text-sm text-red-600">
                      {formErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Roles
                  </label>
                  <div className="space-y-2">
                    {roles.map((role) => (
                      <label key={role.name} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={formData.roles?.includes(role.name) || false}
                          onChange={(e) => {
                            const currentRoles = formData.roles || [];
                            if (e.target.checked) {
                              setFormData({
                                ...formData,
                                roles: [...currentRoles, role.name],
                              });
                            } else {
                              setFormData({
                                ...formData,
                                roles: currentRoles.filter(
                                  (r) => r !== role.name
                                ),
                              });
                            }
                          }}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">
                          {role.name}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-end space-x-3">
              <button
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateUser}
                disabled={isSubmitting}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Updating...
                  </>
                ) : (
                  "Update User"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View User Modal */}
      {showViewModal && selectedUser && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                User Details
              </h3>
              <button
                onClick={() => setShowViewModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="space-y-6">
                {/* User Avatar and Basic Info */}
                <div className="flex items-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white text-xl font-medium flex items-center justify-center">
                    {selectedUser.firstName[0]}
                    {selectedUser.lastName[0]}
                  </div>
                  <div className="ml-4">
                    <h4 className="text-xl font-semibold text-gray-900">
                      {selectedUser.firstName} {selectedUser.lastName}
                    </h4>
                    <p className="text-gray-600">@{selectedUser.username}</p>
                    <span
                      className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full border mt-2 ${
                        selectedUser.isActive
                          ? "bg-green-100 text-green-800 border-green-200"
                          : "bg-red-100 text-red-800 border-red-200"
                      }`}
                    >
                      {selectedUser.isActive ? (
                        <>
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Active
                        </>
                      ) : (
                        <>
                          <X className="h-3 w-3 mr-1" />
                          Inactive
                        </>
                      )}
                    </span>
                  </div>
                </div>

                {/* Contact Information */}
                <div>
                  <h5 className="text-sm font-medium text-gray-900 mb-3">
                    Contact Information
                  </h5>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center">
                      <Mail className="h-4 w-4 text-gray-400 mr-3" />
                      <span className="text-sm text-gray-900">
                        {selectedUser.email}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Roles */}
                <div>
                  <h5 className="text-sm font-medium text-gray-900 mb-3">
                    Roles
                  </h5>
                  <div className="flex flex-wrap gap-2">
                    {selectedUser.roles.map((role) => (
                      <span
                        key={role}
                        className={`inline-flex items-center px-3 py-1 text-sm font-medium rounded-full border ${getRoleColor(
                          role
                        )}`}
                      >
                        {getRoleIcon(role)}
                        <span className="ml-1">{role}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Permissions */}
                <div>
                  <h5 className="text-sm font-medium text-gray-900 mb-3">
                    Permissions
                  </h5>
                  <div className="bg-gray-50 rounded-lg p-4 max-h-40 overflow-y-auto">
                    <div className="grid grid-cols-2 gap-2">
                      {selectedUser.permissions
                        .slice(0, 20)
                        .map((permission) => (
                          <div
                            key={permission}
                            className="flex items-center text-xs text-gray-600"
                          >
                            <Shield className="h-3 w-3 text-gray-400 mr-2" />
                            {permission}
                          </div>
                        ))}
                      {selectedUser.permissions.length > 20 && (
                        <div className="text-xs text-gray-500 col-span-2 mt-2">
                          ... and {selectedUser.permissions.length - 20} more
                          permissions
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Account Details */}
                <div>
                  <h5 className="text-sm font-medium text-gray-900 mb-3">
                    Account Details
                  </h5>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">User ID:</span>
                      <span className="text-sm font-mono text-gray-900">
                        {selectedUser.id}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Created:</span>
                      <span className="text-sm text-gray-900">
                        {format(
                          new Date(selectedUser.createdAt),
                          "MMM dd, yyyy HH:mm"
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-end space-x-3">
              {hasPermission("users.update") && (
                <button
                  onClick={() => {
                    setShowViewModal(false);
                    openEditModal(selectedUser);
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Edit User
                </button>
              )}
              <button
                onClick={() => setShowViewModal(false)}
                className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Upload Users Modal */}
      {showBulkUploadModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Bulk Upload Users (CSV)
              </h3>
              <button
                onClick={() => {
                  setShowBulkUploadModal(false);
                  setCsvFile(null);
                  setCsvPreviewData([]);
                  setBulkUploadErrors(null);
                  setBulkUploadResults(null);
                }}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 flex-grow overflow-y-auto">
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  Upload a CSV file containing user data. The CSV should have
                  columns for `username`, `email`, `firstName`, `lastName`, and
                  optionally `roles` (comma-separated).
                </p>

                {bulkUploadErrors && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
                    <AlertCircle className="h-5 w-5 text-red-600 mr-3" />
                    <span className="text-red-700 text-sm">
                      {bulkUploadErrors}
                    </span>
                  </div>
                )}

                {bulkUploadResults && (
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <h4 className="font-semibold text-blue-800 flex items-center mb-2">
                      <CheckCircle className="h-5 w-5 text-blue-600 mr-2" />
                      Bulk Upload Summary
                    </h4>
                    <p className="text-sm text-blue-700">
                      Successfully created:{" "}
                      {bulkUploadResults.created_users.length} users
                    </p>
                    {bulkUploadResults.skipped_users.length > 0 && (
                      <div className="mt-2">
                        <p className="text-sm text-blue-700 font-medium">
                          Skipped Users (
                          {bulkUploadResults.skipped_users.length}):
                        </p>
                        <ul className="list-disc list-inside text-sm text-blue-700 mt-1 max-h-24 overflow-y-auto bg-blue-100 p-2 rounded-md">
                          {bulkUploadResults.skipped_users.map(
                            (user: any, index: number) => (
                              <li key={index}>
                                {user.email} - {user.reason}
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    )}
                    {bulkUploadResults.created_users.length > 0 && (
                      <div className="mt-2">
                        <p className="text-sm text-blue-700 font-medium">
                          Created Users (
                          {bulkUploadResults.created_users.length}):
                        </p>
                        <ul className="list-disc list-inside text-sm text-blue-700 mt-1 max-h-24 overflow-y-auto bg-blue-100 p-2 rounded-md">
                          {bulkUploadResults.created_users.map(
                            (user: any, index: number) => (
                              <li key={index}>
                                {user.email} (Generated Password:{" "}
                                {user.generated_password})
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <div className="border border-gray-300 rounded-lg p-4 flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 hover:ring-2 hover:ring-blue-100 transition-all">
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleFileChange}
                    className="hidden"
                    id="csv-upload"
                  />
                  <label
                    htmlFor="csv-upload"
                    className="flex flex-col items-center cursor-pointer py-4"
                  >
                    <UploadCloud className="h-10 w-10 text-gray-400 mb-3" />
                    <p className="text-gray-700 font-medium">
                      {csvFile
                        ? csvFile.name
                        : "Drag & drop your CSV file here, or click to browse"}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      (Max file size 5MB)
                    </p>
                  </label>
                  {csvFile && (
                    <button
                      onClick={() => {
                        setCsvFile(null);
                        setCsvPreviewData([]);
                        setBulkUploadErrors(null);
                        setBulkUploadResults(null);
                      }}
                      className="mt-3 px-3 py-1 text-sm text-red-600 bg-red-50 rounded-md hover:bg-red-100 transition-colors flex items-center"
                    >
                      <X className="h-4 w-4 mr-1" /> Remove File
                    </button>
                  )}
                </div>

                {csvPreviewData.length > 0 && (
                  <div className="mt-6">
                    <h4 className="text-md font-semibold text-gray-900 mb-3 flex items-center">
                      <FileText className="h-5 w-5 text-gray-600 mr-2" />
                      CSV Data Preview ({csvPreviewData.length} rows)
                    </h4>
                    <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg shadow-inner">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50 sticky top-0">
                          <tr>
                            {Object.keys(csvPreviewData[0]).map((header) => (
                              <th
                                key={header}
                                className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                              >
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {csvPreviewData.slice(0, 50).map(
                            (
                              row,
                              rowIndex // Preview first 50 rows
                            ) => (
                              <tr key={rowIndex}>
                                {Object.values(row).map(
                                  (value: any, colIndex) => (
                                    <td
                                      key={colIndex}
                                      className="px-4 py-2 whitespace-nowrap text-sm text-gray-700"
                                    >
                                      {value}
                                    </td>
                                  )
                                )}
                              </tr>
                            )
                          )}
                          {csvPreviewData.length > 50 && (
                            <tr>
                              <td
                                colSpan={Object.keys(csvPreviewData[0]).length}
                                className="px-4 py-2 text-center text-sm text-gray-500"
                              >
                                ... {csvPreviewData.length - 50} more rows not
                                shown in preview
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-end space-x-3">
              <button
                onClick={() => {
                  setShowBulkUploadModal(false);
                  setCsvFile(null);
                  setCsvPreviewData([]);
                  setBulkUploadErrors(null);
                  setBulkUploadResults(null);
                }}
                className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkUploadSubmit}
                disabled={
                  isBulkUploading ||
                  !csvFile ||
                  csvPreviewData.length === 0 ||
                  bulkUploadErrors !== null
                }
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
              >
                {isBulkUploading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Uploading...
                  </>
                ) : (
                  "Upload Users"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserPage;
