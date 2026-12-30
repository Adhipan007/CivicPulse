// Service layer facade:
// Today (VITE_USE_MOCK_API=true) contexts use local reactive state seeded from src/mocks.
// Tomorrow (VITE_USE_MOCK_API=false) call these exact service methods against Spring Boot.
import { apiRequest, USE_MOCK_API } from './client';
import { ENDPOINTS } from './endpoints';

export const civicApi = {
  isMock: USE_MOCK_API,

  login: (credentials) =>
    apiRequest(ENDPOINTS.auth.login, { method: 'POST', body: credentials }),

  verifyLoginOtp: (payload) =>
    apiRequest(ENDPOINTS.auth.verifyLogin, { method: 'POST', body: payload }),

  forgotPassword: (payload) =>
    apiRequest(ENDPOINTS.auth.forgotPassword, { method: 'POST', body: payload }),

  resetPassword: (payload) =>
    apiRequest(ENDPOINTS.auth.resetPassword, { method: 'POST', body: payload }),

  register: (payload) =>
    apiRequest(ENDPOINTS.auth.register, { method: 'POST', body: payload }),

  listComplaints: (query = '') => apiRequest(`${ENDPOINTS.complaints.list}${query}`),
  createComplaint: (payload) => apiRequest(ENDPOINTS.complaints.list, { method: 'POST', body: payload }),
  transitionComplaint: (id, payload, version) =>
    apiRequest(ENDPOINTS.complaints.transition(id), { method: 'PATCH', body: payload, version }),
  assignComplaint: (id, payload, version) =>
    apiRequest(ENDPOINTS.complaints.assign(id), { method: 'POST', body: payload, version }),
  addComment: (id, payload) =>
    apiRequest(ENDPOINTS.complaints.comments(id), { method: 'POST', body: payload }),
  reviewAiSuggestion: (id, payload) =>
    apiRequest(ENDPOINTS.complaints.approveAi(id), { method: 'POST', body: payload }),
  reviewDuplicate: (id, payload) =>
    apiRequest(ENDPOINTS.complaints.reviewDuplicate(id), { method: 'POST', body: payload }),
  reassignOverdue: (payload) =>
    apiRequest(ENDPOINTS.complaints.reassignOverdue, { method: 'POST', body: payload }),
  syncOfflineBatch: (updates) =>
    apiRequest(ENDPOINTS.sync, { method: 'POST', body: { updates } }),
  changePassword: (payload) =>
    apiRequest(ENDPOINTS.auth.changePassword, { method: 'POST', body: payload }),
  listOrganisations: () => apiRequest(ENDPOINTS.organisations),
  createOrganisation: (payload) => apiRequest(ENDPOINTS.organisations, { method: 'POST', body: payload }),
  listDepartments: () => apiRequest(ENDPOINTS.departments),
  createDepartment: (payload) => apiRequest(ENDPOINTS.departments, { method: 'POST', body: payload }),
  listUsers: () => apiRequest(ENDPOINTS.users),
  createStaff: (payload) => apiRequest(ENDPOINTS.staff, { method: 'POST', body: payload }),
  setUserActive: (id, active) => apiRequest(ENDPOINTS.userStatus(id), { method: 'PATCH', body: { active } }),
  listAuditLogs: () => apiRequest(ENDPOINTS.auditLogs),
  listJobs: () => apiRequest(ENDPOINTS.jobs.list),
  retryJob: (id) => apiRequest(ENDPOINTS.jobs.retry(id), { method: 'POST' }),
  classifyPreview: (payload) => apiRequest(ENDPOINTS.aiClassify, { method: 'POST', body: payload }),
};