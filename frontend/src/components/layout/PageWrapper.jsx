function PageWrapper({ title, subtitle, actions, children }) {
  return (
    <main className="page">
      {(title || actions) && (
        <div className="page-header">
          <div>
            {title && <h1 className="page-title">{title}</h1>}
            {subtitle && <p className="page-subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="page-actions">{actions}</div>}
        </div>
      )}
      {children}
    </main>
  );
}

export default PageWrapper;
