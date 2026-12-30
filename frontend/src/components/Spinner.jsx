import './Spinner.css'

export default function Spinner({
  size = 'md',
  label = '',
  fullScreen = false,
  inline = false,
  light = false,
  className = '',
}) {
  const spinnerEl = (
    <span
      className={`zb-spinner zb-spinner-${size}${light ? ' zb-spinner-light' : ''}`}
      role="status"
      aria-label={label || 'Loading'}
    />
  )

  if (inline) {
    return (
      <span className={`zb-spinner-inline ${className}`.trim()}>
        {spinnerEl}
        {label ? <span className="zb-spinner-label">{label}</span> : null}
      </span>
    )
  }

  return (
    <div
      className={`zb-spinner-wrap${fullScreen ? ' zb-spinner-fullscreen' : ''} ${className}`.trim()}
    >
      {spinnerEl}
      {label ? <span className="zb-spinner-label">{label}</span> : null}
    </div>
  )
}
