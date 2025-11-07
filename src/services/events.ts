import { apiClient } from './api';

export interface Event {
  id: string;
  userId: string | null;
  userName: string;
  eventType: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'ACCESS' | 'PERMISSION_CHECK' | 'TOKEN_REFRESH' | 'REGISTER';
  module: string;
  entityType: string;
  entityId: string | null;
  entityName: string | null;
  oldValues: any;
  newValues: any;
  ipAddress: string | null;
  userAgent: string | null;
  sessionId: string | null;
  description: string;
  metadata: any;
  severity: 'info' | 'warning' | 'error' | 'critical';
  createdAt: string;
}

export interface EventStats {
  totalEvents: number;
  todayEvents: number;
  warningEvents: number;
  errorEvents: number;
  criticalEvents: number;
  criticalRecent: number;
  uniqueUsers: number;
  moduleBreakdown: Record<string, number>;
  eventTypeBreakdown: Record<string, number>;
  recentActivity: Array<{ date: string; events: number }>;
  topUsers: Array<{ username: string; displayName: string; eventCount: number }>;
}

export interface EventSummary {
  timeRange: string;
  dailyEvents: Array<{ date: string; count: number }>;
  severityBreakdown: Record<string, number>;
  moduleBreakdown: Record<string, number>;
  eventTypeBreakdown: Record<string, number>;
  topUsers: Array<{ username: string; displayName: string; eventCount: number }>;
}

