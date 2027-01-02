'use client';

import { AdminTrashList } from '@/src/presentation/components/admin/AdminTrashList';
import { AdminRecord } from '@/src/presentation/components/admin/AdminTableFields';
import { useHardDeleteMessage, useRestoreMessage } from '@/src/presentation/hooks/useMessages';
import { useInbox } from '@/src/presentation/hooks/useInbox';

export default function AdminMessagesTrashPage() {
  const { query, controls, filtered } = useInbox(true);
  const restore = useRestoreMessage();
  const remove = useHardDeleteMessage();

  return <AdminTrashList
    name="Mensajes"
    href="/admin/messages"
    query={query}
    restore={restore.mutateAsync}
    remove={remove}
    itemLabel={(item) => item.subject || 'Sin asunto'}
    description="Los mensajes se conservan hasta que confirmes su eliminación definitiva. Puedes restaurarlos para volver a leerlos."
    controls={controls}
    filtered={filtered}
    columns={[
      { label: 'Remitente', cell: (item) => <AdminRecord title={item.senderName} detail={item.senderEmail} /> },
      { label: 'Asunto', cell: (item) => item.subject || 'Sin asunto' },
    ]}
  />;
}
