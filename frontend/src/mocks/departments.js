export const MOCK_DEPARTMENTS = [
  {
    id: 'dept-roads',
    orgId: 'org-metro',
    name: 'Roads & Pavements',
    lead: 'Vikram Nair',
    openCases: 14,
    capacity: 18,
    loadPct: 78,
    slaHours: 48,
    color: '#1E2A44',
  },
  {
    id: 'dept-water',
    orgId: 'org-metro',
    name: 'Water & Drainage',
    lead: 'Suresh Iyer',
    openCases: 11,
    capacity: 12,
    loadPct: 92,
    slaHours: 24,
    color: '#F04E23',
  },
  {
    id: 'dept-lights',
    orgId: 'org-metro',
    name: 'Street Lighting',
    lead: 'Karthik Rao',
    openCases: 7,
    capacity: 14,
    loadPct: 50,
    slaHours: 36,
    color: '#0A7C74',
  },
  {
    id: 'dept-waste',
    orgId: 'org-metro',
    name: 'Waste Management',
    lead: 'Divya Krishnan',
    openCases: 9,
    capacity: 15,
    loadPct: 60,
    slaHours: 18,
    color: '#C92C4A',
  },
  {
    id: 'dept-coast',
    orgId: 'org-harbor',
    name: 'Coastal Infrastructure',
    lead: 'Priya Menon',
    openCases: 6,
    capacity: 10,
    loadPct: 60,
    slaHours: 36,
    color: '#1E2A44',
  },
  {
    id: 'dept-harbor-drain',
    orgId: 'org-harbor',
    name: 'Stormwater Drainage',
    lead: 'Arjun Verma',
    openCases: 8,
    capacity: 10,
    loadPct: 80,
    slaHours: 24,
    color: '#F04E23',
  },
];

export const MOCK_WARDS = [
  { id: 'w-1', orgId: 'org-metro', name: 'Ward 1 · Civic Core', population: 42000 },
  { id: 'w-2', orgId: 'org-metro', name: 'Ward 2 · Indiranagar', population: 58000 },
  { id: 'w-3', orgId: 'org-metro', name: 'Ward 3 · Oakridge', population: 36000 },
  { id: 'w-4', orgId: 'org-metro', name: 'Ward 4 · Market District', population: 61500 },
  { id: 'w-5', orgId: 'org-metro', name: 'Ward 5 · University Belt', population: 49200 },
  { id: 'w-6', orgId: 'org-metro', name: 'Ward 6 · Green Park', population: 31800 },
  { id: 'w-h1', orgId: 'org-harbor', name: 'Zone A · Marina North', population: 44000 },
  { id: 'w-h2', orgId: 'org-harbor', name: 'Zone B · Old Pier', population: 29500 },
];

export const MOCK_SLA_CONFIGS = [
  { id: 'sla-1', orgId: 'org-metro', category: 'Water & Drainage', severity: 'Critical', targetHours: 8, escalateAfterHours: 6 },
  { id: 'sla-2', orgId: 'org-metro', category: 'Roads & Pavements', severity: 'High', targetHours: 24, escalateAfterHours: 18 },
  { id: 'sla-3', orgId: 'org-metro', category: 'Street Lighting', severity: 'Medium', targetHours: 36, escalateAfterHours: 28 },
  { id: 'sla-4', orgId: 'org-metro', category: 'Waste Management', severity: 'High', targetHours: 12, escalateAfterHours: 9 },
  { id: 'sla-5', orgId: 'org-harbor', category: 'Coastal Infrastructure', severity: 'Critical', targetHours: 12, escalateAfterHours: 8 },
];

export const CATEGORIES = [
  'Roads & Pavements',
  'Water & Drainage',
  'Street Lighting',
  'Waste Management',
  'Parks & Greenery',
  'Public Works',
];

export const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
export const AFFECTED_AREAS = [
  'School / Hospital Zone',
  'High-density Corridor',
  'City-wide',
  'Residential Block',
  'Localized Spot',
];
