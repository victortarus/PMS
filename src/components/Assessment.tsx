import React, { useState, useEffect } from "react";
import {
  BookOpenCheck,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Eye,
  RefreshCw,
  Download,
  X,
  AlertCircle,
  CheckCircle,
  Clock,
  Users,
  FileText,
  Calendar,
  Award,
  Target,
  Send,
  GraduationCap,
  ClipboardList,
  PenTool,
  Presentation,
  BookOpen,
  Star,
  TrendingUp,
  BarChart3,
  Activity,
  User,
  MessageSquare,
} from "lucide-react";
import {
  Assessment,
  AssessmentService,
  CreateAssessmentData,
  UpdateAssessmentData,
  getAssessmentStats,
} from "../services/assessmentService";
import { useAuth } from "../context/AuthContext";
import { usePaginatedApi } from "../hooks/useApi";
import { format } from "date-fns";
import { ExportService } from "../utils/exportUtils";

const AssessmentPage: React.FC = () => {
  const { user, hasPermission } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedAssessment, setSelectedAssessment] =
    useState<Assessment | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [assessmentStats, setAssessmentStats] = useState<any>(null);
  const [projects, setProjects] = useState<
    Array<{ id: string; title: string; members?: any[] }>
  >([]);
  const [projectMembers, setProjectMembers] = useState<
    Array<{ id: string; first_name: string; last_name: string; email: string }>
  >([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  // Form state
  const [formData, setFormData] = useState<CreateAssessmentData>({
    project_id: "",
    evaluatee_id: "",
    evaluator_id: user ? String(user.id) : "",
    type: "peer",
    comments: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const assessmentService = new AssessmentService();

  const {
    data: assessmentsResponse,
    pagination,
    loading,
    error,
    updateParams,
    refetch,
  } = usePaginatedApi(
    (params) => assessmentService.getAssessments(params),
    {
      page: 1,
      per_page: 100,
      search: "",
      type: "all",
      status: "all",
      sort_by: "created_at",
      sort_order: "desc",
    },
    { immediate: true }
  );

  // Extract assessments from the response
  const assessments = assessmentsResponse || [];

  // Load stats and projects
  useEffect(() => {
    const loadData = async () => {
      try {
        const [statsData, projectsData] = await Promise.all([
          assessmentService
            .getAssessmentStats(projectFilter !== "all" ? projectFilter : "")
            .catch(() => null),
          assessmentService.getProjects().catch(() => []),
        ]);
        setAssessmentStats(statsData);
        setProjects(projectsData);
      } catch (error) {
        console.error("Failed to load data:", error);
      }
    };

    loadData();
  }, []);

  // Load project members when project is selected
  useEffect(() => {
    const loadProjectMembers = async () => {
      if (!formData.project_id) {
        setProjectMembers([]);
        return;
      }

      setLoadingMembers(true);
      try {
        // Find the selected project from the projects array
        const selectedProject = projects.find(
          (p) => p.id === formData.project_id
        );

        if (selectedProject && selectedProject.members) {
          // Transform and filter members to include only those with userRole: ["student"]
          const transformedMembers = selectedProject.members
            .map((member) => ({
              id: member.id,
              first_name: member.firstName,
              last_name: member.lastName,
              email: member.email,
              userRole: member.userRole || ["student"], // fallback if missing
            }))
            .filter((member) => member.userRole.includes("student"));

          setProjectMembers(transformedMembers);
        } else {
          // Fallback: try to get members from API if not in projects array
          const members = await assessmentService.getProjectMembers(
            formData.project_id
          );

          // Filter API response to include only students
          const studentMembers = members.filter(
            (m) => Array.isArray(m.userRole) && m.userRole.includes("student")
          );

          setProjectMembers(studentMembers);
        }
      } catch (error) {
        console.error("Failed to load project members:", error);
        setProjectMembers([]);
      } finally {
        setLoadingMembers(false);
      }
    };

    loadProjectMembers();
  }, [formData.project_id, projects]);

  // Handle assessment type change
  useEffect(() => {
    if (formData.type === "self" && user) {
      // For self-assessment, set evaluatee_id to current user
      setFormData((prev) => ({
        ...prev,
        evaluatee_id: String(user.id),
      }));
    } else if (formData.type !== "self") {
      // For other types, reset evaluatee_id
      setFormData((prev) => ({
        ...prev,
        evaluatee_id: "",
      }));
    }
  }, [formData.type, user]);

  // Update filters when state changes
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      updateParams({
        page: 1,
        search: searchTerm,
        type: typeFilter,
        status: statusFilter,
        project_id: projectFilter,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, typeFilter, statusFilter, projectFilter, sortBy, sortOrder]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
      const statsData = await assessmentService
        .getAssessmentStats(projectFilter !== "all" ? projectFilter : "")
        .catch(() => null);
      setAssessmentStats(statsData);
    } finally {
      setIsRefreshing(false);
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.project_id) {
      errors.project_id = "Project selection is required";
    }

    if (!formData.type) {
      errors.type = "Assessment type is required";
    }

    if (!formData.comments?.trim()) {
      errors.comments = "Assessment comments are required";
    }

    if (!formData.evaluatee_id) {
      errors.evaluatee_id = "Evaluatee selection is required";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateAssessment = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      // For self-assessment, ensure both evaluator_id and evaluatee_id are set to current user
      const submissionData = {
        ...formData,
        evaluator_id: user ? String(user.id) : formData.evaluator_id,
        evaluatee_id:
          formData.type === "self" && user
            ? String(user.id)
            : formData.evaluatee_id,
      };

      await assessmentService.createAssessment(submissionData);
      await refetch();
      setShowCreateModal(false);
      resetForm();
    } catch (error: any) {
      setFormErrors({ submit: error.message || "Failed to create assessment" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateAssessment = async () => {
    if (!selectedAssessment || !validateForm()) return;

    setIsSubmitting(true);
    try {
      const updateData: UpdateAssessmentData = {
        ...formData,
        id: selectedAssessment.id,
      };

      await assessmentService.updateAssessment(updateData);
      await refetch();
      setShowEditModal(false);
      setSelectedAssessment(null);
      resetForm();
    } catch (error: any) {
      setFormErrors({ submit: error.message || "Failed to update assessment" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAssessment = async (assessment: Assessment) => {
    if (
      !window.confirm(
        `Are you sure you want to delete this assessment? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await assessmentService.deleteAssessment(assessment.id);
      await refetch();
    } catch (error: any) {
      alert(error.message || "Failed to delete assessment");
    }
  };

  const resetForm = () => {
    setFormData({
      project_id: "",
      evaluatee_id: "",
      evaluator_id: user ? String(user.id) : "",
      type: "peer",
      comments: "",
    });
    setFormErrors({});
    setProjectMembers([]);
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const openEditModal = (assessment: Assessment) => {
    setSelectedAssessment(assessment);
    setFormData({
      project_id: assessment.project_id,
      evaluatee_id: assessment.evaluatee.id,
      evaluator_id: assessment.evaluator.id || "",
      type: assessment.type,
      comments: assessment.comments || "",
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  const openViewModal = (assessment: Assessment) => {
    setSelectedAssessment(assessment);
    setShowViewModal(true);
  };

  const handleExportCSV = async () => {
    try {
      const allAssessments = await assessmentService.getAssessments({
        per_page: 1000,
      });
      const exportData = allAssessments.assessments.map((assessment) => ({
        id: assessment.id,
        project_id: assessment.project_id,
        type: assessment.type,
        evaluator: `${assessment.evaluator.first_name} ${assessment.evaluator.last_name}`,
        evaluatee: `${assessment.evaluatee.first_name} ${assessment.evaluatee.last_name}`,
        comments: assessment.comments,
        createdAt: format(
          new Date(assessment.created_at),
          "yyyy-MM-dd HH:mm:ss"
        ),
      }));

      ExportService.exportToCSV({
        filename: "assessments_report",
        title: "Assessments Report",
        columns: [
          { key: "id", label: "Assessment ID" },
          { key: "type", label: "Type" },
          { key: "evaluator", label: "Evaluator" },
          { key: "evaluatee", label: "Evaluatee" },
          { key: "comments", label: "Comments" },
          { key: "createdAt", label: "Created Date" },
        ],
        data: exportData,
      });
    } catch (error) {
      console.error("Failed to export assessments:", error);
    }
  };

  const handlePageChange = (page: number) => {
    updateParams({ page });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "peer":
        return <Users className="h-4 w-4" />;
      case "self":
        return <User className="h-4 w-4" />;
      case "supervisor":
        return <GraduationCap className="h-4 w-4" />;
      default:
        return <ClipboardList className="h-4 w-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "peer":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "self":
        return "bg-green-100 text-green-800 border-green-200";
      case "supervisor":
        return "bg-purple-100 text-purple-800 border-purple-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  if (!hasPermission("assessments.read")) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <BookOpenCheck className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Access Denied
          </h1>
          <p className="text-gray-600">
            You don't have permission to view assessments.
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
          <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mr-4">
            <BookOpenCheck className="h-6 w-6 text-purple-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Assessment Center
            </h1>
            <p className="text-gray-500 mt-1">
              Create and manage project assessments and evaluations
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

          <button
            onClick={handleExportCSV}
            className="flex items-center px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </button>

          {hasPermission("assessments.create") && (
            <button
              onClick={openCreateModal}
              className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Assessment
            </button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      {assessmentStats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <BookOpenCheck className="h-5 w-5 text-purple-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">
                  Total Assessments
                </p>
                <p className="text-xl font-bold text-gray-900">
                  {assessmentStats.totalAssessments}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">
                  Peer Reviews
                </p>
                <p className="text-xl font-bold text-gray-900">
                  {assessments.filter((a) => a.type === "peer").length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <User className="h-5 w-5 text-green-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">
                  Self Assessments
                </p>
                <p className="text-xl font-bold text-gray-900">
                  {assessments.filter((a) => a.type === "self").length}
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
                placeholder="Search assessments..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full sm:w-64 pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            {/* Type Filter */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">All Types</option>
              <option value="peer">Peer Review</option>
              <option value="self">Self Assessment</option>
              <option value="supervisor">Supervisor Review</option>
            </select>

            {/* Project Filter */}
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">All Projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>

            {/* Sort */}
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split("-");
                setSortBy(field);
                setSortOrder(order);
              }}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="created_at-desc">Newest First</option>
              <option value="created_at-asc">Oldest First</option>
            </select>
          </div>

          {/* Clear Filters */}
          {(searchTerm || typeFilter !== "all" || projectFilter !== "all") && (
            <button
              onClick={() => {
                setSearchTerm("");
                setTypeFilter("all");
                setProjectFilter("all");
              }}
              className="flex items-center px-3 py-2 text-sm text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <X className="h-4 w-4 mr-2" />
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Assessments List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Assessments</h3>
            <div className="flex items-center space-x-2">
              {loading && (
                <div className="flex items-center text-sm text-gray-500">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-600 mr-2"></div>
                  Loading...
                </div>
              )}
              <span className="text-sm text-gray-500">
                {assessments.length} assessment
                {assessments.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-purple-600"></div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Error Loading Assessments
              </h3>
              <p className="text-gray-500 mb-4">{error}</p>
              <button
                onClick={refetch}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
              >
                Try Again
              </button>
            </div>
          </div>
        ) : assessments.length === 0 ? (
          <div className="text-center py-16">
            <BookOpenCheck className="h-16 w-16 text-gray-400 mx-auto mb-6" />
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              {searchTerm || typeFilter !== "all" || projectFilter !== "all"
                ? "No assessments found"
                : "No assessments yet"}
            </h3>
            <p className="text-gray-600 mb-6">
              {searchTerm || typeFilter !== "all" || projectFilter !== "all"
                ? "Try adjusting your search criteria"
                : "Create your first assessment to get started"}
            </p>
            {hasPermission("assessments.create") && (
              <button
                onClick={openCreateModal}
                className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                Create Assessment
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {assessments.map((assessment) => (
              <div
                key={assessment.id}
                className="p-6 hover:bg-gray-50 transition-colors cursor-pointer"
                onClick={() => openViewModal(assessment)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4 flex-1">
                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-purple-600 text-white text-sm font-medium flex items-center justify-center">
                      {assessment.evaluatee.first_name.charAt(0).toUpperCase()}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="font-medium text-gray-900">
                          {assessment.evaluatee.first_name}{" "}
                          {assessment.evaluatee.last_name}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full border ${getTypeColor(
                            assessment.type
                          )}`}
                        >
                          {getTypeIcon(assessment.type)}
                          <span className="ml-1 capitalize">
                            {assessment.type}
                          </span>
                        </span>
                      </div>

                      <p className="text-gray-700 mb-2">
                        <User className="inline h-4 w-4 mr-1" />
                        Evaluator: {assessment.evaluator.first_name}{" "}
                        {assessment.evaluator.last_name}
                      </p>

                      {assessment.comments && (
                        <p className="text-gray-600 mb-3 line-clamp-2">
                          <MessageSquare className="inline h-4 w-4 mr-1" />
                          {assessment.comments}
                        </p>
                      )}

                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 mr-1" />
                          <span>
                            {format(
                              new Date(assessment.created_at),
                              "MMM dd, yyyy HH:mm"
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2 ml-4">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openViewModal(assessment);
                      }}
                      className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                      title="View Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>

                    {hasPermission("assessments.update") && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(assessment);
                        }}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit Assessment"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                    )}

                    {hasPermission("assessments.delete") && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteAssessment(assessment);
                        }}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Assessment"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Assessment Details Modal */}
      {showViewModal && selectedAssessment && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Assessment Details
              </h3>
              <button
                onClick={() => setShowViewModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="space-y-6">
                {/* Participants */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">
                    Assessment Participants
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white text-sm font-medium flex items-center justify-center">
                        {selectedAssessment?.evaluator.first_name
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {selectedAssessment.evaluator.first_name}{" "}
                          {selectedAssessment.evaluator.last_name}
                        </p>
                        <p className="text-sm text-gray-500">Evaluator</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-green-600 text-white text-sm font-medium flex items-center justify-center">
                        {selectedAssessment.evaluatee.first_name
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {selectedAssessment?.evaluatee.first_name}{" "}
                          {selectedAssessment?.evaluatee.last_name}
                        </p>
                        <p className="text-sm text-gray-500">Evaluatee</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Assessment Type */}
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="text-center">
                    {getTypeIcon(selectedAssessment.type)}
                    <h4 className="text-sm font-medium text-gray-700 mb-1 mt-2">
                      Assessment Type
                    </h4>
                    <span
                      className={`inline-flex items-center px-3 py-1 text-sm font-medium rounded-full border ${getTypeColor(
                        selectedAssessment.type
                      )}`}
                    >
                      <span className="capitalize">
                        {selectedAssessment.type}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Comments */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-3">
                    Comments & Feedback
                  </h4>
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                      {selectedAssessment.comments}
                    </p>
                  </div>
                </div>

                {/* Metadata */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-3">
                    Assessment Information
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">
                        Assessment ID:
                      </span>
                      <span className="text-sm font-mono text-gray-900">
                        {selectedAssessment.id}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Project ID:</span>
                      <span className="text-sm font-mono text-gray-900">
                        {selectedAssessment.project_id}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Created:</span>
                      <span className="text-sm text-gray-900">
                        {format(
                          new Date(selectedAssessment.created_at),
                          "MMMM dd, yyyy 'at' HH:mm"
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Updated:</span>
                      <span className="text-sm text-gray-900">
                        {format(
                          new Date(selectedAssessment.updated_at),
                          "MMMM dd, yyyy 'at' HH:mm"
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {hasPermission("assessments.update") && (
                  <button
                    onClick={() => {
                      setShowViewModal(false);
                      openEditModal(selectedAssessment);
                    }}
                    className="flex items-center px-4 py-2 text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </button>
                )}
                {hasPermission("assessments.delete") && (
                  <button
                    onClick={() => {
                      handleDeleteAssessment(selectedAssessment);
                      setShowViewModal(false);
                    }}
                    className="flex items-center px-4 py-2 text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </button>
                )}
              </div>

              <button
                onClick={() => setShowViewModal(false)}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Assessment Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Create New Assessment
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

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Project *
                  </label>
                  <select
                    value={formData.project_id}
                    onChange={(e) =>
                      setFormData({ ...formData, project_id: e.target.value })
                    }
                    className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                      formErrors.project_id
                        ? "border-red-300"
                        : "border-gray-300"
                    }`}
                  >
                    <option value="">Select a project</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.title}
                      </option>
                    ))}
                  </select>
                  {formErrors.project_id && (
                    <p className="mt-1 text-sm text-red-600">
                      {formErrors.project_id}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Assessment Type *
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value as any })
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="peer">Peer Review</option>
                    <option value="self">Self Assessment</option>
                    <option value="supervisor">Supervisor Review</option>
                  </select>
                </div>

                {/* Evaluatee Selection - Hidden for self-assessment */}
                {formData.type !== "self" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Evaluatee *
                    </label>
                    {loadingMembers ? (
                      <div className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-600 mr-2"></div>
                        Loading project members...
                      </div>
                    ) : !formData.project_id ? (
                      <div className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-500">
                        Please select a project first
                      </div>
                    ) : projectMembers.length === 0 ? (
                      <div className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-500">
                        No members found in selected project
                      </div>
                    ) : (
                      <select
                        value={formData.evaluatee_id}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            evaluatee_id: e.target.value,
                          })
                        }
                        className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                          formErrors.evaluatee_id
                            ? "border-red-300"
                            : "border-gray-300"
                        }`}
                      >
                        <option value="">Select a team member</option>
                        {projectMembers.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.first_name} {member.last_name} (
                            {member.email})
                          </option>
                        ))}
                      </select>
                    )}
                    {formErrors.evaluatee_id && (
                      <p className="mt-1 text-sm text-red-600">
                        {formErrors.evaluatee_id}
                      </p>
                    )}
                  </div>
                )}

                {/* Self-assessment notice */}
                {formData.type === "self" && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center">
                      <User className="h-5 w-5 text-green-600 mr-3" />
                      <div>
                        <p className="text-sm font-medium text-green-800">
                          Self Assessment
                        </p>
                        <p className="text-sm text-green-700">
                          You will be evaluating yourself for this assessment.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Comments *
                  </label>
                  <textarea
                    value={formData.comments}
                    onChange={(e) =>
                      setFormData({ ...formData, comments: e.target.value })
                    }
                    rows={4}
                    className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none ${
                      formErrors.comments ? "border-red-300" : "border-gray-300"
                    }`}
                    placeholder="Provide detailed feedback and comments"
                  />
                  {formErrors.comments && (
                    <p className="mt-1 text-sm text-red-600">
                      {formErrors.comments}
                    </p>
                  )}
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
                onClick={handleCreateAssessment}
                disabled={isSubmitting}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Creating...
                  </>
                ) : (
                  "Create Assessment"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Assessment Modal */}
      {showEditModal && selectedAssessment && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Edit Assessment
              </h3>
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

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Assessment Type *
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value as any })
                    }
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="peer">Peer Review</option>
                    <option value="self">Self Assessment</option>
                    <option value="supervisor">Supervisor Review</option>
                    <option value="instructor">Admin Review</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Comments *
                  </label>
                  <textarea
                    value={formData.comments}
                    onChange={(e) =>
                      setFormData({ ...formData, comments: e.target.value })
                    }
                    rows={4}
                    className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none ${
                      formErrors.comments ? "border-red-300" : "border-gray-300"
                    }`}
                    placeholder="Provide detailed feedback and comments"
                  />
                  {formErrors.comments && (
                    <p className="mt-1 text-sm text-red-600">
                      {formErrors.comments}
                    </p>
                  )}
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
                onClick={handleUpdateAssessment}
                disabled={isSubmitting}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Updating...
                  </>
                ) : (
                  "Update Assessment"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssessmentPage;
