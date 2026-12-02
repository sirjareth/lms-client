export const ADMIN_LAST_PAGE_KEY = 'codegoAdminLastPage';

export function getAdminLandingPath() {
  const lastPage = window.localStorage.getItem(ADMIN_LAST_PAGE_KEY);
  return lastPage === '/admin' || lastPage === '/trainer' ? lastPage : '/trainer';
}
