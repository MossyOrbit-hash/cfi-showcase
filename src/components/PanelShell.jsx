function PanelShell({ children, onClose }) {
    return (
      <div
        className="panel-overlay"
        onClick={onClose}
      >
        <div
          className="panel-shell"
          onClick={(event) => event.stopPropagation()}
        >
          <button
            className="panel-close"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
  
          {children}
        </div>
      </div>
    );
  }
  
  export default PanelShell;