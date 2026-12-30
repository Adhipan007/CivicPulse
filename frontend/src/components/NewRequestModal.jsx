import { useMemo, useState } from 'react';
import { X, Sparkles, UploadCloud, MapPin, ShieldAlert } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { USE_MOCK_API } from '../api/client';
import { AFFECTED_AREAS, CATEGORIES, SEVERITIES } from '../mocks/departments';
import { suggestIssueMetadata } from '../utils/priority';
import { validateImageFile } from '../utils/validation';

export function NewRequestModal({ open, onClose }) {
  const { wards, createComplaint } = useData();
  const { activeOrg } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [severity, setSeverity] = useState('High');
  const [affectedArea, setAffectedArea] = useState(AFFECTED_AREAS[1]);
  const [ward, setWard] = useState(wards[0]?.name || '');
  const [address, setAddress] = useState('');
  const [fileInfo, setFileInfo] = useState(null);
  const [fileError, setFileError] = useState('');
  const [formError, setFormError] = useState('');
  const [position, setPosition] = useState(null);
  const [locationNote, setLocationNote] = useState('');

  const useMyLocation = () => {
    if (!navigator.geolocation) return setLocationNote('This browser cannot share your location.');
    setLocationNote('Finding your location…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosition({ lat: coords.latitude, lng: coords.longitude });
        setLocationNote('Location added.');
      },
      () => setLocationNote('Location was not shared.')
    );
  };

  const aiPreview = useMemo(() => {
    if (title.trim().length + description.trim().length < 10) return null;
    return suggestIssueMetadata(title, description);
  }, [title, description]);

  if (!open) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file);
    if (err) {
      setFileError(err);
      setFileInfo(null);
      return;
    }
    setFileError('');
    setFileInfo({
      name: file.name,
      size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
    });
  };

  const applyAiSuggestion = () => {
    if (!aiPreview) return;
    setCategory(aiPreview.suggestedCategory);
    setSeverity(aiPreview.suggestedUrgency);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setFormError('Please enter both a short title and description.');
      return;
    }
    const created = await createComplaint({
      title,
      description,
      category,
      severity,
      affectedArea,
      ward: ward || wards[0]?.name || '',
      department: category,
      address: address || ward,
      // The demo places pins near the city centre. The real app uses only the device location.
      lat: USE_MOCK_API ? activeOrg.center[0] + (Math.random() - 0.5) * 0.03 : position?.lat,
      lng: USE_MOCK_API ? activeOrg.center[1] + (Math.random() - 0.5) * 0.03 : position?.lng,
      attachmentName: fileInfo?.name,
      attachmentSize: fileInfo?.size,
      aiSuggestion: aiPreview,
    });
    if (!USE_MOCK_API && !created) return; // keep the typed text if saving failed
    setPosition(null);
    setTitle('');
    setDescription('');
    setAddress('');
    setFileInfo(null);
    setFormError('');
    onClose();
  };

  return (
    <div className="overlay-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="new-req-title">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 id="new-req-title" style={{ fontSize: 18 }}>Submit new civic request</h2>
            <p className="card-meta">Logged under {activeOrg?.name} · Generates unique tracking ID</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {formError && (
            <div className="conflict-box" role="alert">
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldAlert size={15} /> {formError}
              </span>
            </div>
          )}

          <div className="field">
            <label className="field-label" htmlFor="req-title">Issue title</label>
            <input
              id="req-title"
              className="input-underline"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setFormError('');
              }}
              placeholder="e.g., Burst water pipe near hospital gate"
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="req-desc">Description</label>
            <textarea
              id="req-desc"
              className="input-underline"
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setFormError('');
              }}
              placeholder="Describe the severity, landmark, and safety impact…"
              style={{ resize: 'vertical' }}
            />
          </div>

          {aiPreview && (
            <div className="ai-box">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 12.5, color: '#1E2A44' }}>
                  <Sparkles size={14} color="#1E929E" />
                  AI Suggestion ({aiPreview.confidence}% confidence)
                </span>
                <button type="button" className="btn-secondary" style={{ fontSize: 11.5, padding: '4px 10px' }} onClick={applyAiSuggestion}>
                  Apply suggestion
                </button>
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                Recommended: <strong>{aiPreview.suggestedCategory}</strong> · Urgency: <strong>{aiPreview.suggestedUrgency}</strong>.
                <span style={{ color: 'var(--ink-muted)' }}> Staff approval required before routing.</span>
              </p>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16 }}>
            <div className="field">
              <label className="field-label" htmlFor="req-cat">Category</label>
              <select id="req-cat" className="input-underline select-underline" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="req-sev">Severity</label>
              <select id="req-sev" className="input-underline select-underline" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="req-ward">Ward</label>
              {wards.length ? (
                <select id="req-ward" className="input-underline select-underline" value={ward} onChange={(e) => setWard(e.target.value)}>
                  {wards.map((w) => <option key={w.id} value={w.name}>{w.name}</option>)}
                </select>
              ) : (
                <input id="req-ward" className="input-underline" value={ward} onChange={(e) => setWard(e.target.value)} placeholder="Ward or area name" />
              )}
            </div>
            <div className="field">
              <label className="field-label" htmlFor="req-area">Affected area</label>
              <select id="req-area" className="input-underline select-underline" value={affectedArea} onChange={(e) => setAffectedArea(e.target.value)}>
                {AFFECTED_AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="req-address">
              <MapPin size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
              Street address / landmark
            </label>
            <input
              id="req-address"
              className="input-underline"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Corner of 4th Cross & Market Lane"
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="req-file">Photo evidence (optional · JPG/PNG/WebP, max 5 MB)</label>
            <label
              htmlFor="req-file"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '12px 14px',
                borderRadius: 10,
                border: '1.5px dashed var(--border-strong)',
                background: 'var(--surface-muted)',
                cursor: 'pointer',
                fontSize: 13,
                color: 'var(--ink-secondary)',
              }}
            >
              <UploadCloud size={18} color="#1E929E" />
              <span>{fileInfo ? `${fileInfo.name} (${fileInfo.size})` : USE_MOCK_API ? 'Choose an image file to upload securely' : 'Photo upload is not available yet'}</span>
            </label>
            <input id="req-file" type="file" disabled={!USE_MOCK_API} accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handleFileChange} />
            {fileError && <span className="field-error">{fileError}</span>}
          </div>

          {!USE_MOCK_API && (
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="btn-secondary" onClick={useMyLocation}>Use my current location</button>
              <span className="card-meta" role="status">{locationNote}</span>
            </div>
          )}

          <div className="modal-footer" style={{ margin: '6px -22px -20px', borderRadius: 0 }}>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary">Submit request</button>
          </div>
        </form>
      </div>
    </div>
  );
}
