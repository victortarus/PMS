import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Users,
  CheckCircle,
  Clock,
  AlertTriangle,
  Edit,
  Trash2,
  Plus,
  MoreVertical,
  User,
  Target,
  Activity,
  FileText,
  MessageSquare,
  X,
  UserPlus,
  UserMinus,
} from "lucide-react";
import { Project, Task } from "../../types";
import { projectsService } from "../../services/projects";
import { useAuth } from "../../context/AuthContext";
import { format } from "date-fns";
import ProjectForm from "./ProjectForm";
import TaskForm from "./TaskForm";
import AddMemberModal from "./AddMemberModal";

const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "tasks" | "members">(
    "overview"
  );

  useEffect(() => {
    if (id) {
      fetchProjectDetails();
    }
  }, [id]);

  const fetchProjectDetails = async () => {
    try {
      setLoading(true);
      const [projectData, tasksData] = await Promise.all([
        projectsService.getProject(id!),
        // projectsService.getTasks({ project_id: id, per_page: 100 }),
      ]);

      setProject(projectData);
      // setTasks(tasksData.data);
    } catch (err: any) {
      setError(err.message || "Failed to load project details");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProject = async (data: any) => {
    try {
      await projectsService.updateProject(data);
      await fetchProjectDetails();
      setShowEditForm(false);
    } catch (err: any) {
      console.error("Failed to update project:", err);
    }
  };

  const handleDeleteProject = async () => {
    if (
      !project ||
      !window.confirm(
        "Are you sure you want to delete this project? This action cannot be undone."
      )
    ) {
      return;
    }

    try {
      await projectsService.deleteProject(project.id);
      navigate("/projects");
    } catch (err: any) {
      console.error("Failed to delete project:", err);
    }
  };

  const handleCreateTask = async (data: any) => {
    try {
      await projectsService.createTask({ ...data, projectId: project!.id });
      await fetchProjectDetails();
      setShowTaskForm(false);
    } catch (err: any) {
      console.error("Failed to create task:", err);
    }
  };

  const handleUpdateTask = async (data: any) => {
    try {
      await projectsService.updateTask(data);
      await fetchProjectDetails();
      setShowTaskForm(false);
      setSelectedTask(null);
    } catch (err: any) {
      console.error("Failed to update task:", err);
    }
  };

  const handleAddMember = async (memberData: any) => {
    try {
      await projectsService.addProjectMember(
        project!.id,
        memberData.userId,
        memberData.roleInProject
      );
      await fetchProjectDetails();
      setShowAddMemberModal(false);
    } catch (err: any) {
      console.error("Failed to add member:", err);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (
      !window.confirm(
        "Are you sure you want to remove this member from the project?"
      )
    ) {
      return;
    }

    try {
      await projectsService.removeProjectMember(project!.id, memberId);
      await fetchProjectDetails();
    } catch (err: any) {
      console.error("Failed to remove member:", err);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "done":
        return "bg-green-100 text-green-800 border-green-200";
      case "doing":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "todo":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case "high":
        return "bg-red-100 text-red-800 border-red-200";
      case "medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "low":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getProgressPercentage = () => {
    if (!tasks || tasks.length === 0) return 0;
    const completedTasks = tasks.filter(
      (task) => task.status === "done"
    ).length;
    return Math.round((completedTasks / tasks.length) * 100);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            {error || "Project not found"}
          </h2>
          <button
            onClick={() => navigate("/projects")}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Back to Projects
          </button>
        </div>
      </div>
    );
  }

  const progress = getProgressPercentage();
  const isOverdue =
    new Date(project.endDate) < new Date() && project.status !== "done";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <button
            onClick={() => navigate("/projects")}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg mr-4"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {project.title}
            </h1>
            {/* <p className="text-gray-500 mt-1">{project.description}</p> */}
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {hasPermission("projects.update") && (
            <button
              onClick={() => setShowEditForm(true)}
              className="flex items-center px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </button>
          )}
          {hasPermission("projects.delete") && (
            <button
              onClick={handleDeleteProject}
              className="flex items-center px-4 py-2 text-red-600 bg-white border border-red-300 rounded-lg hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Status</p>
              <span
                className={`inline-block px-3 py-1 text-xs font-medium rounded-full border mt-2 ${getStatusColor(
                  project.status
                )}`}
              >
                {project.status.replace("_", " ").toUpperCase()}
              </span>
            </div>
            <Target className="h-8 w-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Progress</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {progress}%
              </p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
            <div
              className={`h-2 rounded-full transition-all duration-300 ${
                progress === 100
                  ? "bg-green-500"
                  : progress >= 50
                  ? "bg-blue-500"
                  : "bg-yellow-500"
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Tasks</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {tasks.filter((t) => t.status === "done").length}/{tasks.length}
              </p>
            </div>
            <Activity className="h-8 w-8 text-purple-500" />
          </div>
        </div> */}

        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Team</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {project.members.length}
              </p>
            </div>
            <Users className="h-8 w-8 text-indigo-500" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: "overview", label: "Overview", icon: FileText },
              // { id: "tasks", label: "Tasks", icon: CheckCircle },
              { id: "members", label: "Team", icon: Users },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* Project Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Project Details
                  </h3>
                  <p>{project.description}</p>
                  <div className="space-y-3 mt-4">
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 text-gray-400 mr-3" />
                      <span className="text-sm text-gray-600">
                        {format(new Date(project.startDate), "MMM dd, yyyy")} -{" "}
                        {format(new Date(project.endDate), "MMM dd, yyyy")}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <Clock className="h-4 w-4 text-gray-400 mr-3" />
                      <span className="text-sm text-gray-600">
                        Created{" "}
                        {format(new Date(project.createdAt), "MMM dd, yyyy")}
                      </span>
                    </div>
                    {isOverdue && (
                      <div className="flex items-center text-red-600">
                        <AlertTriangle className="h-4 w-4 mr-3" />
                        <span className="text-sm font-medium">
                          Project is overdue
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Quick Stats
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">
                        Total Tasks:
                      </span>
                      <span className="text-sm font-medium">
                        {tasks.length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Completed:</span>
                      <span className="text-sm font-medium text-green-600">
                        {tasks.filter((t) => t.status === "done").length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">
                        In Progress:
                      </span>
                      <span className="text-sm font-medium text-blue-600">
                        {tasks.filter((t) => t.status === "doing").length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">To Do:</span>
                      <span className="text-sm font-medium text-yellow-600">
                        {tasks.filter((t) => t.status === "todo").length}
                      </span>
                    </div>
                  </div>
                </div> */}
              </div>
            </div>
          )}

          {activeTab === "tasks" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Tasks</h3>
                {hasPermission("project.create") && (
                  <button
                    onClick={() => setShowTaskForm(true)}
                    className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Task
                  </button>
                )}
              </div>

              {/* Kanban Board */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {["todo", "doing", "done"].map((status) => (
                  <div
                    key={status}
                    className="bg-gray-50 rounded-lg shadow-sm p-4 flex flex-col max-h-[70vh]"
                  >
                    <h4 className="text-base font-semibold text-gray-700 mb-4 border-b pb-2">
                      {status.replace("_", " ").toUpperCase()}
                    </h4>

                    <div className="space-y-3 overflow-y-auto pr-1">
                      {tasks
                        .filter((task) => task.status === status)
                        .map((task) => (
                          <div
                            key={task.id}
                            className="bg-white rounded-lg p-4 shadow hover:shadow-md transition"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <h5 className="font-medium text-gray-900">
                                  {task.title}
                                </h5>
                                <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                                  {task.description}
                                </p>
                                <div className="flex items-center mt-2 flex-wrap gap-2">
                                  <span
                                    className={`px-2 py-1 text-xs font-medium rounded-full border ${getPriorityColor(
                                      task.priority
                                    )}`}
                                  >
                                    {task.priority.toUpperCase()}
                                  </span>
                                  {task.assignee && (
                                    <div className="flex items-center text-sm text-gray-500">
                                      <User className="h-3 w-3 mr-1" />
                                      {task.assignee.firstName}{" "}
                                      {task.assignee.lastName}
                                    </div>
                                  )}
                                  {task.due_date && (
                                    <div className="flex items-center text-sm text-gray-500">
                                      <Calendar className="h-3 w-3 mr-1" />
                                      {format(
                                        new Date(task.due_date),
                                        "MMM dd"
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                              {hasPermission("tasks.update") && (
                                <button
                                  onClick={() => {
                                    setSelectedTask(task);
                                    setShowTaskForm(true);
                                  }}
                                  className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
                                >
                                  <Edit className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}

                      {/* Empty State */}
                      {tasks.filter((task) => task.status === status).length ===
                        0 && (
                        <div className="text-center py-6 text-gray-400 text-sm">
                          No tasks
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "members" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Team Members
                </h3>
                {hasPermission("projects.update") && (
                  <button
                    onClick={() => setShowAddMemberModal(true)}
                    className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    Add Member
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {project.members.map((member, index) => {
                  // Choose color based on role
                  const roleColor =
                    member.roleInProject === "client"
                      ? "text-blue-600 bg-blue-100"
                      : member.roleInProject === "mentor" ||
                        member.roleInProject === "staff"
                      ? "text-purple-600 bg-purple-100"
                      : member.roleInProject === "member"
                      ? "text-green-600 bg-green-100"
                      : "text-gray-600 bg-gray-100"; // fallback

                  return (
                    <div key={index} className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center flex-1">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white text-sm font-medium flex items-center justify-center mr-3">
                            {member.firstName[0]}
                            {member.lastName[0]}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">
                              {member.firstName} {member.lastName}
                            </h4>

                            {/* Role with color coding */}
                            <p
                              className={`inline-block px-2 py-0.5 text-sm font-medium rounded-full ${roleColor}`}
                            >
                              {member.roleInProject}
                            </p>

                            <p className="text-sm text-gray-500">
                              {member.email}
                            </p>
                          </div>
                        </div>

                        {hasPermission("projects.update") && (
                          <button
                            onClick={() => handleRemoveMember(member.id)}
                            className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Remove member"
                          >
                            <UserMinus className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Empty State */}
              {project.members.length === 0 && (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h4 className="text-lg font-medium text-gray-900 mb-2">
                    No team members
                  </h4>
                  <p className="text-gray-500 mb-4">
                    Start building your team by adding members to this project.
                  </p>
                  {hasPermission("projects.update") && (
                    <button
                      onClick={() => setShowAddMemberModal(true)}
                      className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 mx-auto"
                    >
                      <UserPlus className="h-4 w-4 mr-2" />
                      Add First Member
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showEditForm && (
        <ProjectForm
          project={project}
          isOpen={showEditForm}
          onClose={() => setShowEditForm(false)}
          onSubmit={handleUpdateProject}
        />
      )}

      {showTaskForm && (
        <TaskForm
          task={selectedTask || undefined}
          projectId={project.id}
          isOpen={showTaskForm}
          onClose={() => {
            setShowTaskForm(false);
            setSelectedTask(null);
          }}
          onSubmit={selectedTask ? handleUpdateTask : handleCreateTask}
        />
      )}

      {showAddMemberModal && (
        <AddMemberModal
          isOpen={showAddMemberModal}
          onClose={() => setShowAddMemberModal(false)}
          onSubmit={handleAddMember}
          projectId={project.id}
        />
      )}
    </div>
  );
};

export default ProjectDetail;