interface PaginatedEventsResponse {
  events: Event[];
  pagination: {
    page: number;
    pages: number;
    per_page: number;
    total: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

interface EventFilters {
  page?: number;
  per_page?: number;
  search?: string;
  event_type?: 'all' | 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'ACCESS' | 'PERMISSION_CHECK';
  module?: 'all' | 'customers' | 'staff' | 'milk_records' | 'sales' | 'payments' | 'auth' | 'users' | 'roles' | 'system';
  severity?: 'all' | 'info' | 'warning' | 'error' | 'critical';
  date_from?: string;
  date_to?: string;
  user_id?: string;
  entity_type?: string;
  entity_id?: string;
  sort_by?: 'created_at' | 'event_type' | 'module' | 'severity';
  sort_order?: 'asc' | 'desc';
}

interface CleanupOptions {
  days: number;
}

interface ExportOptions {
  format: 'csv' | 'pdf';
  filters?: EventFilters;
  filename?: string;
}

export class EventsService {
  // Main events endpoint with advanced filtering
  async getEvents(filters: EventFilters = {}): Promise<{ data: Event[]; pagination: any }> {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString());
      }
    });
    
    const queryString = params.toString();
    const endpoint = queryString ? `/events?${queryString}` : '/events';
    
    const response = await apiClient.get(endpoint);
    return {
      data: response.events,
      pagination: response.pagination
    };
  }

  // Get all events (for exports and analytics)
  async getAllEvents(filters: Omit<EventFilters, 'page' | 'per_page'> = {}): Promise<Event[]> {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString());
      }
    });
    
    // Set high limit for export purposes
    params.append('per_page', '10000');
    
    const queryString = params.toString();
    const endpoint = queryString ? `/events?${queryString}` : '/events?per_page=10000';
    
    const response = await apiClient.get(endpoint);
    return response.events;
  }

  // Get individual event details
  async getEvent(id: string): Promise<Event> {
    return apiClient.get(`/events/${id}`);
  }

  // Get comprehensive event statistics
  async getEventStats(): Promise<EventStats> {
    return apiClient.get('/events/stats');
  }

  // Get recent events (optimized for dashboard widgets)
  async getRecentEvents(limit: number = 20): Promise<Event[]> {
    const response = await apiClient.get(`/events/recent?limit=${limit}`);
    return response.events;
  }

  // Get events summary with time-based analytics
  async getEventsSummary(days: number = 7): Promise<EventSummary> {
    return apiClient.get(`/events/summary?days=${days}`);
  }

  // Search events with quick results
  async searchEvents(query: string, limit: number = 20): Promise<Event[]> {
    if (!query || query.length < 2) {
      return [];
    }
    
    const response = await apiClient.get(`/events/search?q=${encodeURIComponent(query)}&limit=${limit}`);
    return response.events;
  }

  // Get events by specific user
  async getEventsByUser(userId: string, limit: number = 50): Promise<Event[]> {
    const response = await apiClient.get(`/events/user/${userId}?limit=${limit}`);
    return response.events;
  }

  // Get events by module
  async getEventsByModule(module: string, limit: number = 100): Promise<Event[]> {
    const response = await apiClient.get(`/events/module/${module}?limit=${limit}`);
    return response.events;
  }

  // Get events for specific entity
  async getEventsByEntity(entityType: string, entityId: string, limit: number = 50): Promise<Event[]> {
    const response = await apiClient.get(`/events/entity/${entityType}/${entityId}?limit=${limit}`);
    return response.events;
  }

  // Get critical events only
  async getCriticalEvents(hours: number = 24, limit: number = 100): Promise<{
    events: Event[];
    timeRange: string;
    count: number;
  }> {
    return apiClient.get(`/events/critical?hours=${hours}&limit=${limit}`);
  }

  // Get authentication events
  async getAuthenticationEvents(limit: number = 50): Promise<Event[]> {
    const response = await apiClient.get(`/events?module=auth&per_page=${limit}`);
    return response.events;
  }

  // Get customer-specific events
  async getCustomerEvents(customerId: string, limit: number = 50): Promise<Event[]> {
    const response = await apiClient.get(`/events?entity_type=customer&entity_id=${customerId}&per_page=${limit}`);
    return response.events;
  }

  // Get staff-specific events
  async getStaffEvents(staffId: string, limit: number = 50): Promise<Event[]> {
    const response = await apiClient.get(`/events?entity_type=staff&entity_id=${staffId}&per_page=${limit}`);
    return response.events;
  }

  // Get available modules (cached on backend)
  async getAvailableModules(): Promise<string[]> {
    const response = await apiClient.get('/events/modules');
    return response.modules;
  }

  // Get available event types (cached on backend)
  async getAvailableEventTypes(): Promise<string[]> {
    const response = await apiClient.get('/events/event-types');
    return response.eventTypes;
  }

  // Administrative functions
  async cleanupOldEvents(options: CleanupOptions): Promise<{
    message: string;
    deletedCount: number;
    cutoffDate: string;
  }> {
    return apiClient.post('/events/cleanup', options);
  }

  // Export events with filters
  async exportEvents(options: ExportOptions): Promise<void> {
    return apiClient.post('/events/export', options);
  }

  // System health check
  async getSystemHealth(): Promise<{
    status: 'healthy' | 'unhealthy';
    totalEvents: number;
    recentEvents: number;
    criticalRecent: number;
    timestamp: string;
    error?: string;
  }> {
    return apiClient.get('/events/health');
  }

  // Real-time event monitoring (for dashboards)
  async getEventMetrics(timeframe: 'hour' | 'day' | 'week' = 'day'): Promise<{
    totalEvents: number;
    eventsByHour: Array<{ hour: string; count: number }>;
    severityDistribution: Record<string, number>;
    moduleActivity: Record<string, number>;
    topUsers: Array<{ username: string; count: number }>;
  }> {
    return apiClient.get(`/events/metrics?timeframe=${timeframe}`);
  }

  // Security monitoring
  async getSecurityEvents(hours: number = 24): Promise<{
    failedLogins: Event[];
    unauthorizedAccess: Event[];
    permissionDenials: Event[];
    suspiciousActivity: Event[];
    summary: {
      totalSecurityEvents: number;
      failedLoginCount: number;
      unauthorizedAccessCount: number;
      permissionDenialCount: number;
    };
  }> {
    return apiClient.get(`/events/security?hours=${hours}`);
  }

  // Activity timeline for specific entities
  async getEntityTimeline(entityType: string, entityId: string): Promise<{
    events: Event[];
    summary: {
      totalEvents: number;
      firstEvent: string;
      lastEvent: string;
      eventTypes: string[];
      involvedUsers: string[];
    };
  }> {
    return apiClient.get(`/events/timeline/${entityType}/${entityId}`);
  }

  // Bulk operations
  async bulkDeleteEvents(eventIds: string[]): Promise<{
    deletedCount: number;
    failedIds: string[];
  }> {
    return apiClient.post('/events/bulk-delete', { eventIds });
  }

  // Advanced analytics
  async getEventAnalytics(filters: EventFilters = {}): Promise<{
    trends: Array<{ date: string; count: number; severity: Record<string, number> }>;
    patterns: {
      peakHours: Array<{ hour: number; count: number }>;
      peakDays: Array<{ day: string; count: number }>;
      userActivity: Array<{ userId: string; username: string; count: number }>;
    };
    anomalies: {
      unusualActivity: Event[];
      securityConcerns: Event[];
      systemErrors: Event[];
    };
  }> {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString());
      }
    });
    
    const queryString = params.toString();
    const endpoint = queryString ? `/events/analytics?${queryString}` : '/events/analytics';
    
    return apiClient.get(endpoint);
  }

  // Helper methods for common use cases
  async getTodaysEvents(): Promise<Event[]> {
    const today = new Date().toISOString().split('T')[0];
    return this.getAllEvents({ date_from: today, date_to: today });
  }

  async getThisWeeksEvents(): Promise<Event[]> {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().split('T')[0];
    
    return this.getAllEvents({ date_from: weekAgoStr });
  }

  async getErrorEvents(limit: number = 100): Promise<Event[]> {
    const response = await apiClient.get(`/events?severity=error&per_page=${limit}`);
    return response.events;
  }

  async getCriticalEventsOnly(limit: number = 100): Promise<Event[]> {
    const response = await apiClient.get(`/events?severity=critical&per_page=${limit}`);
    return response.events;
  }

  async getLoginEvents(limit: number = 50): Promise<Event[]> {
    const response = await apiClient.get(`/events?event_type=LOGIN&per_page=${limit}`);
    return response.events;
  }

  async getFailedLoginEvents(limit: number = 50): Promise<Event[]> {
    const response = await apiClient.get(`/events?event_type=LOGIN&module=auth&per_page=${limit}`);
    // Filter for failed logins on frontend since backend doesn't have success/failure filter yet
    return response.events.filter((event: Event) => 
      event.description.toLowerCase().includes('failed') || 
      event.severity === 'warning' || 
      event.severity === 'error'
    );
  }

  // Real-time monitoring helpers
  async getSystemStatus(): Promise<{
    isHealthy: boolean;
    recentErrors: number;
    recentCritical: number;
    lastActivity: string;
    activeUsers: number;
  }> {
    const health = await this.getSystemHealth();
    const recentEvents = await this.getRecentEvents(100);
    
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    
    const recentErrors = recentEvents.filter(e => 
      e.severity === 'error' && new Date(e.createdAt) > oneHourAgo
    ).length;
    
    const recentCritical = recentEvents.filter(e => 
      e.severity === 'critical' && new Date(e.createdAt) > oneHourAgo
    ).length;
    
    const activeUsers = new Set(
      recentEvents
        .filter(e => e.userId && new Date(e.createdAt) > oneHourAgo)
        .map(e => e.userId)
    ).size;
    
    const lastActivity = recentEvents.length > 0 ? recentEvents[0].createdAt : '';
    
    return {
      isHealthy: health.status === 'healthy' && recentCritical === 0,
      recentErrors,
      recentCritical,
      lastActivity,
      activeUsers
    };
  }

  // Audit trail for specific operations
  async getAuditTrail(entityType: string, entityId: string): Promise<{
    events: Event[];
    summary: {
      created: string | null;
      lastModified: string | null;
      modificationCount: number;
      involvedUsers: string[];
      criticalChanges: Event[];
    };
  }> {
    const events = await this.getEventsByEntity(entityType, entityId, 1000);
    
    const createEvent = events.find(e => e.eventType === 'CREATE');
    const updateEvents = events.filter(e => e.eventType === 'UPDATE');
    const lastUpdate = updateEvents.length > 0 ? updateEvents[0] : null;
    
    const involvedUsers = [...new Set(events.map(e => e.userName).filter(Boolean))];
    const criticalChanges = events.filter(e => 
      e.severity === 'critical' || e.severity === 'error' || e.eventType === 'DELETE'
    );
    
    return {
      events: events.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      summary: {
        created: createEvent?.createdAt || null,
        lastModified: lastUpdate?.createdAt || null,
        modificationCount: updateEvents.length,
        involvedUsers,
        criticalChanges
      }
    };
  }

  // Performance monitoring
  async getPerformanceMetrics(): Promise<{
    averageResponseTime: number;
    slowQueries: Event[];
    errorRate: number;
    systemLoad: {
      eventsPerHour: number;
      peakHour: string;
      quietHour: string;
    };
  }> {
    const stats = await this.getEventStats();
    const recentEvents = await this.getRecentEvents(1000);
    
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    const recentHourEvents = recentEvents.filter(e => new Date(e.createdAt) > oneHourAgo);
    const recentDayEvents = recentEvents.filter(e => new Date(e.createdAt) > oneDayAgo);
    
    const errorEvents = recentDayEvents.filter(e => e.severity === 'error' || e.severity === 'critical');
    const errorRate = recentDayEvents.length > 0 ? (errorEvents.length / recentDayEvents.length) * 100 : 0;
    
    // Calculate hourly distribution
    const hourlyDistribution = Array.from({ length: 24 }, (_, hour) => {
      const hourEvents = recentDayEvents.filter(e => {
        const eventHour = new Date(e.createdAt).getHours();
        return eventHour === hour;
      });
      return { hour, count: hourEvents.length };
    });
    
    const peakHour = hourlyDistribution.reduce((max, current) => 
      current.count > max.count ? current : max
    );
    
    const quietHour = hourlyDistribution.reduce((min, current) => 
      current.count < min.count ? current : min
    );
    
    return {
      averageResponseTime: 0, // Would need backend implementation
      slowQueries: [], // Would need backend implementation
      errorRate,
      systemLoad: {
        eventsPerHour: recentHourEvents.length,
        peakHour: `${peakHour.hour}:00`,
        quietHour: `${quietHour.hour}:00`
      }
    };
  }

  // Compliance and reporting
  async getComplianceReport(dateFrom: string, dateTo: string): Promise<{
    period: { from: string; to: string };
    totalEvents: number;
    userActivity: Array<{ username: string; actions: number; lastActivity: string }>;
    dataChanges: Array<{ module: string; creates: number; updates: number; deletes: number }>;
    securityEvents: Array<{ type: string; count: number; severity: string }>;
    accessPatterns: Array<{ resource: string; accessCount: number; uniqueUsers: number }>;
  }> {
    const events = await this.getAllEvents({ date_from: dateFrom, date_to: dateTo });
    
    // Process events for compliance report
    const userActivity = events.reduce((acc, event) => {
      if (event.userName && event.userName !== 'System') {
        if (!acc[event.userName]) {
          acc[event.userName] = { username: event.userName, actions: 0, lastActivity: event.createdAt };
        }
        acc[event.userName].actions++;
        if (new Date(event.createdAt) > new Date(acc[event.userName].lastActivity)) {
          acc[event.userName].lastActivity = event.createdAt;
        }
      }
      return acc;
    }, {} as any);
    
    const dataChanges = events.reduce((acc, event) => {
      if (!acc[event.module]) {
        acc[event.module] = { module: event.module, creates: 0, updates: 0, deletes: 0 };
      }
      if (event.eventType === 'CREATE') acc[event.module].creates++;
      if (event.eventType === 'UPDATE') acc[event.module].updates++;
      if (event.eventType === 'DELETE') acc[event.module].deletes++;
      return acc;
    }, {} as any);
    
    const securityEvents = events.filter(e => 
      e.module === 'auth' || e.eventType === 'ACCESS' || e.severity === 'warning' || e.severity === 'error'
    ).reduce((acc, event) => {
      const key = `${event.eventType}_${event.severity}`;
      if (!acc[key]) {
        acc[key] = { type: event.eventType, count: 0, severity: event.severity };
      }
      acc[key].count++;
      return acc;
    }, {} as any);
    
    return {
      period: { from: dateFrom, to: dateTo },
      totalEvents: events.length,
      userActivity: Object.values(userActivity),
      dataChanges: Object.values(dataChanges),
      securityEvents: Object.values(securityEvents),
      accessPatterns: [] // Would need more complex analysis
    };
  }

  // Monitoring and alerting helpers
  async getAnomalousActivity(hours: number = 24): Promise<{
    suspiciousLogins: Event[];
    unusualDataChanges: Event[];
    systemErrors: Event[];
    performanceIssues: Event[];
  }> {
    const since = new Date();
    since.setHours(since.getHours() - hours);
    const sinceStr = since.toISOString().split('T')[0];
    
    const recentEvents = await this.getAllEvents({ 
      date_from: sinceStr,
      sort_by: 'created_at',
      sort_order: 'desc'
    });
    
    const suspiciousLogins = recentEvents.filter(e => 
      e.eventType === 'LOGIN' && (e.severity === 'warning' || e.severity === 'error')
    );
    
    const unusualDataChanges = recentEvents.filter(e => 
      e.eventType === 'DELETE' || (e.eventType === 'UPDATE' && e.severity === 'warning')
    );
    
    const systemErrors = recentEvents.filter(e => 
      e.severity === 'error' || e.severity === 'critical'
    );
    
    return {
      suspiciousLogins,
      unusualDataChanges,
      systemErrors,
      performanceIssues: [] // Would need backend performance tracking
    };
  }

  // Dashboard widgets data
  async getDashboardData(): Promise<{
    recentActivity: Event[];
    criticalAlerts: Event[];
    systemHealth: any;
    quickStats: {
      todayEvents: number;
      activeUsers: number;
      errorRate: number;
      systemStatus: 'healthy' | 'warning' | 'critical';
    };
  }> {
    const [recentActivity, criticalEvents, systemHealth, stats] = await Promise.all([
      this.getRecentEvents(10),
      this.getCriticalEvents(24, 5),
      this.getSystemHealth(),
      this.getEventStats()
    ]);
    
    const todayEvents = stats.todayEvents;
    const activeUsers = stats.uniqueUsers;
    const errorRate = stats.totalEvents > 0 ? 
      ((stats.errorEvents + stats.criticalEvents) / stats.totalEvents) * 100 : 0;
    
    let systemStatus: 'healthy' | 'warning' | 'critical' = 'healthy';
    if (stats.criticalEvents > 0) systemStatus = 'critical';
    else if (stats.errorEvents > 5 || errorRate > 10) systemStatus = 'warning';
    
    return {
      recentActivity,
      criticalAlerts: criticalEvents.events,
      systemHealth,
      quickStats: {
        todayEvents,
        activeUsers,
        errorRate: Math.round(errorRate * 100) / 100,
        systemStatus
      }
    };
  }
}

export const eventsService = new EventsService();