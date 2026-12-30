function escapeCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportComplaintsToCsv(complaints, filename = 'civicpulse-requests.csv') {
  const headers = [
    'Reference',
    'Title',
    'Category',
    'Status',
    'Severity',
    'Ward',
    'Department',
    'Assigned To',
    'Priority Score',
    'SLA Deadline',
    'Created At',
    'Version',
  ];

  const rows = complaints.map((c) => [
    c.reference,
    c.title,
    c.category,
    c.status,
    c.severity,
    c.ward,
    c.department,
    c.assignedTo || 'Unassigned',
    c.priorityScore ?? '',
    c.slaDeadline,
    c.createdAt,
    c.version,
  ]);

  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
