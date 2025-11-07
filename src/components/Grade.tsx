import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  getGrades,
  createGrade,
  deleteGrade,
  Grade,
} from "../services/gradesService";

import { projectsService } from "../services/projects";
import {
  Plus,
  RefreshCw,
  AlertCircle,
  Trash2,
  CheckCircle,
  ClipboardList,
  Clock,
  Edit,
  X,
  Eye,
  User,
  BookOpen,
  Calendar,
  MessageSquare,
  Award,
  Users,
  Search,
} from "lucide-react";
import { format } from "date-fns";

interface ProjectMember {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roleInProject: string;
}

interface Project {
  id: string;
  title: string;
  members: ProjectMember[];
}

const GradesPage: React.FC = () => {
  const { user, hasPermission } = useAuth();
  const [grades, setGrades] = useState<Grade[]>([]);
  const [filteredGrades, setFilteredGrades] = useState<Grade[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedGrade, setSelectedGrade] = useState<Grade | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  const navigate = useNavigate();

  // Form states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [gradeValue, setGradeValue] = useState("");
  const [comments, setComments] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectMembers, setProjectMembers] = useState<ProjectMember[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);

  useEffect(() => {
    fetchGrades();
    fetchProjects();
  }, []);

  useEffect(() => {
    let filtered = grades;
    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (g) =>
          g.student.first_name.toLowerCase().includes(lower) ||
          g.student.last_name.toLowerCase().includes(lower) ||
          g.project.name.toLowerCase().includes(lower)
      );
    }
    setFilteredGrades(filtered);
  }, [grades, searchTerm]);

  // Fetch project members when project is selected
  useEffect(() => {
    if (projectId) {
      const selectedProject = projects.find((p) => p.id === projectId);
      if (selectedProject) {
        // Filter to only include members (not clients)
        const membersOnly = selectedProject.members.filter(
          (member) => member.roleInProject === "member"
        );
        setProjectMembers(membersOnly);
      }
    } else {
      setProjectMembers([]);
    }
    setStudentId(""); // Reset student selection when project changes
  }, [projectId, projects]);

  const fetchGrades = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getGrades();
      setGrades(data);
    } catch (err: any) {
      setError(err.message || "Failed to load grades");
    } finally {
      setLoading(false);
    }
  };

  // 🐛 FIX: Correctly handle the API response
  const fetchProjects = async () => {
    try {
      setLoadingProjects(true);
      const { data } = await projectsService.getProjects();

      // Check if data is an array before setting it
      if (Array.isArray(data)) {
        setProjects(data); // 🟢 Correct: set the array directly
      } else if (data) {
        // If it's a single project object, wrap it in an array
        setProjects([data]);
      } else {
        // If it's null or undefined, set an empty array
        setProjects([]);
      }
    } catch (err: any) {
      console.error("Error fetching projects:", err);
      setError(err.message || "Failed to load projects");
      setProjects([]);
    } finally {
      setLoadingProjects(false);
    }
  };

  const handleAddGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !studentId || !gradeValue || !user) return;

    try {
      setSubmitting(true);
      const response = await createGrade({
        project_id: projectId,
        student_id: studentId,
        grade: parseFloat(gradeValue),
        comments: comments || undefined,
      });

      setProjectId("");
      setStudentId("");
      setGradeValue("");
      setComments("");
      setShowCreateForm(false);
      navigate("/grades");
    } catch (err: any) {
      setError(err.message || "Failed to add grade");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this grade?")) return;
    try {
      await deleteGrade(id);
      setGrades((prev) => prev.filter((g) => g.id !== id));
    } catch (err: any) {
      setError(err.message || "Failed to delete grade");
    }
  };

  const handleViewDetails = (grade: Grade) => {
    setSelectedGrade(grade);
    setShowDetailsModal(true);
  };

  const closeDetailsModal = () => {
    setSelectedGrade(null);
    setShowDetailsModal(false);
  };

  // Updated grading system functions
  const getLetterGrade = (score: number) => {
    if (score >= 85) return "HD";
    if (score >= 75) return "D";
    if (score >= 65) return "C";
    if (score >= 55) return "P1";
    if (score >= 50) return "P2";
    if (score >= 40) return "F1";
    return "F2";
  };

  const getGradeDescription = (score: number) => {
    if (score >= 85) return "High Distinction";
    if (score >= 75) return "Distinction";
    if (score >= 65) return "Credit";
    if (score >= 55) return "Pass 1";
    if (score >= 50) return "Pass 2";
    if (score >= 40) return "Fail 1";
    return "Fail 2";
  };

  const getGradePoint = (score: number) => {
    if (score >= 85) return 7;
    if (score >= 75) return 6;
    if (score >= 65) return 5;
    if (score >= 55) return 4.5;
    if (score >= 50) return 4;
    if (score >= 40) return 1.5;
    return 1;
  };

  const getGradeColor = (score: number) => {
    if (score >= 85) return "text-purple-700 bg-purple-100 border-purple-200";
    if (score >= 75) return "text-blue-700 bg-blue-100 border-blue-200";
    if (score >= 65) return "text-green-700 bg-green-100 border-green-200";
    if (score >= 55) return "text-yellow-700 bg-yellow-100 border-yellow-200";
    if (score >= 50) return "text-orange-700 bg-orange-100 border-orange-200";
    if (score >= 40) return "text-red-600 bg-red-100 border-red-200";
    return "text-red-800 bg-red-200 border-red-300";
  };

  const getGradeStats = () => {
    const total = grades.length;
    const mine = grades.filter(
      (g) => g.entered_by.id === user?.id?.toString()
    ).length;
    const average =
      total > 0
        ? (grades.reduce((sum, g) => sum + g.grade, 0) / total).toFixed(1)
        : "0";

    // Count by letter grades
    const hd = grades.filter((g) => g.grade >= 85).length;
    const d = grades.filter((g) => g.grade >= 75 && g.grade < 85).length;
    const c = grades.filter((g) => g.grade >= 65 && g.grade < 75).length;
    const pass = grades.filter((g) => g.grade >= 50 && g.grade < 65).length;
    const fail = grades.filter((g) => g.grade < 50).length;

    return { total, mine, average, hd, d, c, pass, fail };
  };

  const stats = getGradeStats();

  if (!hasPermission("grades.read")) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <ClipboardList className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Access Denied
          </h1>
          <p className="text-gray-600">
            You don't have permission to view grades.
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
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mr-4">
            <Award className="h-6 w-6 text-green-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Grades Center</h1>
            <p className="text-gray-500 mt-1">
              Manage project grades and evaluations
            </p>
          </div>
        </div>

        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <button
            onClick={fetchGrades}
            disabled={loading}
            className="flex items-center px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
          {hasPermission("grades.create") && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Grade
            </button>
          )}
        </div>
      </div>

      {/* Enhanced Stats with Letter Grades */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <ClipboardList className="h-5 w-5 text-blue-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Total Grades</p>
              <p className="text-xl font-bold text-gray-900">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <User className="h-5 w-5 text-green-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">My Grades</p>
              <p className="text-xl font-bold text-gray-900">{stats.mine}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Award className="h-5 w-5 text-purple-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Average</p>
              <p className="text-xl font-bold text-gray-900">
                {stats.average}%
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="h-5 w-5 text-yellow-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">HD + D (75+)</p>
              <p className="text-xl font-bold text-gray-900">
                {stats.hd + stats.d}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Grade Distribution */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Grade Distribution
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="text-center p-3 bg-purple-50 rounded-lg border border-purple-200">
            <div className="text-2xl font-bold text-purple-700">{stats.hd}</div>
            <div className="text-sm font-medium text-purple-600">
              HD (85-100%)
            </div>
            <div className="text-xs text-purple-500">High Distinction</div>
          </div>
          <div className="text-center p-3 bg-blue-50 rounded-lg border border-blue-200">
            <div className="text-2xl font-bold text-blue-700">{stats.d}</div>
            <div className="text-sm font-medium text-blue-600">D (75-84%)</div>
            <div className="text-xs text-blue-500">Distinction</div>
          </div>
          <div className="text-center p-3 bg-green-50 rounded-lg border border-green-200">
            <div className="text-2xl font-bold text-green-700">{stats.c}</div>
            <div className="text-sm font-medium text-green-600">C (65-74%)</div>
            <div className="text-xs text-green-500">Credit</div>
          </div>
          <div className="text-center p-3 bg-yellow-50 rounded-lg border border-yellow-200">
            <div className="text-2xl font-bold text-yellow-700">
              {stats.pass}
            </div>
            <div className="text-sm font-medium text-yellow-600">
              P (50-64%)
            </div>
            <div className="text-xs text-yellow-500">Pass</div>
          </div>
          <div className="text-center p-3 bg-red-50 rounded-lg border border-red-200">
            <div className="text-2xl font-bold text-red-700">{stats.fail}</div>
            <div className="text-sm font-medium text-red-600">F (0-49%)</div>
            <div className="text-xs text-red-500">Fail</div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <input
            type="text"
            placeholder="Search by student name or project..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>
      </div>

      {/* Error */}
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

      {/* Grades List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Grade Records</h3>
          <span className="text-sm text-gray-500">
            {filteredGrades.length} record
            {filteredGrades.length !== 1 ? "s" : ""}
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
          </div>
        ) : filteredGrades.length > 0 ? (
          <div className="divide-y divide-gray-100">
            {filteredGrades.map((g) => (
              <div
                key={g.id}
                className="p-6 hover:bg-gray-50 transition-colors cursor-pointer"
                onClick={() => handleViewDetails(g)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4 flex-1">
                    {/* Student Avatar */}
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-green-600 text-white text-sm font-medium flex items-center justify-center">
                      {g.student.first_name.charAt(0).toUpperCase()}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3 mb-2">
                        <h4 className="font-semibold text-gray-900">
                          {g.student.first_name} {g.student.last_name}
                        </h4>
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-3 py-1 text-sm font-bold rounded-full border ${getGradeColor(
                              g.grade
                            )}`}
                          >
                            {getLetterGrade(g.grade)}
                          </span>
                          <span className="text-sm text-gray-600">
                            {g.grade}% - {getGradeDescription(g.grade)}
                          </span>
                          <span className="text-xs text-gray-500">
                            (GP: {getGradePoint(g.grade)})
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-4 text-sm text-gray-600 mb-2">
                        <div className="flex items-center">
                          <BookOpen className="h-4 w-4 mr-1" />
                          <span>Project: {g.project.name}</span>
                        </div>
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 mr-1" />
                          <span>
                            {format(
                              new Date(g.entered_at),
                              "MMM dd, yyyy HH:mm"
                            )}
                          </span>
                        </div>
                      </div>

                      {g.comments && (
                        <p className="text-gray-700 mb-2 line-clamp-2">
                          <MessageSquare className="h-4 w-4 inline mr-1" />
                          {g.comments}
                        </p>
                      )}

                      <p className="text-xs text-gray-500">
                        Entered by: {g.entered_by.first_name}{" "}
                        {g.entered_by.last_name}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2 ml-4">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewDetails(g);
                      }}
                      className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {hasPermission("grades.update") &&
                      g.entered_by.id === user?.id?.toString() && (
                        <button
                          onClick={(e) => e.stopPropagation()}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit Grade"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      )}
                    {hasPermission("grades.delete") &&
                      g.entered_by.id === user?.id?.toString() && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(g.id);
                          }}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Grade"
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
            <Award className="h-16 w-16 text-gray-400 mx-auto mb-6" />
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              {searchTerm ? "No grades found" : "No grades yet"}
            </h3>
            <p className="text-gray-600 mb-6">
              {searchTerm
                ? "Try adjusting your search criteria"
                : "Start by adding grades for your students!"}
            </p>
            {hasPermission("grades.create") && (
              <button
                onClick={() => setShowCreateForm(true)}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                Add First Grade
              </button>
            )}
          </div>
        )}
      </div>

      {/* Grade Details Modal */}
      {showDetailsModal && selectedGrade && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-3xl max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Grade Details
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
                {/* Student Info */}
                <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-6">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-400 to-green-600 text-white text-xl font-bold flex items-center justify-center">
                      {selectedGrade.student.first_name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-xl font-bold text-gray-900">
                        {selectedGrade.student.first_name}{" "}
                        {selectedGrade.student.last_name}
                      </h4>
                      <p className="text-gray-600">Student</p>
                    </div>
                  </div>
                </div>

                {/* Grade Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white border-2 border-gray-200 rounded-lg p-6">
                    <div className="text-center">
                      <Award className="h-12 w-12 mx-auto mb-3 text-green-600" />
                      <h4 className="text-lg font-semibold text-gray-700 mb-2">
                        Final Grade
                      </h4>
                      <div className="space-y-2">
                        <div
                          className={`inline-block px-6 py-3 text-3xl font-bold rounded-full border-2 ${getGradeColor(
                            selectedGrade.grade
                          )}`}
                        >
                          {getLetterGrade(selectedGrade.grade)}
                        </div>
                        <div className="text-2xl font-bold text-gray-700">
                          {selectedGrade.grade}%
                        </div>
                        <div className="text-lg text-gray-600">
                          {getGradeDescription(selectedGrade.grade)}
                        </div>
                        <div className="text-sm text-gray-500">
                          Grade Point: {getGradePoint(selectedGrade.grade)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="flex items-center space-x-3">
                        <BookOpen className="h-8 w-8 text-blue-600" />
                        <div>
                          <h5 className="font-semibold text-blue-900">
                            Project
                          </h5>
                          <p className="text-blue-700">
                            {selectedGrade.project.name}
                          </p>
                          <p className="text-sm text-blue-600">
                            ID: {selectedGrade.project_id}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                      <div className="flex items-center space-x-3">
                        <User className="h-8 w-8 text-purple-600" />
                        <div>
                          <h5 className="font-semibold text-purple-900">
                            Graded By
                          </h5>
                          <p className="text-purple-700">
                            {selectedGrade.entered_by.first_name}{" "}
                            {selectedGrade.entered_by.last_name}
                          </p>
                          <p className="text-sm text-purple-600">
                            {format(
                              new Date(selectedGrade.entered_at),
                              "MMMM dd, yyyy 'at' HH:mm"
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Comments */}
                {selectedGrade.comments && (
                  <div>
                    <h4 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                      <MessageSquare className="h-5 w-5 mr-2" />
                      Comments & Feedback
                    </h4>
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                        {selectedGrade.comments}
                      </p>
                    </div>
                  </div>
                )}

                {/* Metadata */}
                <div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-3">
                    Record Information
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Grade ID:</span>
                      <span className="text-sm font-mono text-gray-900">
                        {selectedGrade.id}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Student ID:</span>
                      <span className="text-sm font-mono text-gray-900">
                        {selectedGrade.student_id}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Project ID:</span>
                      <span className="text-sm font-mono text-gray-900">
                        {selectedGrade.project_id}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Created:</span>
                      <span className="text-sm text-gray-900">
                        {format(
                          new Date(selectedGrade.entered_at),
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
                {hasPermission("grades.update") &&
                  selectedGrade.entered_by.id === user?.id?.toString() && (
                    <button className="flex items-center px-4 py-2 text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors">
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Grade
                    </button>
                  )}
                {hasPermission("grades.delete") &&
                  selectedGrade.entered_by.id === user?.id?.toString() && (
                    <button
                      onClick={() => {
                        handleDelete(selectedGrade.id);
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

      {/* Create Grade Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <h3 className="text-lg font-semibold">Add New Grade</h3>
              <button
                onClick={() => setShowCreateForm(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddGrade} className="p-6 space-y-4">
              {/* Project Selection */}
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-700">
                  Project *
                </label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  disabled={loadingProjects}
                >
                  <option value="">Select project</option>
                  {Array.isArray(projects) &&
                    projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                </select>
                {loadingProjects && (
                  <p className="text-sm text-gray-500 mt-1">
                    Loading projects...
                  </p>
                )}
                {!loadingProjects && (!projects || projects.length === 0) && (
                  <p className="text-sm text-gray-500 mt-1">
                    No projects available
                  </p>
                )}
              </div>

              {/* Student Selection */}
              {projectId && (
                <div>
                  <label className="block mb-2 text-sm font-medium text-gray-700">
                    Student *
                  </label>
                  <select
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="">Select student</option>
                    {projectMembers.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.firstName} {member.lastName} ({member.email})
                      </option>
                    ))}
                  </select>
                  {projectMembers.length === 0 && (
                    <p className="text-sm text-gray-500 mt-1">
                      No members available for grading in this project.
                    </p>
                  )}
                </div>
              )}

              {/* Grade Selection */}
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-700">
                  Grade *
                </label>

                <select
                  value={gradeValue}
                  onChange={(e) => setGradeValue(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <option value="">Select grade</option>
                  <option value="90">HD - High Distinction</option>
                  <option value="80">D - Distinction</option>
                  <option value="70">C - Credit</option>
                  <option value="60">P1 - Pass 1</option>
                  <option value="52">P2 - Pass 2</option>
                  <option value="45">F1 - Fail 1</option>
                  <option value="30">F2 - Fail 2</option>
                </select>

                {gradeValue && (
                  <div className="mt-2 p-2 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Letter Grade:</span>
                      <span
                        className={`px-2 py-1 rounded font-semibold ${getGradeColor(
                          parseFloat(gradeValue)
                        )}`}
                      >
                        {getLetterGrade(parseFloat(gradeValue))} -{" "}
                        {getGradeDescription(parseFloat(gradeValue))}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm mt-1">
                      <span className="text-gray-600">Grade Point:</span>
                      <span className="font-semibold">
                        {getGradePoint(parseFloat(gradeValue))}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Comments */}
              <div>
                <label className="block mb-2 text-sm font-medium text-gray-700">
                  Comments & Feedback
                </label>
                <textarea
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                  rows={3}
                  placeholder="Add comments about the student's performance..."
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !studentId}
                  className="flex items-center px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Save Grade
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

export default GradesPage;
