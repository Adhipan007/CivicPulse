// Transparent priority calculation formula (0-100)
// Matches rubric: severity, issue age, affected area, and service deadline

const SEVERITY_WEIGHT = {
  Critical: 40,
  High: 30,
  Medium: 19,
  Low: 9,
};

const AREA_WEIGHT = {
  'City-wide': 20,
  'High-density Corridor': 16,
  'School / Hospital Zone': 18,
  'Residential Block': 11,
  'Localized Spot': 6,
};

export function calculatePriority(complaint) {
  const severityPts = SEVERITY_WEIGHT[complaint.severity] ?? 15;
  const areaPts = AREA_WEIGHT[complaint.affectedArea] ?? 10;

  const createdMs = new Date(complaint.createdAt).getTime();
  const ageHours = Math.max(0, (Date.now() - createdMs) / 3600000);
  const agePts = Math.min(20, Math.round(ageHours / 6));

  const deadlineMs = new Date(complaint.slaDeadline).getTime();
  const remainingHours = (deadlineMs - Date.now()) / 3600000;
  let slaPts = 4;
  if (complaint.status === 'Resolved' || complaint.status === 'Verified') {
    slaPts = 0;
  } else if (remainingHours < 0) {
    slaPts = 20;
  } else if (remainingHours < 6) {
    slaPts = 16;
  } else if (remainingHours < 24) {
    slaPts = 11;
  } else {
    slaPts = 6;
  }

  const score = Math.min(100, severityPts + agePts + areaPts + slaPts);
  const level = score >= 72 ? 'high' : score >= 45 ? 'med' : 'low';
  const label = score >= 72 ? 'Critical' : score >= 55 ? 'High' : score >= 38 ? 'Medium' : 'Low';

  return {
    score,
    level,
    label,
    breakdown: [
      { label: 'Severity', value: severityPts, max: 40 },
      { label: 'Issue age', value: agePts, max: 20 },
      { label: 'Affected area', value: areaPts, max: 20 },
      { label: 'SLA urgency', value: slaPts, max: 20 },
    ],
  };
}

// Lightweight client-side AI category/urgency estimator for New Request preview
// Tomorrow this calls POST /api/v1/ai/classify on Spring Boot
export function suggestIssueMetadata(title = '', description = '') {
  const text = `${title} ${description}`.toLowerCase();
  let category = 'Public Works';
  let confidence = 0.71;
  let urgency = 'Medium';

  if (/pothole|road|asphalt|crack|footpath|pavement/.test(text)) {
    category = 'Roads & Pavements';
    confidence = 0.93;
  } else if (/water|leak|pipe|burst|drain|sewage|flood|overflow/.test(text)) {
    category = 'Water & Drainage';
    confidence = 0.94;
  } else if (/light|lamp|pole|dark|street\s?light|wire|spark/.test(text)) {
    category = 'Street Lighting';
    confidence = 0.92;
  } else if (/garbage|trash|waste|dump|bin|smell|litter/.test(text)) {
    category = 'Waste Management';
    confidence = 0.91;
  } else if (/tree|park|branch|bench|playground/.test(text)) {
    category = 'Parks & Greenery';
    confidence = 0.87;
  }

  if (/burst|hazard|hospital|school|spark|accident|flood|collapse|urgent|danger/.test(text)) {
    urgency = 'Critical';
    confidence = Math.min(0.97, confidence + 0.03);
  } else if (/blocked|broken|no water|dark|major|deep/.test(text)) {
    urgency = 'High';
  } else if (/minor|small|faded|peeling/.test(text)) {
    urgency = 'Low';
  }

  return {
    suggestedCategory: category,
    suggestedUrgency: urgency,
    confidence: Math.round(confidence * 100),
    model: 'civicpulse-classifier-v1',
  };
}

export function formatRelativeTime(isoString) {
  const diffSec = Math.max(1, Math.round((Date.now() - new Date(isoString).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  return `${diffDay}d ago`;
}

export function formatSlaRemaining(isoString, status) {
  if (status === 'Resolved' || status === 'Verified') return 'SLA met';
  const diffMs = new Date(isoString).getTime() - Date.now();
  const absHrs = Math.round(Math.abs(diffMs) / 3600000);
  if (diffMs < 0) {
    return absHrs >= 24 ? `${Math.round(absHrs / 24)}d overdue` : `${Math.max(1, absHrs)}h overdue`;
  }
  return absHrs >= 24 ? `${Math.round(absHrs / 24)}d left` : `${Math.max(1, absHrs)}h left`;
}
