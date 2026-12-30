import { useState } from 'react';
import { civicApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import type { AuthValue, Organisation } from '../../types';
import { FormModal, ListPage, send, useRecords } from './common';

export function OrganisationsPage() {
  const { organisations, refresh } = useAuth() as unknown as AuthValue & { refresh: () => void };
  const { records, error, reload } = useRecords<Organisation>(civicApi.listOrganisations, organisations);
  const [adding, setAdding] = useState(false);
  const taken = (key: 'name' | 'shortCode', label: string) => (value: string) =>
    records.some((o) => o[key].toLowerCase() === value.toLowerCase()) ? `An organisation with this ${label} already exists.` : '';

  return (
    <ListPage title="Organisations" subtitle="Civic bodies that use CivicPulse" rows={records} error={error}
      text={(o) => `${o.name} ${o.shortCode} ${o.city ?? o.region ?? ''}`}
      actions={[{ label: 'Add organisation', onClick: () => setAdding(true) }]}
      columns={[
        { header: 'Name', cell: (o) => <strong>{o.name}</strong> },
        { header: 'Short code', cell: (o) => o.shortCode },
        { header: 'City / region', cell: (o) => o.city ?? o.region ?? '—' },
      ]}>
      {adding && (
        <FormModal title="Add organisation" onClose={() => setAdding(false)}
          fields={[
            { name: 'name', label: 'Name', check: taken('name', 'name') },
            { name: 'shortCode', label: 'Short code', check: taken('shortCode', 'short code') },
            { name: 'city', label: 'City' },
          ]}
          onSubmit={async (v) => {
            const failure = await send(() => civicApi.createOrganisation({ name: v.name.trim(), shortCode: v.shortCode.trim().toUpperCase(), city: v.city.trim() }));
            if (!failure) { reload(); refresh(); }
            return failure;
          }} />
      )}
    </ListPage>
  );
}
