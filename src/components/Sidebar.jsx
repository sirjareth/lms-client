import { NavLink, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ADMIN_LAST_PAGE_KEY } from '../utils/adminNavigation';

export default function Sidebar() {
  const { user } = useAuth();
  const location = useLocation();
  const isAdmin = user?.role === 'admin' || user?.isAdmin;

  useEffect(() => {
    if (isAdmin && (location.pathname === '/admin' || location.pathname === '/trainer')) {
      window.localStorage.setItem(ADMIN_LAST_PAGE_KEY, location.pathname);
    }
  }, [isAdmin, location.pathname]);

  return (
    <div
      className="d-flex flex-column p-3 text-white"
      style={{
        width: '280px',
        minHeight: '100vh',
        backgroundColor: '#0f172a',
        borderRight: '1px solid #1e293b'
      }}
    >
      {/* Brand / Logo */}
      <div className="d-flex align-items-center mb-4 px-2 pt-2">
        <img className="codego-brand-logo me-2" src="/codego-logo.png" alt="" />
        <h4 className="codego-brand-name mb-0">CodeGo</h4>
      </div>

      {/* Navigation Section */}
      <div className="mb-3 px-2 text-uppercase text-secondary fw-bold" style={{ fontSize: '0.7rem', letterSpacing: '0.5px' }}>
        Navigation
      </div>
      <ul className="nav nav-pills flex-column mb-auto gap-1">
        <li className="nav-item">
          <NavLink
            to={user?.role === 'trainer' || isAdmin ? '/trainer' : '/dashboard'}
            className={({ isActive }) => `nav-link text-white py-2${isActive ? ' active bg-kodigo-blue' : ''}`}
          >
            <i className="bi bi-journal-text me-2"></i> Sessions
          </NavLink>
        </li>
        {isAdmin && (
          <li className="nav-item">
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link text-white py-2${isActive ? ' active bg-kodigo-blue' : ''}`}
            >
              <i className="bi bi-people me-2"></i> Enrollment
            </NavLink>
          </li>
        )}
        <li>
          <a href="#notes" className="nav-link text-white-50 py-2" onClick={(e) => e.preventDefault()}>
            <i className="bi bi-journal me-2"></i> Notes
          </a>
        </li>
        <li>
          <a href="#recordings" className="nav-link text-white-50 py-2" onClick={(e) => e.preventDefault()}>
            <i className="bi bi-camera-video me-2"></i> Recordings
          </a>
        </li>
        <li>
          <a href="#requirements" className="nav-link text-white-50 py-2" onClick={(e) => e.preventDefault()}>
            <i className="bi bi-check2-square me-2"></i> Requirements
          </a>
        </li>
      </ul>

    </div>
  );
}
