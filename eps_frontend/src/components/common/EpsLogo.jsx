import faviconSvg from '../../assets/favicon.svg'
import logoSvg from '../../assets/logo.svg'

function EpsLogo({ dark = false, subtitle = 'Enterprise Platform', suffix = null }) {
  if (!dark && !subtitle) {
    return (
      <span className="eps-logo-lockup">
        <img src={logoSvg} alt="Procure Flow" className="eps-logo-wordmark-img" />
        {suffix}
      </span>
    )
  }

  if (!dark) {
    return (
      <span className="eps-logo-lockup">
        <img src={logoSvg} alt="Procure Flow Enterprise Platform" className="eps-logo-wordmark-img" />
        {suffix}
      </span>
    )
  }

  return (
    <span className="eps-logo-lockup is-dark">
      <span className="sidebar-logo-pill">
        <img src={logoSvg} alt="Procure Flow Enterprise Platform" className="sidebar-logo-svg" />
      </span>
      <span className="eps-logo-badge eps-logo-compact" aria-hidden="true">
        <img src={faviconSvg} alt="Procure Flow" className="eps-logo-icon-img" />
      </span>
      {suffix}
    </span>
  )
}

export default EpsLogo
