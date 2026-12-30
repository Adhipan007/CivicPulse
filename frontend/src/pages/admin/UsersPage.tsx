import { useState } from 'react';
import { civicApi } from '../../api/services';
import { ListPage, send } from './common';
import { useDirectory } from './useDirectory';

export function UsersPage() {
  const { me, users, orgName } = useDirectory();
  const [message, setMessage] = useState('');

  const toggle = async (id: string, active: boolean) => {
    const failure = await send(() => civicApi.setUserActive(id, active));
    setMessage(failure);
    if (!failure) users.reload();
  };

  return (
    <ListPage title="Users" subtitle="Accounts and roles. Accounts are deactivated, never deleted." rows={users.records}
      error={message || users.error}
      text={(u) => `${u.name} ${u.email} ${u.role} ${orgName(u.orgId)}`}
      columns={[
        { header: 'Name', cell: (u) => <strong>{u.name}</strong> },
        { header: 'Email', cell: (u) => u.email },
        { header: 'Role', cell: (u) => u.role },
        { header: 'Organisation', cell: (u) => orgName(u.orgId) },
        { header: 'Status', cell: (u) => (u.active === false ? 'Deactivated' : 'Active') },
        {
          header: 'Action',
          cell: (u) => u.id === me.id ? <span className="card-meta">Your account</span> : (
            <button type="button" className="btn-secondary" onClick={() => toggle(u.id, u.active === false)}>
              {u.active === false ? 'Reactivate' : 'Deactivate'}
            </button>
          ),
        },
      ]} />
  );
}
