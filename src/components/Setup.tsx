import React, { useState, useEffect, useCallback } from "react";
import {
  ChevronRight,
  ChevronLeft,
  Check,
  Users,
  Calendar,
  AlertCircle,
  Loader2,
  Target,
  BookOpen,
  Award,
  Sparkles,
  ArrowRight,
  CheckCircle,
  Clock,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  setupService,
  getProjectStatusColor,
  JoinProjectResponse,
} from "../services/setupService";
import { projectsService } from "../services/projects";
import { Project } from "../types";
import { useAuth } from "../context/AuthContext";

export default function ProjectSelectionStepper() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedProjects, setSelectedProjects] = useState<Project[]>([]);
  const [availableProjects, setAvailableProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joinResult, setJoinResult] = useState<JoinProjectResponse | null>(
    null
  );

  const { user } = useAuth();
  const userId = user?.id;

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await projectsService.getProjects({
        page: 1,
        per_page: 100,
        sort_by: "created_at",
        sort_order: "desc",
      });
      setAvailableProjects(response.data || []);
    } catch (err) {
      console.error("Error fetching projects:", err);
      setError("Failed to load projects. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const steps = [
    {
      id: 0,
      title: "Welcome",
      subtitle: "Let's get you started",
      icon: Sparkles,
      color: "from-blue-500 to-purple-600",
    },
    {
      id: 1,
      title: "Select Projects",
      subtitle: "Choose projects to join",
      icon: Target,
      color: "from-green-500 to-blue-600",
    },
    {
      id: 2,
      title: "Review & Join",
      subtitle: "Confirm your selections",
      icon: CheckCircle,
      color: "from-purple-500 to-pink-600",
    },
  ];

  const handleNext = useCallback(() => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    }
  }, [currentStep, steps.length]);

  const handlePrevious = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  }, [currentStep]);

  const handleProjectSelect = useCallback((project: Project) => {
    setSelectedProjects((prev) => {
      if (prev.some((p) => p.id === project.id)) {
        return prev.filter((p) => p.id !== project.id);
      }
      return [...prev, project];
    });
  }, []);

  const handleJoinProjects = useCallback(async () => {
    if (!userId || selectedProjects.length === 0) {
      setError("User ID and at least one project selection are required.");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      let roleInProject;
      const storedRole = localStorage.getItem("roleInProject");

      if (storedRole === "student") {
        roleInProject = "member";
      } else if (storedRole === "staff") {
        roleInProject = "staff";
      } else if (storedRole === "mentor") {
        roleInProject = "mentor";
      }

      const projectIds = selectedProjects.map((project) => project.id);
      const result = await setupService.joinProjects(
        projectIds,
        userId.toString(),
        roleInProject
      );

      setJoinResult(result);
      navigate("/projects");
    } catch (err) {
      setError("Failed to join projects. Please try again.");
      console.error("Error joining projects:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedProjects, userId, navigate]);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return <CheckCircle className="w-4 h-4" />;
      case "in_progress":
        return <Clock className="w-4 h-4" />;
      default:
        return <Target className="w-4 h-4" />;
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="text-center py-16">
            <div className="mb-12">
              <div className="relative w-32 h-32 mx-auto mb-8">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full animate-pulse opacity-20"></div>
                <div className="relative w-32 h-32 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-2xl">
                  <Sparkles className="w-16 h-16 text-white" />
                </div>
              </div>
              <h2 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">
                Welcome to Secure PMS
              </h2>
              <p className="text-gray-600 text-xl max-w-2xl mx-auto leading-relaxed">
                Join exciting projects and collaborate with talented teams.
                Select projects to kickstart your development journey.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-12">
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-4 mx-auto">
                  <Target className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-800 mb-2">
                  Choose Projects
                </h3>
                <p className="text-gray-600 text-sm">
                  Select projects that match your interests
                </p>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mb-4 mx-auto">
                  <Users className="w-6 h-6 text-green-600" />
                </div>
                <h3 className="font-semibold text-gray-800 mb-2">Join Teams</h3>
                <p className="text-gray-600 text-sm">
                  Collaborate with team members and contribute to success
                </p>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mb-4 mx-auto">
                  <Award className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="font-semibold text-gray-800 mb-2">
                  Achieve Goals
                </h3>
                <p className="text-gray-600 text-sm">
                  Complete tasks and milestones to reach project objectives
                </p>
              </div>
            </div>

            <button
              onClick={handleNext}
              className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-10 py-4 rounded-xl font-semibold hover:from-blue-600 hover:to-purple-700 transition-all duration-300 flex items-center gap-3 mx-auto shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              Get Started <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        );

      case 1:
        return (
          <div className="py-8">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold text-gray-800 mb-3">
                Choose Your Projects
              </h2>
              <p className="text-gray-600 text-lg">
                Select the projects you'd like to join and contribute to
              </p>
              {selectedProjects.length > 0 && (
                <div className="mt-4 inline-flex items-center px-4 py-2 bg-blue-50 rounded-full">
                  <CheckCircle className="w-4 h-4 text-blue-600 mr-2" />
                  <span className="text-blue-700 font-medium">
                    {selectedProjects.length} project
                    {selectedProjects.length === 1 ? "" : "s"} selected
                  </span>
                </div>
              )}
            </div>

            {error && (
              <div className="max-w-4xl mx-auto mb-8">
                <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-start gap-4">
                  <AlertCircle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-red-800 mb-1">
                      Error Loading Projects
                    </h3>
                    <p className="text-red-700 mb-3">{error}</p>
                    <button
                      onClick={fetchProjects}
                      className="text-red-600 hover:text-red-700 font-medium text-sm underline"
                    >
                      Try again
                    </button>
                  </div>
                </div>
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
                {[...Array(6)].map((_, i) => (
                  <div
                    key={i}
                    className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 animate-pulse"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 bg-gray-200 rounded-xl"></div>
                      <div className="flex-1">
                        <div className="h-6 bg-gray-200 rounded w-3/4 mb-3"></div>
                        <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                        <div className="h-4 bg-gray-200 rounded w-2/3 mb-4"></div>
                        <div className="flex items-center gap-4">
                          <div className="h-4 bg-gray-200 rounded w-20"></div>
                          <div className="h-4 bg-gray-200 rounded w-24"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
                {availableProjects.map((project) => {
                  const isSelected = selectedProjects.some(
                    (p) => p.id === project.id
                  );
                  const statusColor = getProjectStatusColor(project.status);

                  return (
                    <div
                      key={project.id}
                      onClick={() => handleProjectSelect(project)}
                      className={`relative bg-white rounded-2xl p-6 cursor-pointer transition-all duration-300 border-2 hover:shadow-xl transform hover:scale-105 ${
                        isSelected
                          ? "border-blue-500 shadow-lg ring-4 ring-blue-100"
                          : "border-gray-200 hover:border-gray-300 shadow-lg"
                      }`}
                    >
                      {isSelected && (
                        <div className="absolute -top-2 -right-2 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center shadow-lg">
                          <Check className="w-5 h-5 text-white" />
                        </div>
                      )}

                      <div className="absolute top-4 right-4">
                        <span
                          className={`inline-flex items-center px-3 py-1 text-xs font-medium text-white rounded-full capitalize ${statusColor}`}
                        >
                          {getStatusIcon(project.status)}
                          <span className="ml-1">
                            {project.status.replace("_", " ")}
                          </span>
                        </span>
                      </div>

                      <div className="flex items-start gap-4 mt-2">
                        <div
                          className={`w-14 h-14 rounded-xl flex items-center justify-center ${statusColor}`}
                        >
                          <BookOpen className="w-7 h-7 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-800 mb-2 text-lg leading-tight">
                            {project.title}
                          </h3>
                          <p className="text-gray-600 text-sm mb-4 line-clamp-2 leading-relaxed">
                            {project.description}
                          </p>

                          <p>
                            <span className="text-gray-500 text-xs">
                              Project Number: {project.projectNumber}
                            </span>
                          </p>

                          <p>
                            <span className="text-gray-500 text-xs">
                              Project Area: {project.projectArea}
                            </span>
                          </p>

                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <div className="flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              <span className="font-medium">
                                {project.members?.length || 0} members
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>{formatDate(project.startDate)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!loading && availableProjects.length === 0 && !error && (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <BookOpen className="w-10 h-10 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">
                  No Projects Available
                </h3>
                <p className="text-gray-600">
                  There are no projects available to join at the moment.
                </p>
              </div>
            )}
          </div>
        );

      case 2:
        return (
          <div className="py-8 max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold text-gray-800 mb-3">
                Review Your Selections
              </h2>
              <p className="text-gray-600 text-lg">
                Confirm the projects you want to join
              </p>
            </div>

            {selectedProjects.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Target className="w-10 h-10 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">
                  No Projects Selected
                </h3>
                <p className="text-gray-600 mb-6">
                  Go back to select projects you'd like to join.
                </p>
                <button
                  onClick={handlePrevious}
                  className="bg-blue-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-blue-700 transition-colors"
                >
                  Select Projects
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {selectedProjects.map((project) => (
                  <div
                    key={project.id}
                    className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100"
                  >
                    <div className="flex items-start gap-6 mb-6">
                      <div
                        className={`w-20 h-20 rounded-xl flex items-center justify-center ${getProjectStatusColor(
                          project.status
                        )}`}
                      >
                        <BookOpen className="w-10 h-10 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-3">
                          <h3 className="font-bold text-gray-800 text-2xl">
                            {project.title}
                          </h3>
                          <span
                            className={`inline-flex items-center px-3 py-1 text-xs font-medium text-white rounded-full capitalize ${getProjectStatusColor(
                              project.status
                            )}`}
                          >
                            {getStatusIcon(project.status)}
                            <span className="ml-1">
                              {project.status.replace("_", " ")}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <h4 className="font-semibold text-gray-700 mb-2">
                          Description
                        </h4>
                        <p className="text-gray-600 leading-relaxed">
                          {project.description}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                        <div>
                          <h4 className="font-semibold text-gray-700 mb-2">
                            Project Number
                          </h4>
                          <p className="text-gray-600">
                            {project.projectNumber}
                          </p>
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-700 mb-2">
                            Project Area
                          </h4>
                          <p className="text-gray-600">{project.projectArea}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                        <div>
                          <h4 className="font-semibold text-gray-700 mb-2">
                            Start Date
                          </h4>
                          <div className="flex items-center gap-2 text-gray-600">
                            <Calendar className="w-4 h-4" />
                            <span>{formatDate(project.startDate)}</span>
                          </div>
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-700 mb-2">
                            End Date
                          </h4>
                          <div className="flex items-center gap-2 text-gray-600">
                            <Calendar className="w-4 h-4" />
                            <span>{formatDate(project.endDate)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 border-t">
                        <h4 className="font-semibold text-gray-700 mb-2">
                          Team Size
                        </h4>
                        <div className="flex items-center gap-2 text-gray-600">
                          <Users className="w-4 h-4" />
                          <span>
                            {project.members?.length || 0} team members
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                    <p className="text-red-700">{error}</p>
                  </div>
                )}

                <div className="text-center pt-6">
                  {joinResult ? (
                    <div className="bg-green-50 border border-green-200 rounded-2xl p-8">
                      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckCircle className="w-8 h-8 text-green-600" />
                      </div>
                      <h3 className="text-xl font-semibold text-green-800 mb-2">
                        Successfully Joined Projects!
                      </h3>
                      <p className="text-green-700 mb-4">
                        You've been added to the selected projects.
                      </p>
                      <button
                        onClick={() => navigate("/projects")}
                        className="bg-green-600 text-white px-8 py-3 rounded-xl font-semibold hover:bg-green-700 transition-colors"
                      >
                        Go to Projects
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={handleJoinProjects}
                      disabled={loading}
                      className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-10 py-4 rounded-xl font-semibold hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center gap-3 mx-auto shadow-lg hover:shadow-xl transform hover:scale-105"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Joining Projects...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-5 h-5" />
                          Join Projects
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
            Secure PMS
          </h1>
          <p className="text-gray-600 text-lg">
            Project Management & Collaboration Platform
          </p>
        </div>

        <div className="flex items-center justify-center mb-12">
          <div className="flex items-center space-x-8">
            {steps.map((step, index) => {
              const StepIcon = step.icon;
              const isActive = index === currentStep;
              const isCompleted = index < currentStep;

              return (
                <div key={step.id} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${
                        isActive
                          ? `bg-gradient-to-r ${step.color} text-white shadow-lg scale-110`
                          : isCompleted
                          ? "bg-green-500 text-white"
                          : "bg-gray-200 text-gray-400"
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-8 h-8" />
                      ) : (
                        <StepIcon className="w-8 h-8" />
                      )}
                    </div>
                    <div className="mt-3 text-center">
                      <p
                        className={`font-semibold ${
                          isActive ? "text-gray-800" : "text-gray-500"
                        }`}
                      >
                        {step.title}
                      </p>
                      <p className="text-sm text-gray-500">{step.subtitle}</p>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div
                      className={`w-24 h-1 mx-8 rounded-full transition-colors duration-300 ${
                        isCompleted ? "bg-green-500" : "bg-gray-200"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
          <div className="p-8 lg:p-12">{renderStepContent()}</div>

          {currentStep > 0 && !joinResult && (
            <div className="flex justify-between items-center p-8 pt-0">
              <button
                onClick={handlePrevious}
                className="flex items-center gap-2 px-6 py-3 text-gray-600 hover:text-gray-800 font-medium transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
                Back
              </button>
              {currentStep < steps.length - 1 && (
                <button
                  onClick={handleNext}
                  disabled={currentStep === 1 && selectedProjects.length === 0}
                  className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-8 py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center gap-2"
                >
                  Next <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
