import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import {
  Target,
  Users,
  Activity,
  Plus,
  ArrowRight,
  FileText,
  AlertTriangle,
  TrendingUp,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { dashboardService, DashboardData } from "../services/dashboard";
import { format } from "date-fns";

const Dashboard: React.FC = () => {
  const { user, hasPermission } = useAuth();
  const [timeFilter, setTimeFilter] = useState<"week" | "month" | "quarter">(
    "month"
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(
    null
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await dashboardService.getDashboardData();
      setDashboardData(data);
    } catch (err: any) {
      setError(err.message || "Failed to load dashboard data");
      console.error("Dashboard data fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchDashboardData();
    } finally {
      setIsRefreshing(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "done":
      case "completed":
        return "bg-green-100 text-green-800 border-green-200";
      case "in_progress":
      case "doing":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "todo":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getProjectProgress = (project: any) => {
    // Since we don't have task count in project data, we'll calculate based on status
    if (project.status === "done" || project.status === "completed") return 100;
    if (project.status === "in_progress" || project.status === "doing")
      return 65;
    return 10;
  };

  const getDaysRemaining = (endDate: string) => {
    const end = new Date(endDate);
    const today = new Date();
    const diffTime = end.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const isOverdue = (endDate: string, status: string) => {
    return (
      new Date(endDate) < new Date() &&
      status !== "done" &&
      status !== "completed"
    );
  };

  // Generate chart data from real data
  const generateProjectStatusData = () => {
    if (!dashboardData) return [];

    const { stats } = dashboardData;
    return [
      { name: "Completed", value: stats.completedProjects, color: "#10B981" },
      { name: "In Progress", value: stats.activeProjects, color: "#3B82F6" },
      {
        name: "Todo",
        value:
          stats.totalProjects - stats.activeProjects - stats.completedProjects,
        color: "#F59E0B",
      },
    ].filter((item) => item.value > 0);
  };

  const generateProductivityData = () => {
    if (!dashboardData) return [];

    // Mock weekly data based on current stats
    const { stats } = dashboardData;
    const avgProjectsPerDay = Math.ceil(stats.projectsThisMonth / 30);

    return [
      { day: "Mon", projects: avgProjectsPerDay },
      { day: "Tue", projects: avgProjectsPerDay + 1 },
      { day: "Wed", projects: avgProjectsPerDay },
      { day: "Thu", projects: avgProjectsPerDay + 2 },
      { day: "Fri", projects: avgProjectsPerDay },
      { day: "Sat", projects: 0 },
      { day: "Sun", projects: 0 },
    ];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Error Loading Dashboard
          </h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={fetchDashboardData}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            No Data Available
          </h2>
          <p className="text-gray-600">
            Dashboard data is not available at the moment.
          </p>
        </div>
      </div>
    );
  }

  const { stats, recentProjects } = dashboardData;
  const projectStatusData = generateProjectStatusData();
  const productivityData = generateProductivityData();

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r bg-[#0052a0] rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">
              Welcome back, {user?.firstName}! 👋
            </h1>
            <p className="text-blue-100 mt-2">
              Here's what's happening with your projects today
            </p>
          </div>
          <div className="hidden md:flex items-center space-x-4">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-2 text-blue-100 hover:text-white hover:bg-blue-500 rounded-lg transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`h-5 w-5 ${isRefreshing ? "animate-spin" : ""}`}
              />
            </button>
            <div className="text-center">
              <div className="text-2xl font-bold">{stats.activeProjects}</div>
              <div className="text-blue-100 text-sm">Active Projects</div>
            </div>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Total Projects
              </p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats.totalProjects}
              </p>
              <div className="flex items-center mt-2">
                <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                <span className="text-sm text-green-600 font-medium">
                  +{stats.projectsThisMonth}
                </span>
                <span className="text-sm text-gray-500 ml-1">this month</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <Target className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Active Projects
              </p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats.activeProjects}
              </p>
              <div className="flex items-center mt-2">
                <Activity className="h-4 w-4 text-blue-500 mr-1" />
                <span className="text-sm text-blue-600 font-medium">
                  {stats.totalProjects > 0
                    ? Math.round(
                        (stats.activeProjects / stats.totalProjects) * 100
                      )
                    : 0}
                  % active
                </span>
              </div>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <Activity className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Team Members</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats.totalTeamMembers}
              </p>
              <div className="flex items-center mt-2">
                <Users className="h-4 w-4 text-indigo-500 mr-1" />
                <span className="text-sm text-indigo-600 font-medium">
                  {stats.activeMembers} active
                </span>
              </div>
            </div>
            <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
              <Users className="h-6 w-6 text-indigo-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Project Status Distribution */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">
              Project Status
            </h3>
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value as any)}
              className="text-sm border border-gray-300 rounded-lg px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="quarter">This Quarter</option>
            </select>
          </div>
          {projectStatusData.length > 0 ? (
            <>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={projectStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {projectStatusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center space-x-6 mt-4">
                {projectStatusData.map((item, index) => (
                  <div key={index} className="flex items-center">
                    <div
                      className="w-3 h-3 rounded-full mr-2"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-sm text-gray-600">
                      {item.name} ({item.value})
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <Target className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                <p>No project data available</p>
              </div>
            </div>
          )}
        </div>

        {/* Weekly Productivity */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">
              Weekly Activity
            </h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productivityData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="projects" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Projects */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">
            Recent Projects
          </h3>
          <Link
            to="/projects"
            className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center"
          >
            View all
            <ArrowRight className="h-4 w-4 ml-1" />
          </Link>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {recentProjects.length > 0 ? (
              recentProjects.map((project) => {
                const progress = getProjectProgress(project);
                const daysRemaining = getDaysRemaining(project.endDate);
                const overdue = isOverdue(project.endDate, project.status);

                return (
                  <div
                    key={project.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900 truncate">
                          {project.title}
                        </h4>
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(
                            project.status
                          )}`}
                        >
                          {project.status.replace("_", " ").toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2 line-clamp-1">
                        {project.description}
                      </p>
                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <div className="flex items-center space-x-4">
                          <span>Progress: {progress}%</span>
                          {overdue && (
                            <div className="flex items-center text-red-600">
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              <span className="text-xs">Overdue</span>
                            </div>
                          )}
                        </div>
                        <span>
                          Due{" "}
                          {format(new Date(project.endDate), "MMM dd, yyyy")}
                        </span>
                      </div>
                      <div className="mt-2">
                        <div className="w-full bg-gray-200 rounded-full h-2">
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
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8">
                <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No recent projects
                </h3>
                <p className="text-gray-500">
                  Create your first project to get started
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      {hasPermission("projects.create") && (
        <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold mb-2">
                Ready to start something new?
              </h3>
              <p className="text-indigo-100">
                Create a new project and invite your team to collaborate.
              </p>
            </div>
            <div className="flex space-x-3">
              <Link
                to="/projects"
                className="bg-white text-indigo-600 px-4 py-2 rounded-lg font-medium hover:bg-indigo-50 transition-colors flex items-center"
              >
                <Plus className="h-4 w-4 mr-2" />
                New Project
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
