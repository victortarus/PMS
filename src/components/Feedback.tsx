import React, { useEffect, useState } from "react";
import {
  getFeedbacks,
  createFeedback,
  deleteFeedback,
  Feedback,
} from "../services/feedbackService";
import { projectsService } from "../services/projects";
import { useAuth } from "../context/AuthContext";
import {
  Send,
  Trash2,
  MessageSquare,
  User,
  Clock,
  Plus,
  Search,
  Filter,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  MessageCircle,
  Users,
  Calendar,
  Star,
  Reply,
  MoreVertical,
  Edit,
  Heart,
  Share,
  X,
  Eye,
  ArrowRight,
} from "lucide-react";
import { format } from "date-fns";

interface Project {
  id: string;
  title: string;
  description: string;
  status: string;
  members: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    roleInProject: string;
  }>;
  tasks: Array<{
    id: string;
    title: string;
    description: string;
    assignee_id: string;
    assignee: {
      firstName: string;
      lastName: string;
      email: string;
    };
  }>;
}

const FeedbackPage: React.FC = () => {
  const { user, hasPermission } = useAuth();
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [filteredFeedback, setFilteredFeedback] = useState<Feedback[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [receiverId, setReceiverId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [taskId, setTaskId] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<"all" | "sent" | "received">(
    "all"
  );
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(
    null
  );
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<
    Array<{
      id: string;
      name: string;
      email: string;
    }>
  >([]);
  const [availableTasks, setAvailableTasks] = useState<
    Array<{
      id: string;
      title: string;
      description: string;
    }>
  >([]);

  // Fetch feedback
  useEffect(() => {
    fetchFeedback();
    fetchProjects();
  }, []);

  // Update available users and tasks when project changes
  useEffect(() => {
    if (projectId) {
      const selectedProject = projects.find((p) => p.id === projectId);
      if (selectedProject) {
        // Set available users from project members
        const users = selectedProject.members.map((member) => ({
          id: member.id,
          name: `${member.firstName} ${member.lastName}`.trim(),
          email: member.email,
        }));
        setAvailableUsers(users);

        // Set available tasks from project tasks
        const tasks = selectedProject.tasks.map((task) => ({
          id: task.id,
          title: task.title,
          description: task.description,
        }));
        setAvailableTasks(tasks);
      }
    } else {
      setAvailableUsers([]);
      setAvailableTasks([]);
    }
  }, [projectId, projects]);

  // Filter feedback based on search and filter type
  useEffect(() => {
    let filtered = feedback;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (f) =>
          f.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
          // Search on sender's or receiver's name if available
          (f.sender &&
            (typeof f.sender === "string"
              ? f.sender.toLowerCase().includes(searchTerm.toLowerCase())
              : `${f.sender.first_name || ""} ${f.sender.last_name || ""}`
                  .toLowerCase()
                  .includes(searchTerm.toLowerCase()))) ||
          (f.receiver &&
            (typeof f.receiver === "string"
              ? f.receiver.toLowerCase().includes(searchTerm.toLowerCase())
              : `${f.receiver.first_name || ""} ${f.receiver.last_name || ""}`
                  .toLowerCase()
                  .includes(searchTerm.toLowerCase())))
      );
    }

    // Apply type filter
    if (filterType !== "all" && user) {
      filtered = filtered.filter((f) =>
        filterType === "sent"
          ? f.sender_id === user.id.toString() ||
            f.sender_id === user.id.toString()
          : f.receiver_id === user.id.toString() ||
            f.receiver_id === user.id.toString()
      );
    }

    setFilteredFeedback(filtered);
  }, [feedback, searchTerm, filterType, user]);

  const fetchProjects = async () => {
    try {
      setProjectsLoading(true);
      const response = await projectsService.getAllProjects();
      // Extract projects from the API response structure
      const projectsData = response.data || [];
      setProjects(projectsData);
    } catch (err: any) {
      console.error("Failed to load projects:", err);
      setError("Failed to load projects");
    } finally {
      setProjectsLoading(false);
    }
  };

  const fetchFeedback = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getFeedbacks();
      // Handle both nested and direct response formats
      const feedbackData = data.feedback || data;
      setFeedback(Array.isArray(feedbackData) ? feedbackData : []);
    } catch (err: any) {
      setError(err.message || "Failed to load feedback");
    } finally {
      setLoading(false);
    }
  };

  const handleAddFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !receiverId || !user || !projectId) return;

    try {
      setSubmitting(true);
      const response = await createFeedback({
        project_id: projectId,
        task_id: taskId || undefined,
        sender_id: user.id.toString(),
        receiver_id: receiverId,
        message: newMessage.trim(),
      });

      // Handle both nested and direct response formats
      const newFeedback = response || response;
      setFeedback((prev) => [newFeedback, ...prev]);
      setNewMessage("");
      setReceiverId("");
      setProjectId("");
      setTaskId("");
      setShowCreateForm(false);
    } catch (err: any) {
      setError(err.message || "Failed to send feedback");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this feedback?")) {
      return;
    }

    try {
      await deleteFeedback(id);
      setFeedback((prev) => prev.filter((f) => f.id !== id));
    } catch (err: any) {
      setError(err.message || "Failed to delete feedback");
    }
  };

  const getFeedbackTypeColor = (senderId: string) => {
    if (!user) return "bg-gray-100 text-gray-800";
    const currentUserId = user.id.toString();
    return senderId === currentUserId
      ? "bg-blue-100 text-blue-800"
      : "bg-green-100 text-green-800";
  };

  const getFeedbackStats = () => {
    const total = feedback.length;
    const currentUserId = user?.id.toString();
    const sent = feedback.filter(
      (f) => (f.senderId || f.sender_id) === currentUserId
    ).length;
    const received = feedback.filter(
      (f) => (f.receiverId || f.receiver_id) === currentUserId
    ).length;
    return { total, sent, received };
  };

  const handleViewDetails = (feedback: Feedback) => {
    setSelectedFeedback(feedback);
    setShowDetailsModal(true);
  };

  const closeDetailsModal = () => {
    setSelectedFeedback(null);
    setShowDetailsModal(false);
  };

  // Helper function to get sender name
  const getSenderName = (feedback: Feedback) => {
    if (!feedback.sender) return "Unknown User";
    if (typeof feedback.sender === "string") return feedback.sender;
    return (
      `${feedback.sender.first_name || ""} ${
        feedback.sender.last_name || ""
      }`.trim() || "Unknown User"
    );
  };

  // Helper function to get receiver name
  const getReceiverName = (feedback: Feedback) => {
    if (!feedback.receiver) return "Unknown User";
    if (typeof feedback.receiver === "string") return feedback.receiver;
    return (
      `${feedback.receiver.first_name || ""} ${
        feedback.receiver.last_name || ""
      }`.trim() || "Unknown User"
    );
  };

  // Helper function to get sender initial
  const getSenderInitial = (feedback: Feedback) => {
    const senderName = getSenderName(feedback);
    return senderName.charAt(0).toUpperCase();
  };

  // Helper function to get receiver initial
  const getReceiverInitial = (feedback: Feedback) => {
    const receiverName = getReceiverName(feedback);
    return receiverName.charAt(0).toUpperCase();
  };

  // Helper function to get project name
  const getProjectName = (feedback: Feedback) => {
    if (!feedback.project) return "Unknown Project";
    if (typeof feedback.project === "string") return feedback.project;
    return (
      feedback.project.title || feedback.project.title || "Unknown Project"
    );
  };

  const stats = getFeedbackStats();

  if (!hasPermission("feedback.read")) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <MessageSquare className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Access Denied
          </h1>
          <p className="text-gray-600">
            You don't have permission to view feedback.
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
            <MessageSquare className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Feedback Center
            </h1>
            <p className="text-gray-500 mt-1">
              Manage project feedback and team communication
            </p>
          </div>
        </div>

        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <button
            onClick={fetchFeedback}
            disabled={loading}
            className="flex items-center px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>

          {hasPermission("feedback.create") && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Feedback
            </button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <MessageCircle className="h-5 w-5 text-blue-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">
                Total Feedback
              </p>
              <p className="text-xl font-bold text-gray-900">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <Send className="h-5 w-5 text-green-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Sent</p>
              <p className="text-xl font-bold text-gray-900">{stats.sent}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Reply className="h-5 w-5 text-purple-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Received</p>
              <p className="text-xl font-bold text-gray-900">
                {stats.received}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search feedback..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full sm:w-64 pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Filter Type */}
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Feedback</option>
              <option value="sent">Sent by Me</option>
              <option value="received">Received by Me</option>
            </select>
          </div>

          {/* Clear Filters */}
          {(searchTerm || filterType !== "all") && (
            <button
              onClick={() => {
                setSearchTerm("");
                setFilterType("all");
              }}
              className="flex items-center px-3 py-2 text-sm text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center">
          <AlertCircle className="h-5 w-5 text-red-600 mr-3" />
          <span className="text-red-700">{error}</span>
          <button
            onClick={() => setError(null)}
            className="ml-auto text-red-600 hover:text-red-700"
          >
            ×
          </button>
        </div>
      )}

      {/* Feedback List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              Feedback Messages
            </h3>
            <span className="text-sm text-gray-500">
              {filteredFeedback.length} message
              {filteredFeedback.length !== 1 ? "s" : ""}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
          </div>
        ) : filteredFeedback.length > 0 ? (
          <div className="divide-y divide-gray-100">
            {filteredFeedback.map((f) => (
              <div
                key={f.id}
                className="p-6 hover:bg-gray-50 transition-colors cursor-pointer"
                onClick={() => handleViewDetails(f)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4 flex-1">
                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white text-sm font-medium flex items-center justify-center">
                      {getSenderInitial(f)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="font-medium text-gray-900">
                          {(f.sender_id || f.sender_id) === user?.id.toString()
                            ? "You"
                            : getSenderName(f)}
                        </span>
                        <ArrowRight className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-700">
                          {(f.receiver_id || f.receiver_id) ===
                          user?.id.toString()
                            ? "You"
                            : getReceiverName(f)}
                        </span>
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${getFeedbackTypeColor(
                            f.sender_id || f.sender_id
                          )}`}
                        >
                          {(f.sender_id || f.sender_id) === user?.id.toString()
                            ? "Sent"
                            : "Received"}
                        </span>
                      </div>

                      <p className="text-gray-800 mb-3 leading-relaxed line-clamp-2">
                        {f.message}
                      </p>

                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 mr-1" />
                          <span>
                            {format(
                              new Date(
                                f.created_at || f.created_at || Date.now()
                              ),
                              "MMM dd, yyyy HH:mm"
                            )}
                          </span>
                        </div>
                        <div className="flex items-center">
                          <MessageSquare className="h-4 w-4 mr-1" />
                          <span>Project: {getProjectName(f)}</span>
                        </div>
                        {(f.task_id || f.task_id) && (
                          <div className="flex items-center">
                            <CheckCircle className="h-4 w-4 mr-1" />
                            <span>
                              Task: {(f.task_id || f.task_id).slice(0, 8)}...
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2 ml-4">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewDetails(f);
                      }}
                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {hasPermission("feedback.delete") &&
                      (f.sender_id || f.sender_id) === user?.id.toString() && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(f.id);
                          }}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Feedback"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-6" />
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              {searchTerm || filterType !== "all"
                ? "No feedback found"
                : "No feedback yet"}
            </h3>
            <p className="text-gray-600 mb-6">
              {searchTerm || filterType !== "all"
                ? "Try adjusting your search criteria"
                : "Be the first to share feedback with your team!"}
            </p>
            {hasPermission("feedback.create") && (
              <button
                onClick={() => setShowCreateForm(true)}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Create Feedback
              </button>
            )}
          </div>
        )}
      </div>

      {/* Feedback Details Modal */}
      {showDetailsModal && selectedFeedback && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-3xl max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Feedback Details
              </h3>
              <button
                onClick={closeDetailsModal}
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
                    Participants
                  </h4>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white text-sm font-medium flex items-center justify-center">
                        {getSenderInitial(selectedFeedback)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {getSenderName(selectedFeedback)}
                        </p>
                        <p className="text-sm text-gray-500">Sender</p>
                      </div>
                    </div>

                    <ArrowRight className="h-5 w-5 text-gray-400" />

                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-green-600 text-white text-sm font-medium flex items-center justify-center">
                        {getReceiverInitial(selectedFeedback)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {getReceiverName(selectedFeedback)}
                        </p>
                        <p className="text-sm text-gray-500">Receiver</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Message */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-3">
                    Message
                  </h4>
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                      {selectedFeedback.message}
                    </p>
                  </div>
                </div>

                {/* Project & Task Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-3">
                      Project
                    </h4>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                          <MessageSquare className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium text-blue-900">
                            {getProjectName(selectedFeedback)}
                          </p>
                          <p className="text-sm text-blue-600">
                            ID:{" "}
                            {selectedFeedback.project_id ||
                              selectedFeedback.project_id}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {(selectedFeedback.task_id || selectedFeedback.task_id) && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 mb-3">
                        Task
                      </h4>
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          </div>
                          <div>
                            <p className="font-medium text-green-900">
                              Task #
                              {(
                                selectedFeedback.task_id ||
                                selectedFeedback.task_id
                              ).slice(0, 8)}
                            </p>
                            <p className="text-sm text-green-600">
                              Full ID:{" "}
                              {selectedFeedback.task_id ||
                                selectedFeedback.task_id}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Metadata */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-3">
                    Details
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">
                        Feedback ID:
                      </span>
                      <span className="text-sm font-mono text-gray-900">
                        {selectedFeedback.id}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Created:</span>
                      <span className="text-sm text-gray-900">
                        {format(
                          new Date(
                            selectedFeedback.created_at ||
                              selectedFeedback.created_at ||
                              Date.now()
                          ),
                          "MMMM dd, yyyy 'at' HH:mm"
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Type:</span>
                      <span
                        className={`text-xs px-2 py-1 rounded-full font-medium ${getFeedbackTypeColor(
                          selectedFeedback.sender_id ||
                            selectedFeedback.sender_id
                        )}`}
                      >
                        {(selectedFeedback.sender_id ||
                          selectedFeedback.sender_id) === user?.id.toString()
                          ? "Sent by You"
                          : "Received by You"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {hasPermission("feedback.delete") &&
                  (selectedFeedback.sender_id || selectedFeedback.sender_id) ===
                    user?.id.toString() && (
                    <button
                      onClick={() => {
                        handleDelete(selectedFeedback.id);
                        closeDetailsModal();
                      }}
                      className="flex items-center px-4 py-2 text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </button>
                  )}
              </div>

              <button
                onClick={closeDetailsModal}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Feedback Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Send Feedback
              </h3>
              <button
                onClick={() => setShowCreateForm(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddFeedback} className="p-6 space-y-6">
              {/* Project Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Project *
                </label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                  disabled={projectsLoading}
                >
                  <option value="">
                    {projectsLoading
                      ? "Loading projects..."
                      : "Select a project"}
                  </option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Receiver Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Recipient *
                </label>
                <select
                  value={receiverId}
                  onChange={(e) => setReceiverId(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                  disabled={!projectId}
                >
                  <option value="">
                    {!projectId
                      ? "Select a project first"
                      : "Select a recipient"}
                  </option>
                  {availableUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.email})
                    </option>
                  ))}
                </select>
              </div>

              {/* Task Selection (Optional) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Task (Optional)
                </label>
                <select
                  value={taskId}
                  onChange={(e) => setTaskId(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={!projectId}
                >
                  <option value="">
                    {!projectId
                      ? "Select a project first"
                      : "Select a task (optional)"}
                  </option>
                  {availableTasks.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Message */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Feedback Message *
                </label>
                <textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Write your feedback message..."
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  required
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Send Feedback
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeedbackPage;
