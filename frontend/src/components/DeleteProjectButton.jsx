import { useEffect, useRef, useState } from 'react';
import { getCurrentUser } from '../services/api';

// Shares session validation and inline confirmation between project views.
const DeleteProjectButton = ({ projectName, onConfirm, label = 'Delete', onConfirmationChange, buttonClassName = 'button ghost' }) => {
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(null);
  const [error, setError] = useState(null);
  const controllerRef = useRef(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const handleOpen = async () => {
    if (pending) return;

    const controller = new AbortController();
    controllerRef.current = controller;
    setPending('checking');
    setError(null);

    try {
      await getCurrentUser({ signal: controller.signal });
      if (!controller.signal.aborted) {
        setConfirming(true);
        onConfirmationChange?.(true);
      }
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message);
    } finally {
      if (!controller.signal.aborted) setPending(null);
    }
  };

  const handleConfirm = async () => {
    if (pending) return;

    const controller = controllerRef.current;
    setPending('deleting');
    setError(null);

    try {
      // The DELETE request still validates authentication on the backend.
      await onConfirm();
      if (!controller.signal.aborted) {
        setConfirming(false);
        onConfirmationChange?.(false);
      }
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message);
    } finally {
      if (!controller.signal.aborted) setPending(null);
    }
  };

  const handleCancel = () => {
    controllerRef.current?.abort();
    setConfirming(false);
    onConfirmationChange?.(false);
    setError(null);
  };

  return (
    <div>
      {confirming ? (
        <>
          <p>Delete “{projectName}” and all its tasks?</p>
          <div className="form-actions">
            <button className="button danger" type="button" onClick={handleConfirm} disabled={Boolean(pending)}>
              {pending === 'deleting' ? 'Deleting…' : 'Delete'}
            </button>
            <button className="button ghost" type="button" onClick={handleCancel} disabled={Boolean(pending)}>
              Cancel
            </button>
          </div>
        </>
      ) : (
        <button className={buttonClassName} type="button" onClick={handleOpen} disabled={Boolean(pending)}>
          {pending === 'checking' ? 'Checking session…' : label}
        </button>
      )}
      {error && <div className="error" role="alert">{error}</div>}
    </div>
  );
};

export default DeleteProjectButton;
