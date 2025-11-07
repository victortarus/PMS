import React, { useState } from "react";
import {
  Search,
  Filter,
  Calendar,
  Download,
  Eye,
  AlertCircle,
  User,
  Clock,
  Shield,
  Activity,
  FileText,
  ChevronLeft,
  ChevronRight,
  X,
  Plus,
  Edit,
  Trash2,
  LogIn,
  LogOut,
  RefreshCw,
} from "lucide-react";
import { usePaginatedApi } from "../hooks/useApi";
import { eventsService } from "../services/events";
import { Event } from "../services/events";
import { useAuth } from "../context/AuthContext";
import { format } from "date-fns";
import { ExportService } from "../utils/exportUtils";

const Logs = () => {
  const { hasPermission } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [eventTypeFilter, setEventTypeFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [availableModules, setAvailableModules] = useState<string[]>([]);
  const [availableEventTypes, setAvailableEventTypes] = useState<string[]>([]);
  const [eventStats, setEventStats] = useState<any>(null);

  const {
    data: events,
    pagination,
    loading,
    error,
    updateParams,
    refetch,
  } = usePaginatedApi(
    (params) => eventsService.getEvents(params),
    {
      page: 1,
      per_page: 15, // Reduced for better performance
      search: "",
      event_type: "all",
      module: "all",
      severity: "all",
      date_from: "",
      date_to: "",
      sort_by: "created_at",
      sort_order: "desc",
    },
    { immediate: true }
  );

  // Load available modules and event types
  React.useEffect(() => {
    const loadMetadata = async () => {
      try {
        const [modules, eventTypes, stats] = await Promise.all([
          eventsService.getAvailableModules(),
          eventsService.getAvailableEventTypes(),
          eventsService.getEventStats(),
        ]);
        setAvailableModules(modules);
        setAvailableEventTypes(eventTypes);
        setEventStats(stats);
      } catch (error) {
        console.error("Failed to load metadata:", error);
      }
    };

    loadMetadata();
  }, []);

  // Check permissions
  if (!hasPermission("audit_logs.read")) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Shield className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Access Denied
          </h1>
          <p className="text-gray-600">
            You don't have permission to view system logs.
          </p>
        </div>
      </div>
    );
  }

  // Update filters when state changes
  React.useEffect(() => {
    const timeoutId = setTimeout(() => {
      updateParams({
        page: 1,
        search: searchTerm,
        event_type: eventTypeFilter,
        module: moduleFilter,
        severity: severityFilter,
        date_from: dateFrom,
        date_to: dateTo,
      });
    }, 500); // Increased debounce time for better performance

    return () => clearTimeout(timeoutId);
  }, [
    searchTerm,
    eventTypeFilter,
    moduleFilter,
    severityFilter,
    dateFrom,
    dateTo,
  ]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  };
  const handlePageChange = (page: number) => {
    updateParams({ page });
  };

  const handleViewEvent = (event: Event) => {
    setSelectedEvent(event);
    setShowEventModal(true);
  };

  const handleExportCSV = () => {
    eventsService.getAllEvents().then((allEvents) => {
      const exportData = allEvents.map((event) => ({
        timestamp: event.createdAt,
        user: event.userName || "System",
        eventType: event.eventType,
        module: event.module,
        entityType: event.entityType,
        entityName: event.entityName,
        description: event.description,
        severity: event.severity,
        ipAddress: event.ipAddress,
      }));

      ExportService.exportToCSV({
        filename: "system_audit_logs",
        title: "System Audit Logs",
        columns: [
          { key: "timestamp", label: "Timestamp" },
          { key: "user", label: "User" },
          { key: "eventType", label: "Event Type" },
          { key: "module", label: "Module" },
          { key: "entityType", label: "Entity Type" },
          { key: "entityName", label: "Entity Name" },
          { key: "description", label: "Description" },
          { key: "severity", label: "Severity" },
          { key: "ipAddress", label: "IP Address" },
        ],
        data: exportData,
      });
    });
  };

  const handleExportPDF = () => {
    eventsService.getAllEvents().then((allEvents) => {
      const exportData = allEvents.map((event) => ({
        timestamp: format(new Date(event.createdAt), "MMM dd, HH:mm"),
        user: event.userName || "System",
        eventType: event.eventType,
        module: event.module,
        description: event.description,
        severity: event.severity,
      }));

      ExportService.exportToPDF({
        filename: "system_audit_logs",
        title: "System Audit Logs",
        columns: [
          { key: "timestamp", label: "Timestamp", width: 30 },
          { key: "user", label: "User", width: 25 },
          { key: "eventType", label: "Event", width: 20 },
          { key: "module", label: "Module", width: 20 },
          { key: "description", label: "Description", width: 50 },
          { key: "severity", label: "Severity", width: 15 },
        ],
        data: exportData,
        orientation: "landscape",
      });
    });
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case "critical":
        return "bg-red-100 text-red-800 border-red-200";
      case "error":
        return "bg-red-100 text-red-700 border-red-200";
      case "warning":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "info":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getEventTypeIcon = (eventType: string) => {
    switch (eventType.toLowerCase()) {
      case "create":
        return <Plus className="h-4 w-4" />;
      case "update":
        return <Edit className="h-4 w-4" />;
      case "delete":
        return <Trash2 className="h-4 w-4" />;
      case "login":
        return <LogIn className="h-4 w-4" />;
      case "logout":
        return <LogOut className="h-4 w-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const EventDetailModal = () => {
    if (!selectedEvent) return null;

    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              Event Details
            </h3>
            <button
              onClick={() => setShowEventModal(false)}
              className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">
                    Basic Information
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Event ID:</span>
                      <span className="font-mono text-sm">
                        {selectedEvent.id}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Timestamp:</span>
                      <span>
                        {format(
                          new Date(selectedEvent.createdAt),
                          "MMM dd, yyyy HH:mm:ss"
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">User:</span>
                      <span>{selectedEvent.userName || "System"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Event Type:</span>
                      <span className="flex items-center">
                        {getEventTypeIcon(selectedEvent.eventType)}
                        <span className="ml-2">{selectedEvent.eventType}</span>
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Module:</span>
                      <span className="capitalize">{selectedEvent.module}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Severity:</span>
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${getSeverityColor(
                          selectedEvent.severity
                        )}`}
                      >
                        {selectedEvent.severity}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Entity Information */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">
                    Entity Information
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Entity Type:</span>
                      <span>{selectedEvent.entityType}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Entity ID:</span>
                      <span className="font-mono text-sm">
                        {selectedEvent.entityId}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Entity Name:</span>
                      <span>{selectedEvent.entityName}</span>
                    </div>
                  </div>
                </div>

                {/* Request Information */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">
                    Request Information
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">IP Address:</span>
                      <span className="font-mono text-sm">
                        {selectedEvent.ipAddress}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Session ID:</span>
                      <span className="font-mono text-sm">
                        {selectedEvent.sessionId}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">User Agent:</span>
                      <p className="text-sm text-gray-800 mt-1 break-all">
                        {selectedEvent.userAgent}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Changes and Metadata */}
              <div className="space-y-4">
                {/* Description */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">
                    Description
                  </h4>
                  <p className="text-gray-800 bg-gray-50 p-3 rounded-lg">
                    {selectedEvent.description}
                  </p>
                </div>

                {/* Old Values */}
                {selectedEvent.oldValues && (
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3">
                      Previous Values
                    </h4>
                    <pre className="text-xs bg-red-50 p-3 rounded-lg overflow-x-auto border border-red-200">
                      {JSON.stringify(selectedEvent.oldValues, null, 2)}
                    </pre>
                  </div>
                )}

                {/* New Values */}
                {selectedEvent.newValues && (
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3">
                      New Values
                    </h4>
                    <pre className="text-xs bg-green-50 p-3 rounded-lg overflow-x-auto border border-green-200">
                      {JSON.stringify(selectedEvent.newValues, null, 2)}
                    </pre>
                  </div>
                )}

                {/* Metadata */}
                {selectedEvent.metadata && (
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3">
                      Additional Metadata
                    </h4>
                    <pre className="text-xs bg-blue-50 p-3 rounded-lg overflow-x-auto border border-blue-200">
                      {JSON.stringify(selectedEvent.metadata, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
            <button
              onClick={() => setShowEventModal(false)}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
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
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Error Loading Logs
          </h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={refetch}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Try Again
          </button>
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
            <Activity className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">System Logs</h1>
            <p className="text-gray-500 mt-1">
              Comprehensive audit trail of all system activities
            </p>
          </div>
        </div>

        <div className="mt-4 sm:mt-0 flex space-x-3">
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
              Export Logs
            </button>
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
              <div className="py-2">
                <button
                  onClick={handleExportCSV}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Export as CSV
                </button>
                <button
                  onClick={handleExportPDF}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Export as PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Activity className="h-5 w-5 text-blue-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Total Events</p>
              <p className="text-xl font-bold text-gray-900">
                {eventStats?.totalEvents || pagination?.total || 0}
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
                Today's Events
              </p>
              <p className="text-xl font-bold text-gray-900">
                {eventStats?.todayEvents ||
                  events.filter(
                    (e) =>
                      format(new Date(e.createdAt), "yyyy-MM-dd") ===
                      format(new Date(), "yyyy-MM-dd")
                  ).length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
              <AlertCircle className="h-5 w-5 text-yellow-600" />
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">
                Warnings/Errors
              </p>
              <p className="text-xl font-bold text-gray-900">
                {eventStats
                  ? eventStats.warningEvents +
                    eventStats.errorEvents +
                    eventStats.criticalEvents
                  : events.filter(
                      (e) =>
                        e.severity === "warning" ||
                        e.severity === "error" ||
                        e.severity === "critical"
                    ).length}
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
              <p className="text-sm font-medium text-gray-500">Unique Users</p>
              <p className="text-xl font-bold text-gray-900">
                {eventStats?.uniqueUsers ||
                  new Set(events.map((e) => e.userId).filter(Boolean)).size}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search events..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              minLength={2}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {searchTerm.length > 0 && searchTerm.length < 2 && (
              <p className="text-xs text-gray-500 mt-1">
                Enter at least 2 characters to search
              </p>
            )}
          </div>

          <select
            value={eventTypeFilter}
            onChange={(e) => setEventTypeFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Events</option>
            {availableEventTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Modules</option>
            {availableModules.map((module) => (
              <option key={module} value={module}>
                {module
                  .replace("_", " ")
                  .replace(/\b\w/g, (l) => l.toUpperCase())}
              </option>
            ))}
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Severities</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="error">Error</option>
            <option value="critical">Critical</option>
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="From date"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="To date"
          />
        </div>

        {/* Clear Filters */}
        {(searchTerm ||
          eventTypeFilter !== "all" ||
          moduleFilter !== "all" ||
          severityFilter !== "all" ||
          dateFrom ||
          dateTo) && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <button
                onClick={() => {
                  setSearchTerm("");
                  setEventTypeFilter("all");
                  setModuleFilter("all");
                  setSeverityFilter("all");
                  setDateFrom("");
                  setDateTo("");
                }}
                className="flex items-center px-3 py-2 text-sm text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <X className="h-4 w-4 mr-2" />
                Clear All Filters
              </button>
              <span className="text-xs text-gray-500">
                {pagination?.total || 0} events found
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Events List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              System Events
            </h3>
            <div className="flex items-center space-x-2">
              {loading && (
                <div className="flex items-center text-sm text-gray-500">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                  Loading...
                </div>
              )}
              <span className="text-sm text-gray-500">
                Page {pagination?.page || 1} of {pagination?.pages || 1}
              </span>
            </div>
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {events.map((event) => (
            <div
              key={event.id}
              className="px-6 py-4 hover:bg-gray-50 transition-colors cursor-pointer border-l-4 border-transparent hover:border-blue-200"
              onClick={() => handleViewEvent(event)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center flex-1">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      event.severity === "critical"
                        ? "bg-red-100"
                        : event.severity === "error"
                        ? "bg-red-100"
                        : event.severity === "warning"
                        ? "bg-yellow-100"
                        : "bg-blue-100"
                    }`}
                  >
                    {getEventTypeIcon(event.eventType)}
                  </div>
                  <div className="ml-4 flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">
                          {event.description}
                        </p>
                        <div className="flex items-center mt-1 space-x-4">
                          <div className="flex items-center text-sm text-gray-500">
                            <User className="h-4 w-4 mr-1" />
                            {event.userName || "System"}
                          </div>
                          <div className="flex items-center text-sm text-gray-500">
                            <Clock className="h-4 w-4 mr-1" />
                            {format(
                              new Date(event.createdAt),
                              "MMM dd, HH:mm:ss"
                            )}
                          </div>
                          <span className="text-sm text-gray-500 capitalize">
                            {event.module} • {event.entityType}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full border ${getSeverityColor(
                            event.severity
                          )}`}
                        >
                          {event.severity}
                        </span>
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            event.eventType === "CREATE"
                              ? "bg-green-100 text-green-800"
                              : event.eventType === "UPDATE"
                              ? "bg-blue-100 text-blue-800"
                              : event.eventType === "DELETE"
                              ? "bg-red-100 text-red-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {event.eventType}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewEvent(event);
                          }}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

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
                of {pagination.total} results
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={!pagination.has_prev}
                className="p-2 rounded-lg border border-gray-300 text-gray-500 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => {
                const page = Math.max(1, pagination.page - 2) + i;
                if (page > pagination.pages) return null;
                return (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium ${
                      pagination.page === page
                        ? "bg-blue-600 text-white"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    {page}
                  </button>
                );
              })}

              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={!pagination.has_next}
                className="p-2 rounded-lg border border-gray-300 text-gray-500 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {events.length === 0 && !loading && (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center border border-gray-100">
          <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No events found
          </h3>
          <p className="text-gray-500">
            {searchTerm ||
            eventTypeFilter !== "all" ||
            moduleFilter !== "all" ||
            severityFilter !== "all" ||
            dateFrom ||
            dateTo
              ? "Try adjusting your search criteria"
              : "System events will appear here as they occur"}
          </p>
        </div>
      )}

      {/* Event Detail Modal */}
      {showEventModal && <EventDetailModal />}
    </div>
  );
};

export default Logs;
