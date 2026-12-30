import { useState } from 'react';
import { civicApi } from '../../api/services';
import { CATEGORIES } from '../../mocks/departments';
import { FormModal, ListPage, send, splitChecks } from './common';
import { useDirectory } from './useDirectory';

export function AdminDepartmentsPage() {
  const { departments, orgName, orgOptions } = useDirectory();
  const [adding, setAdding] = useState(false);

  return (
    <ListPage title="Departments" subtitle="Departments in every organisation" rows={departments.records} error={departments.error}
      text={(d) => `${d.name} ${orgName(d.orgId)} ${d.categories?.join(' ') ?? ''}`}
      actions={[{ label: 'Add department', onClick: () => setAdding(true) }]}
      columns={[
        { header: 'Department', cell: (d) => <strong>{d.name}</strong> },
        { header: 'Organisation', cell: (d) => orgName(d.orgId) },
        { header: 'Issue categories', cell: (d) => d.categories?.join(', ') || '—' },
      ]}>
      {adding && (
        <FormModal title="Add department" onClose={() => setAdding(false)}
          fields={[
            { name: 'orgId', label: 'Organisation', type: 'select', options: orgOptions },
            {
              name: 'name', label: 'Department name',
              check: (value, v) => departments.records.some((d) => d.orgId === v.orgId && d.name.toLowerCase() === value.toLowerCase())
                ? 'This organisation already has a department with this name.' : '',
            },
            { name: 'categories', label: 'Issue categories', type: 'checks', options: () => (CATEGORIES as string[]).map((c) => ({ value: c, label: c })) },
          ]}
          onSubmit={async (v) => {
            const failure = await send(() => civicApi.createDepartment({ orgId: v.orgId, name: v.name.trim(), categories: splitChecks(v.categories) }));
            if (!failure) departments.reload();
            return failure;
          }} />
      )}
    </ListPage>
  );
}
