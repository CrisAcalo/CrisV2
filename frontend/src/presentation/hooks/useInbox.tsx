import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Mail, Search } from 'lucide-react';
import { AdminAction } from '../components/admin/AdminAction';
import { useMessages } from './useMessages';

export function useInbox(deleted: boolean) {
  const [input, setInput] = useState('');
  const [filters, setFilters] = useState({ search: '', unread: false, page: 1 });
  const term = input.trim();

  useEffect(() => {
    if (term === filters.search) return;
    const timer = setTimeout(() => {
      setFilters(current => ({ ...current, search: term, page: 1 }));
    }, 350);
    return () => clearTimeout(timer);
  }, [term, filters.search]);

  const query = useMessages({ ...filters, deleted, limit: 10 });
  const info = query.data?.pagination;
  const first = info && info.total ? (info.page - 1) * info.limit + 1 : 0;
  const goTo = (page: number) => setFilters(current => ({ ...current, page }));
  const controls = (
    <div className="admin-resource-toolbar admin-inbox-controls">
      <div className="admin-search">
        <Search size={17} aria-hidden="true" />
        <input type="search" aria-label={deleted ? 'Buscar en papelera' : 'Buscar en mensajes'}
          placeholder="Remitente, asunto o texto" maxLength={200} autoComplete="off"
          value={input} onChange={event => setInput(event.target.value)} />
      </div>
      <AdminAction icon={<Mail size={16} />} aria-pressed={filters.unread}
        tone={filters.unread ? 'primary' : 'neutral'}
        onClick={() => setFilters(current => ({ ...current, unread: !current.unread, page: 1 }))}>
        Solo sin leer{info && ` (${info.unread})`}
      </AdminAction>
      <nav className="admin-inbox-pages" aria-label="Páginas de mensajes">
        <span className="admin-resource-count" role="status">
          {info ? (info.total ? `${first}–${Math.min(info.page * info.limit, info.total)} de ${info.total}` : '0 mensajes')
            : query.isLoading ? 'Cargando…' : ''}
        </span>
        <AdminAction iconOnly icon={<ChevronLeft size={18} />} disabled={!info || info.page <= 1}
          onClick={() => info && goTo(info.page - 1)}>Página anterior</AdminAction>
        <AdminAction iconOnly icon={<ChevronRight size={18} />} disabled={!info || info.page >= info.pages}
          onClick={() => info && goTo(info.page + 1)}>Página siguiente</AdminAction>
      </nav>
    </div>
  );

  return { query, controls, filtered: Boolean(filters.search || filters.unread) };
}
