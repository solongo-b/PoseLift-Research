import React, { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import { AlertItem, ReviewStatus } from '../data/mockData';
import { StatusBadge } from './Badges';

interface ReviewSectionProps {
  alert: AlertItem;
  defaultExpanded?: boolean;
  showHistory?: boolean;
  onSaveReview: (
    alertId: string,
    status: ReviewStatus,
    notes: string
  ) => Promise<{ ok: boolean; msg: string }>;
}

const REVIEW_OPTIONS: ReviewStatus[] = [
  'Шалгах шаардлагатай',
  'Баталгаажсан',
  'Буруу анхааруулга',
];

export const ReviewSection: React.FC<ReviewSectionProps> = ({
  alert,
  defaultExpanded = false,
  showHistory = false,
  onSaveReview,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [draftStatus, setDraftStatus] = useState<ReviewStatus>(alert.review_status);
  const [draftNotes, setDraftNotes] = useState<string>(alert.employee_notes);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    setDraftStatus(alert.review_status);
    setDraftNotes(alert.employee_notes);
  }, [alert.alert_id, alert.review_status, alert.employee_notes]);

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    const res = await onSaveReview(alert.alert_id, draftStatus, draftNotes.trim());
    setSaving(false);
    setFeedback(res);
  };

  return (
    <div className="border border-[#E1E6EC] rounded-[3px] bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-2.5 py-1.5 bg-[#F8FAFC] hover:bg-[#F1F5F9] flex items-center justify-between text-xs font-semibold text-[#23466A] cursor-pointer"
      >
        <span>Ажилтны шалгалт ба тэмдэглэл</span>
        {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {expanded && (
        <div className="p-2.5 space-y-2 border-t border-[#E1E6EC]">
          {alert.reviewed_at && (
            <div className="text-[11px] text-[#398263]">
              <strong>Сүүлд шалгасан:</strong>{' '}
              <span className="font-mono">{alert.reviewed_at}</span> • Төлөв:{' '}
              <strong>{alert.review_status}</strong>
            </div>
          )}

          {alert.employee_notes && (
            <div className="text-[11px] text-[#202B38] bg-[#F5F7FA] border border-[#E1E6EC] rounded-[3px] px-2 py-1.5">
              <strong>Хадгалсан тэмдэглэл:</strong> {alert.employee_notes}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-[#697586] mb-1">
              Шалгалтын төлөв
            </label>
            <select
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value as ReviewStatus)}
              className="w-full px-2 py-1.5 text-xs border border-[#E1E6EC] rounded-[3px] bg-white text-[#202B38]"
            >
              {REVIEW_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#697586] mb-1">
              Ажилтны тэмдэглэл
            </label>
            <textarea
              rows={2}
              value={draftNotes}
              onChange={(e) => setDraftNotes(e.target.value)}
              placeholder="Шалгалтын үр дүн болон нэмэлт тайлбарыг бичнэ үү..."
              className="w-full px-2 py-1.5 text-xs border border-[#E1E6EC] rounded-[3px] bg-white text-[#202B38]"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="w-full py-1.5 px-3 rounded-[3px] bg-[#326DA8] hover:bg-[#23466A] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
          >
            {saving ? 'Хадгалж байна...' : 'Тэмдэглэл хадгалах'}
          </button>

          {feedback && (
            <div
              className={`rounded-[3px] px-2.5 py-1.5 text-[11px] flex items-center gap-1.5 border ${
                feedback.ok
                  ? 'bg-[#EEF6F2] border-[#C4DFD2] text-[#398263]'
                  : 'bg-[#FBF1F1] border-[#EBCACA] text-[#C94C4C]'
              }`}
            >
              {feedback.ok ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{feedback.msg}</span>
            </div>
          )}

          {showHistory && (
            <div className="pt-2 border-t border-[#E1E6EC] space-y-1.5">
              <div className="text-[11px] font-bold text-[#23466A]">Шалгалтын түүх</div>
              {alert.review_history.length === 0 ? (
                <div className="text-[11px] text-[#697586]">
                  Одоогоор шалгалтын түүх бүртгэгдээгүй байна.
                </div>
              ) : (
                alert.review_history.map((entry, idx) => (
                  <div
                    key={idx}
                    className="bg-[#F5F7FA] border border-[#E1E6EC] border-l-[3px] border-l-[#326DA8] rounded-[3px] px-2.5 py-1.5 text-[11px] space-y-0.5"
                  >
                    <div className="flex justify-between items-center gap-2">
                      <span className="font-mono font-bold text-[#23466A]">
                        {entry.reviewed_at}
                      </span>
                      <StatusBadge status={entry.status} />
                    </div>
                    <div className="text-[#697586]">Шалгасан: {entry.reviewed_by}</div>
                    <div className="text-[#202B38]">{entry.notes || 'Тэмдэглэл оруулаагүй'}</div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
