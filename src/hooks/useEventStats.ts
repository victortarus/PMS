import { useState, useEffect } from 'react';
import { eventsService } from '../services/events';

interface EventStats {
  totalEvents: number;
  todayEvents: number;
  warningEvents: number;
  errorEvents: number;
  criticalEvents: number;
  uniqueUsers: number;
  moduleBreakdown: Record<string, number>;
  eventTypeBreakdown: Record<string, number>;
  recentActivity: Array<{ date: string; events: number }>;
  topUsers: Array<{ username: string; displayName: string; eventCount: number }>;
}

interface UseEventStatsOptions {
  refreshInterval?: number;
  immediate?: boolean;
}

export function useEventStats(options: UseEventStatsOptions = {}) {
  const { refreshInterval = 30000, immediate = true } = options; // 30 seconds default
  
  const [stats, setStats] = useState<EventStats | null>(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchStats = async () => {
    try {
      setError(null);
      const data = await eventsService.getEventStats();
      setStats(data);
      setLastUpdated(new Date());
    } catch (err: any) {
      setError(err.message || 'Failed to fetch event statistics');
      console.error('Event stats fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const refresh = () => {
    setLoading(true);
    fetchStats();
  };

  useEffect(() => {
    if (immediate) {
      fetchStats();
    }

    if (refreshInterval > 0) {
      const interval = setInterval(fetchStats, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [refreshInterval, immediate]);

  return {
    stats,
    loading,
    error,
    lastUpdated,
    refresh
  };
}

export default useEventStats;