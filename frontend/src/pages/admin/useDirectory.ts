import { civicApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import { MOCK_DEPARTMENTS } from '../../mocks/departments';
import type { AuthValue, Organisation, User } from '../../types';
import { useRecords } from './common';

export interface Department { id: string; orgId: string; name: string; categories?: string[] }

export function useDirectory() {
  const auth = useAuth() as unknown as AuthValue;
  const organisations = useRecords<Organisation>(civicApi.listOrganisations, auth.organisations);
  const departments = useRecords<Department>(civicApi.listDepartments, MOCK_DEPARTMENTS as Department[]);
  const users = useRecords<User>(civicApi.listUsers, auth.users);
  const orgName = (id: string) => organisations.records.find((o) => o.id === id)?.name ?? '—';
  const orgOptions = () => organisations.records.map((o) => ({ value: o.id, label: o.name }));
  return { me: auth.user, organisations, departments, users, orgName, orgOptions };
}
