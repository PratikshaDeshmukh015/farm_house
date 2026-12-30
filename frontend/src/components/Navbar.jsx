import React, { useEffect, useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';

function Navbar({ user, onLogout }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const closeOnDesktopResize = () => {
      if (window.innerWidth > 900) setMenuOpen(false);
    };

    window.addEventListener('resize', closeOnDesktopResize);
    return () => window.removeEventListener('resize', closeOnDesktopResize);
  }, [menuOpen]);

  const handleLogout = () => {
    onLogout();
    navigate('/');
    setMenuOpen(false);
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <nav className="navbar">
      <div className="navbar-container">
        {/* Logo */}
        <Link to="/" className="navbar-logo" onClick={closeMenu}>
          <div className="logo-icon">🏡</div>
          <div className="logo-text">
            <span className="logo-name">Farm House</span>
            <span className="logo-tagline">Relax · Reconnect · Rejuvenate</span>
          </div>
        </Link>

        {/* Desktop & Mobile Navigation Links */}
        <div className={`nav-menu ${menuOpen ? 'open' : ''}`}>
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeMenu}
          >
            Home
          </NavLink>

          <NavLink
            to="/farmhouses"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeMenu}
          >
            Farm Houses
          </NavLink>

          <NavLink
            to="/about"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeMenu}
          >
            About
          </NavLink>

          <NavLink
            to="/contact"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeMenu}
          >
            Contact
          </NavLink>

          {/* User Auth Section */}
          {user ? (
            <div className="nav-user-actions">
              <NavLink
                to="/my-bookings"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={closeMenu}
              >
                My Bookings
              </NavLink>

              {user.role === 'OWNER' && (
                <NavLink
                  to="/owner-dashboard"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeMenu}
                >
                  Owner Panel
                </NavLink>
              )}

              {(user.role === 'ADMIN' || user.role === 'SUPERADMIN') && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={closeMenu}
                >
                  Admin
                </NavLink>
              )}

              <span className="nav-user-welcome">Hi, {user.name?.split(' ')[0]}</span>
              <button onClick={handleLogout} className="nav-btn-logout">Logout</button>
            </div>
          ) : (
            <div className="nav-auth-buttons">
              <NavLink
                to="/login"
                className={({ isActive }) => `nav-btn-login ${isActive ? 'active-btn' : ''}`}
                onClick={closeMenu}
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                className="nav-btn-signup"
                onClick={closeMenu}
              >
                Sign Up
              </NavLink>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <button
          className={`hamburger ${menuOpen ? 'active' : ''}`}
          type="button"
          onClick={() => setMenuOpen((isOpen) => !isOpen)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>

      <div className={`mobile-menu-layer ${menuOpen ? 'is-open' : ''}`} aria-hidden={!menuOpen}>
        <button
          className="mobile-menu-scrim"
          type="button"
          aria-label="Close navigation menu"
          tabIndex={menuOpen ? 0 : -1}
          onClick={closeMenu}
        />
        <aside className="mobile-menu-drawer" id="mobile-navigation" aria-label="Mobile navigation">
          {user && (
            <div className="mobile-user-profile">
              <span className="mobile-user-avatar" aria-hidden="true">
                {user.name?.trim()?.charAt(0) || 'G'}
              </span>
              <span className="mobile-user-details">
                <strong>{user.name || 'Guest'}</strong>
                <small>{user.role || 'Member'}</small>
              </span>
            </div>
          )}

          <nav className="mobile-nav-links" aria-label="Mobile">
            <NavLink to="/" end className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`} onClick={closeMenu}>
              Home
            </NavLink>
            <NavLink to="/farmhouses" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`} onClick={closeMenu}>
              Farm Houses
            </NavLink>
            <NavLink to="/about" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`} onClick={closeMenu}>
              About
            </NavLink>
            <NavLink to="/contact" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`} onClick={closeMenu}>
              Contact
            </NavLink>
            {user && (
              <NavLink to="/my-bookings" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`} onClick={closeMenu}>
                My Bookings
              </NavLink>
            )}
            {user?.role === 'OWNER' && (
              <NavLink to="/owner-dashboard" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`} onClick={closeMenu}>
                Owner Panel
              </NavLink>
            )}
            {(user?.role === 'ADMIN' || user?.role === 'SUPERADMIN') && (
              <NavLink to="/admin" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`} onClick={closeMenu}>
                Admin
              </NavLink>
            )}
          </nav>

          <div className="mobile-drawer-footer">
            {user ? (
              <button onClick={handleLogout} className="nav-btn-logout mobile-logout">Logout</button>
            ) : (
              <div className="mobile-auth-actions">
                <NavLink to="/login" className="nav-btn-login" onClick={closeMenu}>Login</NavLink>
                <NavLink to="/register" className="nav-btn-signup" onClick={closeMenu}>Sign Up</NavLink>
              </div>
            )}
          </div>
        </aside>
      </div>
    </nav>
  );
}

export default Navbar;
