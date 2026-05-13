import { Link } from 'react-router-dom';

function AlertBanner({ title, detail, time, onDismiss }) {
  return (
    <div className="alert-banner" role="alert">
      <span className="alert-banner-icon" aria-hidden>!</span>
      <div className="alert-banner-body">
        <span className="alert-banner-title">{title}</span>
        <span className="alert-banner-meta">
          {detail}{time ? ` - ${time}` : ''}
        </span>
      </div>
      <Link to="/alerts" className="alert-banner-link">View alerts</Link>
      {onDismiss && (
        <button className="alert-banner-dismiss" onClick={onDismiss} aria-label="Dismiss">
          x
        </button>
      )}
    </div>
  );
}

export default AlertBanner;
