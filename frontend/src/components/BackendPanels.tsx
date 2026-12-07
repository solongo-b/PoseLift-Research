import React, { useEffect, useState } from 'react';

type Source = {id: string; source: string; score: number};
type Explanation = {answer: string; model: string; retrieved_sources: Source[]; mode: 'demo'; inference_ready: false};
type Metric = {model: string; dataset: string; frames: number; roc_auc: number; pr_auc_normal: number};
const endpoint = (base: string, path: string) => `${base.trim().replace(/\/+$/, '')}${path}`;
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    let detail = '';
    try { const data = await res.json(); if (typeof data.detail === 'string') detail = data.detail; } catch {}
    throw new Error(`HTTP ${res.status}${detail ? ` — ${detail}` : ''}`);
  }
  return res.json() as Promise<T>;
}

export function DemoExplanation({apiBaseUrl, enabled, score}: {apiBaseUrl: string; enabled: boolean; score: number}) {
  const [result, setResult] = useState<Explanation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async () => {
    setBusy(true); setError(''); setResult(null);
    try {
      const data = await request<Explanation>(endpoint(apiBaseUrl, '/api/explain'), {
        method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({mode: 'demo', score})
      });
      if (data.mode !== 'demo' || typeof data.answer !== 'string') throw new Error('API хариултын формат тохирохгүй байна.');
      setResult(data);
    } catch (e) { setError(e instanceof Error ? e.message : 'Холболтын алдаа'); }
    finally { setBusy(false); }
  };
  return <div className="border-t border-[#E1E6EC] pt-2 space-y-2 text-xs">
    <button type="button" disabled={!enabled || busy} onClick={run} className="px-3 py-1.5 rounded-[4px] bg-[#2563EB] text-white font-semibold disabled:opacity-50 cursor-pointer">{busy ? 'Тайлбар боловсруулж байна…' : 'GenAI тайлбар авах'}</button>
    <p className="text-[11px] text-[#697586]">Gemini + RAG нь зөвхөн жишээ онооны утга, хязгаарлалтыг тайлбарлана. Бодит бичлэг шинжлэхгүй.</p>
    {!enabled && <p>Тохиргооноос FastAPI горимыг идэвхжүүлнэ үү.</p>}
    {error && <p role="alert" className="text-[#C94C4C]">{error}. Дахин оролдож болно.</p>}
    {result && <div className="p-2.5 rounded-[4px] bg-[#F5F7FA] border border-[#E1E6EC] space-y-1.5">
      <strong className="text-[#1E3A5F]">Gemini-ийн хариулт — демо</strong>
      <p className="whitespace-pre-wrap">{result.answer}</p>
      <p className="text-[#697586]">Загвар: {result.model}</p>
      <details><summary className="cursor-pointer text-[#2563EB]">Мэдлэгийн сангаас татсан эх сурвалж</summary><ul className="list-disc pl-4 break-all">{result.retrieved_sources.map(s => <li key={s.id}>{s.source}</li>)}</ul></details>
    </div>}
  </div>;
}

export function ResearchMetrics({apiBaseUrl, enabled}: {apiBaseUrl: string; enabled: boolean}) {
  const [models, setModels] = useState<Metric[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    setModels([]); setError(''); setBusy(enabled);
    if (!enabled) return;
    const controller = new AbortController();
    request<{models: Metric[]}>(endpoint(apiBaseUrl, '/api/metrics'), {signal: controller.signal})
      .then(data => { if (!controller.signal.aborted) { if (!Array.isArray(data.models)) throw new Error('API формат тохирохгүй байна.'); setModels(data.models); } })
      .catch(e => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Холболтын алдаа'); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [apiBaseUrl, enabled, refresh]);
  return <section className="bg-white border border-[#E1E6EC] rounded-[5px] p-3.5 space-y-3">
    <div className="flex justify-between items-center gap-2"><h2 className="text-sm font-bold text-[#1E3A5F]">ML загварын судалгааны үр дүн</h2><button disabled={!enabled || busy} onClick={() => setRefresh(n => n+1)} className="text-xs border border-[#E1E6EC] rounded-[4px] px-2 py-1 disabled:opacity-50">Шинэчлэх</button></div>
    <p className="text-xs text-[#697586]">Offline үнэлгээ · GET /api/metrics · PR-AUC (Normal) нь accuracy биш.</p>
    {!enabled && <p className="text-xs">Тохиргооноос FastAPI горимыг идэвхжүүлнэ үү.</p>}
    {busy && <p className="text-xs">Уншиж байна…</p>}
    {error && <p role="alert" className="text-xs text-[#C94C4C]">{error}</p>}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{models.map(m => <div key={m.model} className="border border-[#E1E6EC] rounded-[4px] p-3 space-y-2"><strong className="text-sm text-[#1E3A5F]">{m.model}</strong><p className="text-xs text-[#697586]">{m.dataset} · {m.frames.toLocaleString()} кадр</p>{[['ROC-AUC',m.roc_auc],['PR-AUC (Normal)',m.pr_auc_normal]].map(([label,value]) => <div key={String(label)}><div className="flex justify-between text-xs"><span>{label}</span><strong>{(Number(value)*100).toFixed(2)}%</strong></div><div className="h-2 bg-[#E1E6EC] rounded-full"><div className="h-2 bg-[#2563EB] rounded-full" style={{width:`${Math.max(0,Math.min(100,Number(value)*100))}%`}}/></div></div>)}</div>)}</div>
  </section>;
}
