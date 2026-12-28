import { describeError } from '../../api/client';
import { notify } from '../Feedback';
import { useState } from 'react';
import { Dialog } from '../Dialog';
import { useExtendExpiration, useDeleteEnvironment } from '../../hooks/useEphemeralApps';
import type { EphemeralApplication } from '../../api/types';
export function UpdateAppModal({
  app,
  remove,
  onClose,
}: {
  app: EphemeralApplication;
  remove: boolean;
  onClose: () => void;
}) {
  const update = useExtendExpiration(),
    del = useDeleteEnvironment(),
    [confirm, type] = useState(''),
    [invalid, warn] = useState(false),
    [date, setDate] = useState('');
  const { name, namespace = 'default' } = app.metadata;
  const action = remove ? 'Delete environment' : 'Update expiration';
  return (
    <Dialog title={action} close={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (del.isPending || update.isPending || (remove && confirm !== name)) return;
          if (!remove && !(Date.parse(date) > Date.now())) {
            warn(true);
            return;
          }
          const opts = {
            onSuccess: () => {
              notify(
                (remove ? 'Deletion requested for ' : 'Expiration updated for ') +
                  namespace +
                  '/' +
                  name,
              );
              onClose();
            },
          };
          if (remove) del.mutate({ name, namespace }, opts);
          else
            update.mutate({ name, namespace, expirationDate: new Date(date).toISOString() }, opts);
        }}
      >
        <strong>
          {namespace} / {name}
        </strong>
        {remove ? (
          <>
            <p>
              This removes the environment and its deployed resources. This action cannot be undone.
            </p>
            <label>
              Type {name} to confirm
              <input
                className="cat-control"
                autoComplete="off"
                value={confirm}
                onChange={(e) => type(e.target.value)}
              />
            </label>
          </>
        ) : (
          <>
            <p>Current expiration · {new Date(app.spec.expirationDate).toLocaleString()}</p>
            <div
              className="cat-toolbar"
              role="group"
              aria-label="Extend from current expiration or now"
            >
              {[1, 6, 24].map((h) => (
                <button
                  className="btn btn-secondary"
                  key={h}
                  type="button"
                  onClick={() => {
                    const next = new Date(
                      Math.ceil(
                        (Math.max(Date.now(), Date.parse(app.spec.expirationDate)) + h * 3600000) /
                          60000,
                      ) * 60000,
                    );
                    setDate(
                      new Date(next.getTime() - next.getTimezoneOffset() * 60000)
                        .toISOString()
                        .slice(0, 16),
                    );
                    warn(false);
                  }}
                >
                  +{h}h
                </button>
              ))}
            </div>
            <label>
              New expiration · local time
              <input
                required
                className="cat-control"
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
          </>
        )}
        {(update.isError || del.isError) && (
          <p role="alert">{describeError(remove ? del.error : update.error)}</p>
        )}
        {invalid && <p role="alert">Choose a future expiration.</p>}
        <footer>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            aria-busy={update.isPending || del.isPending}
            disabled={update.isPending || del.isPending || (remove && confirm !== name)}
            className={'btn ' + (remove ? 'danger' : 'btn-primary')}
          >
            {action}
          </button>
        </footer>
      </form>
    </Dialog>
  );
}
