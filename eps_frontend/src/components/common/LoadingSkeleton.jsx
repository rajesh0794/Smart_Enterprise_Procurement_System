function Rows() {
  return (
    <div className="placeholder-rows">
      {[0, 1, 2, 3, 4].map((i) => (
        <div className="placeholder-row" key={i}>
          <span className="skeleton" />
          <span className="skeleton" />
          <span className="skeleton" />
        </div>
      ))}
    </div>
  )
}

export default function LoadingSkeleton({ variant = 'dashboard', label = 'Loading dashboard' }) {
  return (
    <div className="loading-skeleton" role="status" aria-label={label}>
      <div aria-hidden="true">
        {variant !== 'rows' && (
          <div className="placeholder-heading">
            <span className="skeleton" />
            <span className="skeleton" />
          </div>
        )}
        {variant === 'dashboard' && (
          <div className="kpi-grid">
            {[0, 1, 2, 3].map((i) => (
              <article key={i}>
                <span className="skeleton" />
                <span className="skeleton" />
                <span className="skeleton" />
              </article>
            ))}
          </div>
        )}
        {variant === 'rows' ? <Rows /> : (
          <div className={variant === 'dashboard' ? 'dashboard-grid' : undefined}>
            <div className="content-panel"><Rows /></div>
            {variant === 'dashboard' && (
              <div className="content-panel placeholder-chart">
                {[42, 65, 56, 84, 69, 92].map(height => (
                  <span key={height} className="skeleton" style={{ height: height + '%' }} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
