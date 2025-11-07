import React from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Users,
  CheckCircle,
  Clock,
  AlertTriangle,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  UserPlus,
} from "lucide-react";
import { Project } from "../../types";
import { format } from "date-fns";

interface ProjectCardProps {
  project: Project;
  onEdit?: (project: Project) => void;
  onDelete?: (project: Project) => void;
  onAddMember?: (project: Project) => void;
  showActions?: boolean;
}

const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  onEdit,
  onDelete,
  onAddMember,
  showActions = true,
}) => {
  const [showDropdown, setShowDropdown] = React.useState(false);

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

  const getProgressPercentage = () => {
    if (!project.tasks || project.tasks.length === 0) return 0;
    const completedTasks = project.tasks.filter(
      (task) => task.status === "done"
    ).length;
    return Math.round((completedTasks / project.tasks.length) * 100);
  };

  const isOverdue = () => {
    return new Date(project.endDate) < new Date() && project.status !== "done";
  };

  const getDaysRemaining = () => {
    const endDate = new Date(project.endDate);
    const today = new Date();
    const diffTime = endDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const progress = getProgressPercentage();
  const daysRemaining = getDaysRemaining();

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-200 overflow-hidden">
      {/* Header */}
      <div className="p-6 pb-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <Link
              to={`/projects/${project.id}`}
              className="text-xl font-semibold text-gray-900 hover:text-blue-600 transition-colors line-clamp-2"
            >
              {project.title}
            </Link>
            <span className="text-gray-600 text-sm font-medium bg-gray-100 px-2 py-1 rounded">
              {project.projectArea}
            </span>
            <p className="text-gray-600 mt-2 line-clamp-2">
              {project.description}
            </p>
          </div>

          {showActions && (
            <div className="relative ml-4">
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <MoreVertical className="h-4 w-4" />
              </button>

              {showDropdown && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                  <div className="py-2">
                    <Link
                      to={`/projects/${project.id}`}
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setShowDropdown(false)}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </Link>
                    {onEdit && (
                      <button
                        onClick={() => {
                          onEdit(project);
                          setShowDropdown(false);
                        }}
                        className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Project
                      </button>
                    )}
                    {onAddMember && (
                      <button
                        onClick={() => {
                          onAddMember(project);
                          setShowDropdown(false);
                        }}
                        className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <UserPlus className="h-4 w-4 mr-2" />
                        Add Member
                      </button>
                    )}
                    {onDelete && (
                      <button
                        onClick={() => {
                          onDelete(project);
                          setShowDropdown(false);
                        }}
                        className="w-full flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Project
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Status and Progress */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <span
              className={`px-3 py-1 text-xs font-medium rounded-full border ${getStatusColor(
                project.status
              )}`}
            >
              {project.status.replace("_", " ").toUpperCase()}
            </span>
            {isOverdue() && (
              <div className="flex items-center text-red-600">
                <AlertTriangle className="h-4 w-4 mr-1" />
                <span className="text-xs font-medium">Overdue</span>
              </div>
            )}
          </div>

          <div className="text-right">
            <div className="text-sm font-medium text-gray-900">
              {progress}% Complete
            </div>
            <div className="w-24 bg-gray-200 rounded-full h-2 mt-1">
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
        </div>

        {/* Dates */}
        <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
          <div className="flex items-center">
            <Calendar className="h-4 w-4 mr-1" />
            <span>
              {format(new Date(project.startDate), "MMM dd")} -{" "}
              {format(new Date(project.endDate), "MMM dd, yyyy")}
            </span>
          </div>
          <div className="flex items-center">
            <Clock className="h-4 w-4 mr-1" />
            <span>
              {daysRemaining > 0
                ? `${daysRemaining} days left`
                : daysRemaining === 0
                ? "Due today"
                : `${Math.abs(daysRemaining)} days overdue`}
            </span>
          </div>
        </div>

        {/* Members */}
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <Users className="h-4 w-4 text-gray-400 mr-2" />
            <div className="flex -space-x-2">
              {project.members.slice(0, 4).map((member, index) => (
                <div
                  key={index}
                  className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white text-xs font-medium flex items-center justify-center border-2 border-white shadow-sm"
                  title={`${member.firstName} ${member.lastName}`}
                >
                  {member.firstName[0]}
                  {member.lastName[0]}
                </div>
              ))}
              {project.members.length > 4 && (
                <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 text-xs font-medium flex items-center justify-center border-2 border-white">
                  +{project.members.length - 4}
                </div>
              )}
            </div>
            <span className="ml-3 text-sm text-gray-500">
              {project.members.length} member
              {project.members.length !== 1 ? "s" : ""}
            </span>
          </div>

          {/* Task count */}
          <div className="flex items-center text-sm text-gray-500">
            <CheckCircle className="h-4 w-4 mr-1" />
            <span>
              {project.tasks?.filter((t) => t.status === "done").length || 0}/
              {project.tasks?.length || 0} tasks
            </span>
          </div>
        </div>
      </div>

      {/* Footer with quick actions */}
      <div className="px-6 py-3 bg-gray-50 border-t border-gray-100">
        <div className="flex items-center justify-between">
          <div className="text-xs text-gray-500">
            Updated {format(new Date(project.updatedAt), "MMM dd, yyyy")}
          </div>
          <Link
            to={`/projects/${project.id}`}
            className="text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
          >
            View Project →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ProjectCard;
