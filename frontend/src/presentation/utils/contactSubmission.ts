type ContactFields = { name: string; email: string; subject: string; content: string };
type PendingStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function session(): PendingStorage | undefined {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function createContactSubmissions(storage = session()) {
  const pending = new Map<string, string>();

  return async ({ name, email, subject, content }: ContactFields) => {
    // The verification token changes on every attempt. Keep contact details out of storage.
    const fields = JSON.stringify([name, email, subject, content].map(value => value.trim()));
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(fields));
    const key = 'contact:pending:' + Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    let submissionId = pending.get(key);
    if (!submissionId) {
      try {
        const saved = storage?.getItem(key);
        if (saved && uuid.test(saved)) submissionId = saved;
      } catch { /* Storage may be unavailable in private browsing. */ }
      submissionId ??= crypto.randomUUID();
      pending.set(key, submissionId);
      try {
        storage?.setItem(key, submissionId);
      } catch { /* In-memory retries still work. */ }
    }

    return {
      submissionId,
      clear() {
        pending.delete(key);
        try {
          if (storage?.getItem(key) === submissionId) storage.removeItem(key);
        } catch { /* Storage is optional. */ }
      },
    };
  };
}
