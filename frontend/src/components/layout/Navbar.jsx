import { NavLink, Link } from 'react-router-dom';
import { currentUser, currentReadings, thresholds } from '../../data/mockData';

function Navbar() {
  const overThreshold = currentReadings.heartRate > thresholds.maxHR;
  const dotClass = overThreshold ? 'pulse-dot pulse-dot--danger' : 'pulse-dot';
  const dotLabel = `Heart rate ${currentReadings.heartRate} bpm${overThreshold ? ' - above threshold' : ''}`;

  return (
    <header className="navbar">
      <nav className="navbar-inner">
        <Link to="/dashboard" className="logo" aria-label="VitalWatch home">
          <span className={dotClass} aria-label={dotLabel} title={dotLabel} />
          Vital<span className="logo-accent">Watch</span>
        </Link>

        <ul className="nav-links">
          <li><NavLink to="/dashboard">Dashboard</NavLink></li>
          <li><NavLink to="/trends">Trends</NavLink></li>
          <li><NavLink to="/alerts">Alerts</NavLink></li>
          <li><NavLink to="/coach">AI Coach</NavLink></li>
          <li><NavLink to="/settings">Settings</NavLink></li>
        </ul>

        <div className="avatar-pill" aria-label={`Signed in as ${currentUser.name}`}>
          <span className="avatar-circle">{currentUser.initials}</span>
          {currentUser.name.split(' ')[0]}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
