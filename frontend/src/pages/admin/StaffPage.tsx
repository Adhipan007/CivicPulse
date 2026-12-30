import { useState } from 'react';
import { civicApi } from '../../api/services';
import type { Role } from '../../types';
import { FormModal, ListPage, send, type Field } from './common';
import { useDirectory } from './useDirectory';

export function StaffPage() {
  const { users, departments, orgName, orgOptions } = useDirectory();
  const [adding, setAdding] = useState<Role | null>(null);
  const staff = users.records.filter((u) => u.role === 'Department Manager' || u.role === 'Field Officer');

  const common: Field[] = [
    { name: 'name', label: 'Full name' },
    {
      name: 'email', label: 'Email', type: 'email',
      check: (value) => users.records.some((u) => u.email?.toLowerCase() === value.toLowerCase()) ? 'A user with this email already exists.' : '',
    },
    {
      name: 'phone', label: 'Phone', type: 'tel',
      check: (value) => users.records.some((u) => u.phone?.replace(/\D/g, '') === value.replace(/\D/g, '')) ? 'A user with this phone number already exists.' : '',
    },
    { name: 'orgId', label: 'Organisation', type: 'select', options: orgOptions, resets: ['department'] },
    {
      name: 'department', label: 'Department', type: 'select',
      options: (v) => departments.records.filter((d) => d.orgId === v.orgId).map((d) => ({ value: d.name, label: d.name })),
    },
  ];
  const officerOnly: Field[] = [
    { name: 'skills', label: 'Skills (separate with commas)' },
    { name: 'maxOpenTasks', label: 'Maximum open tasks', type: 'number' },
  ];
  const password: Field = { name: 'temporaryPassword', label: 'Temporary password (8 or more characters)', type: 'password' };

  return (
    <ListPage title="Staff" subtitle="Department managers and field officers" rows={staff} error={users.error}
      text={(u) => `${u.name} ${u.email} ${u.role} ${u.department} ${orgName(u.orgId)}`}
      actions={[
        { label: 'Add manager', onClick: () => setAdding('Department Manager') },
        { label: 'Add field officer', onClick: () => setAdding('Field Officer') },
      ]}
      columns={[
        { header: 'Name', cell: (u) => <strong>{u.name}</strong> },
        { header: 'Role', cell: (u) => u.role },
        { header: 'Email', cell: (u) => u.email },
        { header: 'Phone', cell: (u) => u.phone || '—' },
        { header: 'Organisation', cell: (u) => orgName(u.orgId) },
        { header: 'Department', cell: (u) => u.department || '—' },
      ]}>
      {adding && (
        <FormModal title={adding === 'Field Officer' ? 'Add field officer' : 'Add manager'} onClose={() => setAdding(null)}
          fields={[...common, ...(adding === 'Field Officer' ? officerOnly : []), password]}
          onSubmit={async (v) => {
            // The password goes straight to the backend and is never stored here.
            const failure = await send(() => civicApi.createStaff({
              role: adding, name: v.name.trim(), email: v.email.trim().toLowerCase(), phone: v.phone.trim(),
              orgId: v.orgId, department: v.department, temporaryPassword: v.temporaryPassword, mustChangePassword: true,
              ...(adding === 'Field Officer' && {
                skills: v.skills.split(',').map((s) => s.trim()).filter(Boolean),
                maxOpenTasks: Number(v.maxOpenTasks),
              }),
            }));
            if (!failure) users.reload();
            return failure;
          }} />
      )}
    </ListPage>
  );
}
