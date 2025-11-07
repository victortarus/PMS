import { useState, useEffect } from 'react';

interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

interface UseApiOptions {
  immediate?: boolean;
}

interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    pages: number;
    per_page: number;
    total: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

export function useApi<T>(
  apiCall: () => Promise<T>,
  options: UseApiOptions = { immediate: true }
): UseApiState<T> & { refetch: () => Promise<void> } {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: options.immediate !== false,
    error: null,
  });

  const fetchData = async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const result = await apiCall();
      setState({ data: result, loading: false, error: null });
    } catch (error: any) {
      setState({ data: null, loading: false, error: error.message || 'An error occurred' });
    }
  };

  useEffect(() => {
    if (options.immediate !== false) {
      fetchData();
    }
  }, []);

  return {
    ...state,
    refetch: fetchData,
  };
}

// New hook for paginated data
export function usePaginatedApi<T>(
  apiCall: (params: any) => Promise<PaginatedResponse<T>>,
  initialParams: any = {},
  options: UseApiOptions = { immediate: true }
) {
  const [state, setState] = useState<{
    data: T[];
    pagination: PaginatedResponse<T>['pagination'] | null;
    loading: boolean;
    error: string | null;
  }>({
    data: [],
    pagination: null,
    loading: options.immediate !== false,
    error: null,
  });

  const [params, setParams] = useState(initialParams);

  const fetchData = async (newParams?: any) => {
    const currentParams = newParams || params;
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const result = await apiCall(currentParams);
      setState({ 
        data: result.data, 
        pagination: result.pagination,
        loading: false, 
        error: null 
      });
    } catch (error: any) {
      setState({ 
        data: [], 
        pagination: null,
        loading: false, 
        error: error.message || 'An error occurred' 
      });
    }
  };

  const updateParams = (newParams: any) => {
    const updatedParams = { ...params, ...newParams };
    setParams(updatedParams);
    fetchData(updatedParams);
  };

  useEffect(() => {
    if (options.immediate !== false) {
      fetchData();
    }
  }, []);

  return {
    ...state,
    params,
    updateParams,
    refetch: () => fetchData(),
  };
}