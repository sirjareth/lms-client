export const ADMIN_LAST_PAGE_KEY = 'codegoAdminLastPage';

export function getLastBatchStorageKey(user) {
  return `codegoLastTrainerBatch:${user?._id || user?.email || 'default'}`;
}

export function getAdminLandingPath() {
  const lastPage = window.localStorage.getItem(ADMIN_LAST_PAGE_KEY);
  return lastPage === '/admin' || lastPage === '/trainer' ? lastPage : '/trainer';
}
