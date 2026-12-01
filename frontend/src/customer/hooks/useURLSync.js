import { useEffect } from 'react';

/**
 * Custom hook for managing URL search parameters synchronization
 * Centralizes URL sync logic and eliminates duplicate useEffect patterns
 * 
 * Usage:
 * useURLSync({
 *   params: { tab: activeTab, view: activeView },
 *   defaults: { tab: 'in-progress', view: 'dashboard' },
 *   setSearchParams
 * })
 * 
 * Parameters:
 * - params: Object with current state values to sync to URL
 * - defaults: Object with default values (params not matching defaults are omitted)
 * - setSearchParams: Function from useSearchParams hook
 * - dependencies: Array of dependencies to trigger sync (required)
 */
export const useURLSync = ({ 
  params = {}, 
  defaults = {}, 
  setSearchParams,
  dependencies = []
}) => {
  useEffect(() => {
    const newParams = {};
    
    // Only add non-default values to URL
    Object.keys(params).forEach(key => {
      if (params[key] !== defaults[key] && params[key]) {
        newParams[key] = params[key];
      }
    });
    
    setSearchParams(newParams);
  }, dependencies);
};
