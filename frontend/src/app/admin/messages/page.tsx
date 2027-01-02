'use client';

import { Eye, Mail, MailOpen, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { AdminAction, AdminActionLink } from '@/src/presentation/components/admin/AdminAction';
import { AdminPageHeader } from '@/src/presentation/components/admin/AdminPageHeader';
import { AdminResourceTable } from '@/src/presentation/components/admin/AdminResourceTable';
import { AdminBadge, AdminRecord, formatAdminDate } from '@/src/presentation/components/admin/AdminTableFields';
import { MessageDetailModal } from '@/src/presentation/components/admin/MessageDetailModal';
import { ConfirmModal } from '@/src/presentation/components/common/ConfirmModal';
import { useMarkMessageAsRead, useSoftDeleteMessage } from '@/src/presentation/hooks/useMessages';
import { useInbox } from '@/src/presentation/hooks/useInbox';
import { getApiErrorMessage } from '@/src/presentation/utils/apiErrors';
import type { MessageHeader } from '@/src/application/use-cases/MessageUseCase';

const subject = (message: MessageHeader) => message.subject || 'Sin asunto';

export default function AdminMessagesPage() {
  const { query, controls, filtered } = useInbox(false);
  const markRead = useMarkMessageAsRead();
  const remove = useSoftDeleteMessage();
  const [selected, setSelected] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<MessageHeader | null>(null);

  async function changeReadStatus(id: string, isRead: boolean, showSuccess = true) {
    if (markRead.isPending) return;
    try {
      await markRead.mutateAsync({ id, isRead });
      if (showSuccess) toast.success(isRead ? 'Marcado como leído' : 'Marcado como no leído');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo actualizar el mensaje'));
    }
  }

  async function moveToTrash() {
    if (!deleting || remove.isPending) return;
    try {
      await remove.mutateAsync(deleting.id);
      toast.success('Mensaje enviado a la papelera');
      setDeleting(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo mover el mensaje a la papelera'));
    }
  }

  return (
    <div className="admin-list-page">
      <AdminPageHeader title="Mensajes" description="Revisa los mensajes recibidos desde tu portafolio." actions={
        <AdminActionLink href="/admin/messages/trash" icon={<Trash2 size={17} />}>Papelera</AdminActionLink>
      } />
      {controls}
      <AdminResourceTable
        query={query}
        name="Mensajes"
        actionSize="triple"
        emptyTitle={filtered ? 'Sin resultados' : 'Aún no hay mensajes'}
        emptyDescription={filtered ? 'Prueba con otra búsqueda o cambia el filtro.' : 'Los mensajes del formulario de contacto aparecerán aquí.'}
        columns={[
          { label: 'Remitente', cell: (item) => <AdminRecord title={item.senderName} detail={item.senderEmail} /> },
          {
            label: 'Asunto',
            cell: (item) => (
              <AdminRecord title={
                <button type="button" className="admin-record-link" onClick={() => setSelected(item.id)}>{subject(item)}</button>
              } />
            ),
          },
          { label: 'Estado', size: 'status', cell: (item) => <AdminBadge tone={item.isRead ? 'neutral' : 'accent'}>{item.isRead ? 'Leído' : 'No leído'}</AdminBadge> },
          { label: 'Fecha', size: 'date', cell: (item) => formatAdminDate(item.createdAt) },
        ]}
        actions={(item) => (
          <>
            <AdminAction icon={<Eye size={17} />} title="Ver mensaje" onClick={() => setSelected(item.id)} iconOnly>
              Ver {subject(item)}
            </AdminAction>
            <AdminAction
              icon={item.isRead ? <Mail size={17} /> : <MailOpen size={17} />}
              title={item.isRead ? 'Marcar como no leído' : 'Marcar como leído'}
              pending={markRead.isPending && markRead.variables?.id === item.id}
              disabled={markRead.isPending}
              onClick={() => changeReadStatus(item.id, !item.isRead)}
              iconOnly
            >
              {item.isRead ? 'Marcar como no leído' : 'Marcar como leído'} {subject(item)}
            </AdminAction>
            <AdminAction icon={<Trash2 size={17} />} title="Mover a la papelera" tone="danger"
              onClick={() => setDeleting(item)} pending={remove.isPending && deleting?.id === item.id} iconOnly>
              Mover a la papelera {subject(item)}
            </AdminAction>
          </>
        )}
      />
      {selected && <MessageDetailModal
        key={selected}
        id={selected}
        onClose={() => setSelected(null)}
        onMarkRead={changeReadStatus}
        busy={markRead.isPending}
      />}
      <ConfirmModal
        isOpen={deleting !== null}
        title="Mover a la papelera"
        message={`¿Mover «${deleting ? subject(deleting) : ''}» a la papelera? Podrás restaurar el mensaje después.`}
        confirmText="Mover a la papelera"
        onConfirm={moveToTrash}
        onClose={() => { if (!remove.isPending) setDeleting(null); }}
        isDestructive={false}
        isLoading={remove.isPending}
      />
    </div>
  );
}
