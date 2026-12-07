import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { AlertItem } from '../data/mockData';

export const ReportsView: React.FC<{ alerts: AlertItem[] }> = ({ alerts }) => {
  const dates = useMemo(() => {
    const sorted = [...alerts].map((a) => a.timestamp.slice(0, 10)).sort();
    return {
      min: sorted[0] ?? '2026-12-01',
      max: sorted[sorted.length - 1] ?? '2026-12-07',
    };
  }, [alerts]);

  const [startDate, setStartDate] = useState(dates.min);
  const [endDate, setEndDate] = useState(dates.max);

  const filtered = useMemo(
    () =>
      alerts.filter((a) => {
        const d = a.timestamp.slice(0, 10);
        return d >= startDate && d <= endDate;
      }),
    [alerts, startDate, endDate]
  );

  const stats = useMemo(
    () => ({
      total: filtered.length,
      pending: filtered.filter((a) => a.review_status === 'Шалгах шаардлагатай').length,
      verified: filtered.filter((a) => a.review_status === 'Баталгаажсан').length,
      falseAlerts: filtered.filter((a) => a.review_status === 'Буруу анхааруулга').length,
      high: filtered.filter((a) => a.risk_level === 'Өндөр').length,
      med: filtered.filter((a) => a.risk_level === 'Дунд').length,
      low: filtered.filter((a) => a.risk_level === 'Бага').length,
    }),
    [filtered]
  );

  const dailyBuckets = useMemo(() => {
    const map = new Map<string, { date: string; high: number; med: number; low: number; verified: number; total: number }>();
    filtered.forEach((a) => {
      const d = a.timestamp.slice(0, 10);
      if (!map.has(d)) map.set(d, { date: d, high: 0, med: 0, low: 0, verified: 0, total: 0 });
      const row = map.get(d)!;
      row.total += 1;
      if (a.risk_level === 'Өндөр') row.high += 1;
      else if (a.risk_level === 'Дунд') row.med += 1;
      else row.low += 1;
      if (a.review_status === 'Баталгаажсан') row.verified += 1;
    });
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [filtered]);

  const maxDaily = Math.max(1, ...dailyBuckets.map((b) => b.total));

  const handleDownloadCsv = () => {
    const headers = ['ID', 'Огноо цаг', 'Камер', 'Байршил', 'AI оноо', 'Эрсдэл', 'Шалгалтын төлөв', 'Хөдөлгөөний товч', 'Ажилтны тэмдэглэл'];
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = filtered.map((a) =>
      [a.alert_id, a.timestamp, a.camera_id, a.camera_location, a.ml_score, a.risk_level, a.review_status, a.movement_summary, a.employee_notes]
        .map(esc)
        .join(',')
    );
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sentinel_ai_DEMO_report_${startDate}_${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E1E6EC] rounded-[4px] p-3.5 grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-[#697586] mb-1">Эхлэх огноо</label>
          <input
            type="date"
            value={startDate}
            min={dates.min}
            max={dates.max}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-2.5 py-1.5 text-sm border border-[#E1E6EC] rounded-[3px] bg-white text-[#202B38]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#697586] mb-1">Дуусах огноо</label>
          <input
            type="date"
            value={endDate}
            min={dates.min}
            max={dates.max}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-2.5 py-1.5 text-sm border border-[#E1E6EC] rounded-[3px] bg-white text-[#202B38]"
          />
        </div>
        <button
          type="button"
          onClick={handleDownloadCsv}
          className="py-2 px-4 rounded-[3px] bg-[#326DA8] hover:bg-[#23466A] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          CSV тайлан татах
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Нийт анхааруулга', val: stats.total },
          { label: 'Шалгагдаагүй', val: stats.pending },
          { label: 'Баталгаажсан', val: stats.verified },
          { label: 'Буруу анхааруулга', val: stats.falseAlerts },
        ].map((m) => (
          <div key={m.label} className="bg-white border border-[#E1E6EC] rounded-[4px] px-4 py-3">
            <div className="text-xs font-semibold text-[#697586]">{m.label}</div>
            <div className="text-2xl font-bold text-[#23466A] mt-0.5">{m.val}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white border border-[#E1E6EC] rounded-[4px] p-4">
          <h3 className="text-sm font-bold text-[#23466A] mb-3">Өдрийн анхааруулгын статистик</h3>
          <div className="space-y-2">
            {dailyBuckets.map((b) => (
              <div key={b.date} className="flex items-center gap-3 text-xs">
                <span className="font-mono text-[#202B38] w-24 shrink-0">{b.date}</span>
                <div className="flex-1 h-5 bg-[#F5F7FA] rounded-[2px] overflow-hidden flex border border-[#E1E6EC]">
                  {b.high > 0 && <div style={{ width: `${(b.high / maxDaily) * 100}%` }} className="bg-[#C94C4C] h-full" />}
                  {b.med > 0 && <div style={{ width: `${(b.med / maxDaily) * 100}%` }} className="bg-[#D69A35] h-full" />}
                  {b.low > 0 && <div style={{ width: `${(b.low / maxDaily) * 100}%` }} className="bg-[#326DA8] h-full" />}
                </div>
                <span className="font-mono font-bold text-[#23466A] w-6 text-right">{b.total}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E1E6EC] rounded-[4px] p-4">
          <h3 className="text-sm font-bold text-[#23466A] mb-3">Эрсдэлийн түвшний тархалт</h3>
          <div className="space-y-3">
            {[
              { label: 'Өндөр эрсдэл', count: stats.high, color: 'bg-[#C94C4C]' },
              { label: 'Дунд эрсдэл', count: stats.med, color: 'bg-[#D69A35]' },
              { label: 'Бага эрсдэл', count: stats.low, color: 'bg-[#326DA8]' },
            ].map((item) => {
              const pct = stats.total ? Math.round((item.count / stats.total) * 100) : 0;
              return (
                <div key={item.label}>
                  <div className="flex justify-between text-xs font-semibold text-[#202B38] mb-1">
                    <span>{item.label}</span>
                    <span>
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#F5F7FA] rounded-[2px] border border-[#E1E6EC] overflow-hidden">
                    <div className={`h-full ${item.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E1E6EC] rounded-[4px] p-4">
        <h3 className="text-sm font-bold text-[#23466A] mb-3">Долоо хоногийн чиг хандлага</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
          {dailyBuckets.map((b) => (
            <div key={b.date} className="bg-[#F5F7FA] border border-[#E1E6EC] rounded-[3px] p-2.5 text-center">
              <div className="font-mono text-[11px] text-[#697586]">{b.date.slice(5)}</div>
              <div className="text-base font-bold text-[#23466A] mt-0.5">{b.total}</div>
              <div className="text-[11px] text-[#398263] font-semibold">Баталгаажсан: {b.verified}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
