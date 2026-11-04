export default function Modal({ title, children, onClose, wide = false }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="page-header" style={{ marginBottom: '1rem' }}>
          <h2>{title}</h2>
          <button className="btn secondary" type="button" onClick={onClose}>
            إغلاق
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
