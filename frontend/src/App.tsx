import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  History,
  Home,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Smartphone,
  Video,
  X,
} from 'lucide-react';
import {
  ALERT_DISCLAIMER,
  AlertItem,
  CameraItem,
  INITIAL_ALERTS,
  INITIAL_CAMERAS,
  INITIAL_VIDEO_CLIPS,
  PageKey,
  ReviewStatus,
  VideoClipItem,
  createSimulatedAlert,
  formatNowTimestamp,
} from './data/mockData';
import { RiskBadge, StatusBadge } from './components/Badges';
import { CameraCard } from './components/CameraCard';
import { ReportsView } from './components/ReportsView';
import { ReviewSection } from './components/ReviewSection';
import { VideoClipPlayer } from './components/VideoClipPlayer';
import { DemoExplanation, ResearchMetrics } from './components/BackendPanels';

const NAV_ITEMS: { key: PageKey; label: string; icon: React.ReactNode }[] = [
  { key: 'dashboard', label: 'Нүүр хуудас', icon: <Home className="w-3.5 h-3.5" /> },
  { key: 'monitoring', label: 'Камерын хяналт', icon: <Video className="w-3.5 h-3.5" /> },
  { key: 'alerts', label: 'Анхааруулга', icon: <Bell className="w-3.5 h-3.5" /> },
  { key: 'incident_details', label: 'Үйл явдлын түүх', icon: <History className="w-3.5 h-3.5" /> },
  { key: 'reports', label: 'Тайлан', icon: <BarChart3 className="w-3.5 h-3.5" /> },
  { key: 'settings', label: 'Тохиргоо', icon: <Settings className="w-3.5 h-3.5" /> },
];

export default function App() {
  const [cameras, setCameras] = useState<CameraItem[]>(() => structuredClone(INITIAL_CAMERAS));
  const [alerts, setAlerts] = useState<AlertItem[]>(() => structuredClone(INITIAL_ALERTS));
  const [videoClips, setVideoClips] = useState<Record<string, VideoClipItem>>(() =>
    structuredClone(INITIAL_VIDEO_CLIPS)
  );
  const [currentPage, setCurrentPage] = useState<PageKey>('dashboard');
  const [selectedCameraId, setSelectedCameraId] = useState<string>('CAM-01');
  const [selectedAlertId, setSelectedAlertId] = useState<string>('INC-2026-114');

  // Deduplicated Homepage Alert Popup & Smartphone Camera Dialog State
  const [seenPopupAlertIds, setSeenPopupAlertIds] = useState<string[]>(['INC-2026-114']);
  const [activePopupAlertId, setActivePopupAlertId] = useState<string | null>('INC-2026-114');
  const [openPhoneDialog, setOpenPhoneDialog] = useState<boolean>(false);
  const [phoneCamLabel, setPhoneCamLabel] = useState<string>('Утасны камер');
  const [phonePairingCode, setPhonePairingCode] = useState<string>('482915');
  const [phonePairingNote, setPhonePairingNote] = useState<string | null>(null);
  const [popupPlayClip, setPopupPlayClip] = useState<boolean>(false);
  const [popupScrubSec, setPopupScrubSec] = useState<number>(5.0);

  // Incident Details clip playback state
  const [isPlayingEvidence, setIsPlayingEvidence] = useState(false);
  const [scrubSec, setScrubSec] = useState(5.0);

  // Settings state
  const [dataMode, setDataMode] = useState<'mock' | 'api'>('api');
  const [apiBaseUrl, setApiBaseUrl] = useState<string>('');
  const [apiConnected, setApiConnected] = useState<boolean>(false);
  const [settingsFeedback, setSettingsFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Alert Management table filters
  const [searchQuery, setSearchQuery] = useState('');
  const [cameraFilter, setCameraFilter] = useState<string>('Бүх камер');
  const [alertFilter, setAlertFilter] = useState<string>('Бүх төлөв');
  const [dateFilter, setDateFilter] = useState<string>('');

  const activeAlert = useMemo(
    () => alerts.find((a) => a.alert_id === selectedAlertId) ?? alerts[0],
    [alerts, selectedAlertId]
  );

  const popupAlert = useMemo(
    () => (activePopupAlertId ? alerts.find((a) => a.alert_id === activePopupAlertId) ?? null : null),
    [alerts, activePopupAlertId]
  );

  // Live clock
  const [nowDisplay, setNowDisplay] = useState(() => formatNowTimestamp());

  useEffect(() => {
    const id = setInterval(() => {
      setNowDisplay(formatNowTimestamp());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Playback timer for Incident Details clip
  useEffect(() => {
    if (!isPlayingEvidence || !activeAlert) return;
    const dur = videoClips[activeAlert.video_clip_id]?.duration_seconds || 13.0;
    const id = setInterval(() => {
      setScrubSec((prev) => (prev >= dur ? 0.0 : Number((prev + 0.5).toFixed(1))));
    }, 550);
    return () => clearInterval(id);
  }, [isPlayingEvidence, activeAlert, videoClips]);

  // Playback timer for Alert Popup preview clip
  useEffect(() => {
    if (!popupPlayClip || !popupAlert) return;
    const dur = videoClips[popupAlert.video_clip_id]?.duration_seconds || 13.0;
    const id = setInterval(() => {
      setPopupScrubSec((prev) => (prev >= dur ? 0.0 : Number((prev + 0.5).toFixed(1))));
    }, 550);
    return () => clearInterval(id);
  }, [popupPlayClip, popupAlert, videoClips]);

  // Escape key dismissal for open dialogs
  useEffect(() => {
    if (!openPhoneDialog && !(currentPage === 'dashboard' && popupAlert)) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenPhoneDialog(false);
        setActivePopupAlertId(null);
        setPopupPlayClip(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openPhoneDialog, currentPage, popupAlert]);

  // Prioritize unreviewed alerts first, then newest timestamp
  const orderedAlerts = useMemo(
    () =>
      [...alerts].sort((a, b) => {
        const aPend = a.review_status === 'Шалгах шаардлагатай' ? 0 : 1;
        const bPend = b.review_status === 'Шалгах шаардлагатай' ? 0 : 1;
        if (aPend !== bPend) return aPend - bPend;
        return b.timestamp.localeCompare(a.timestamp);
      }),
    [alerts]
  );

  const sortedByDateDesc = useMemo(
    () => [...alerts].sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [alerts]
  );

  // Deduplicate: auto-open bottom-right popup only once when a genuinely new unreviewed alert arrives
  useEffect(() => {
    if (currentPage !== 'dashboard' || activePopupAlertId !== null) return;
    const firstUnseen = sortedByDateDesc.find(
      (a) =>
        a.is_new &&
        a.review_status === 'Шалгах шаардлагатай' &&
        !seenPopupAlertIds.includes(a.alert_id)
    );
    if (firstUnseen) {
      setSeenPopupAlertIds((prev) => [...prev, firstUnseen.alert_id]);
      setActivePopupAlertId(firstUnseen.alert_id);
    }
  }, [currentPage, activePopupAlertId, sortedByDateDesc, seenPopupAlertIds]);

  const pendingCamIds = useMemo(
    () => new Set(alerts.filter((a) => a.review_status === 'Шалгах шаардлагатай').map((a) => a.camera_id)),
    [alerts]
  );

  const pendingCount = useMemo(
    () => alerts.filter((a) => a.review_status === 'Шалгах шаардлагатай').length,
    [alerts]
  );

  const handleSimulateDetection = (camId: string) => {
    const cam = cameras.find((c) => c.camera_id === camId) ?? cameras[0];
    const { alert: newAlert, videoClip: newClip } = createSimulatedAlert(
      cam.camera_id,
      cam.location,
      alerts.length,
      cam.status,
      cam.name
    );
    setAlerts((prev) => [newAlert, ...prev]);
    setVideoClips((prev) => ({ ...prev, [newClip.clip_id]: newClip }));
    setSelectedAlertId(newAlert.alert_id);

    setSeenPopupAlertIds((prev) =>
      prev.includes(newAlert.alert_id) ? prev : [...prev, newAlert.alert_id]
    );
    setActivePopupAlertId(newAlert.alert_id);

    const hms = nowDisplay.slice(11);
    setCameras((prev) =>
      prev.map((c) =>
        c.camera_id === cam.camera_id
          ? {
              ...c,
              motion_status: 'Анхааруулгатай',
              last_frame_time: nowDisplay,
              timeline: [
                {
                  time: hms,
                  event: `[Жишээ] ${newAlert.movement_summary} (${newAlert.alert_id})`,
                  score: newAlert.ml_score,
                  risk: newAlert.risk_level,
                },
                ...c.timeline,
              ],
            }
          : c
      )
    );
  };

  const handleOpenCameraLarge = (camId: string) => {
    setSelectedCameraId(camId);
    setCurrentPage('monitoring');
  };

  const handleOpenIncident = (alertId: string, camId?: string) => {
    setSelectedAlertId(alertId);
    if (camId) setSelectedCameraId(camId);
    setActivePopupAlertId(null);
    setPopupPlayClip(false);
    setCurrentPage('incident_details');
  };

  const handleClosePopup = () => {
    setActivePopupAlertId(null);
    setPopupPlayClip(false);
  };

  const isAlertPopupOpen = currentPage === 'dashboard' && Boolean(popupAlert) && !openPhoneDialog;
  const isAnyModalOpen = openPhoneDialog || isAlertPopupOpen;

  const handleSaveReview = async (
    alertId: string,
    status: ReviewStatus,
    notes: string
  ): Promise<{ ok: boolean; msg: string }> => {
    const reviewedAt = formatNowTimestamp();
    const historyEntry = {
      reviewed_at: reviewedAt,
      reviewed_by: 'Ээлжийн менежер',
      status,
      notes,
    };

    setAlerts((prev) =>
      prev.map((a) =>
        a.alert_id === alertId
          ? {
              ...a,
              review_status: status,
              employee_notes: notes,
              is_new: false,
              reviewed_at: reviewedAt,
              review_history: [historyEntry, ...a.review_history],
            }
          : a
      )
    );

    return {
      ok: true,
      msg: `${alertId} демо шалгалт энэ хуудасны санах ойд хадгалагдлаа (${reviewedAt}).`,
    };
  };

  const handleCheckBackendHealth = async (urlToCheck: string) => {
    const clean = urlToCheck.trim().replace(/\/+$/, '');
    try {
      const resp = await fetch(`${clean}/api/health`);
      if (resp.ok && (await resp.json()).status === 'ok') {
        setApiConnected(true);
        setSettingsFeedback({ ok: true, msg: `Backend холболт амжилттай (${resp.status})` });
      } else {
        setApiConnected(false);
        setSettingsFeedback({ ok: false, msg: `Backend HTTP алдаа буцаалаа: ${resp.status}` });
      }
    } catch {
      setApiConnected(false);
      setSettingsFeedback({
        ok: false,
        msg: `Холбогдож чадсангүй: ${clean}/api/health хаяг дээр FastAPI сервер ажиллаагүй байна.`,
      });
    }
  };

  useEffect(() => {
    if (dataMode !== 'api') { setApiConnected(false); return; }
    const controller = new AbortController();
    setApiConnected(false);
    fetch(`${apiBaseUrl.trim().replace(/\/+$/, '')}/api/health`, { signal: controller.signal })
      .then(async r => r.ok && (await r.json()).status === 'ok')
      .then(ok => { if (!controller.signal.aborted) setApiConnected(ok); })
      .catch(() => { if (!controller.signal.aborted) setApiConnected(false); });
    return () => controller.abort();
  }, [dataMode, apiBaseUrl]);

  const selectedCamera = cameras.find((c) => c.camera_id === selectedCameraId) ?? cameras[0];

  const filteredTableAlerts = useMemo(() => {
    return alerts
      .filter((item) => {
        if (cameraFilter !== 'Бүх камер' && item.camera_id !== cameraFilter) return false;
        if (dateFilter && !item.timestamp.startsWith(dateFilter)) return false;

        if (alertFilter === 'Өндөр эрсдэл' && item.risk_level !== 'Өндөр') return false;
        if (alertFilter === 'Дунд эрсдэл' && item.risk_level !== 'Дунд') return false;
        if (alertFilter === 'Шалгах шаардлагатай' && item.review_status !== 'Шалгах шаардлагатай') return false;
        if (alertFilter === 'Баталгаажсан' && item.review_status !== 'Баталгаажсан') return false;
        if (alertFilter === 'Буруу анхааруулга' && item.review_status !== 'Буруу анхааруулга') return false;

        if (searchQuery.trim()) {
          const hay = `${item.alert_id} ${item.camera_id} ${item.camera_location} ${item.movement_summary}`.toLowerCase();
          if (!hay.includes(searchQuery.trim().toLowerCase())) return false;
        }
        return true;
      })
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [alerts, cameraFilter, dateFilter, alertFilter, searchQuery]);

  const generatePairingCode = () => {
    const nextCode = String(Math.floor(100000 + Math.random() * 900000));
    setPhonePairingCode(nextCode);
  };

  // Deterministic clean 21x21 QR-like SVG matrix tied to phonePairingCode (finder squares + data modules)
  const qrModules = useMemo(() => {
    const size = 21;
    const isFinder = (r: number, c: number) => {
      const inBox = (br: number, bc: number) => {
        const dr = r - br;
        const dc = c - bc;
        if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return null;
        if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
        if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
        return false;
      };
      return inBox(0, 0) ?? inBox(0, size - 7) ?? inBox(size - 7, 0);
    };
    const seed = Number(phonePairingCode) || 482915;
    const cells: { r: number; c: number }[] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const f = isFinder(r, c);
        if (f === true) {
          cells.push({ r, c });
        } else if (f === null) {
          if (r === 6 || c === 6) {
            if ((r + c) % 2 === 0) cells.push({ r, c });
          } else {
            const hash = (r * 31 + c * 17 + seed) % 7;
            if (hash === 0 || hash === 2 || hash === 5) {
              cells.push({ r, c });
            }
          }
        }
      }
    }
    return cells;
  }, [phonePairingCode]);

  const currentIdx = sortedByDateDesc.findIndex((a) => a.alert_id === activeAlert?.alert_id);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F5F7FA] text-[#202B38] relative">
      {/* Persistent Enterprise Left Sidebar (~225px) */}
      <aside
        className={`w-full lg:w-[225px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#E1E6EC] p-3.5 flex flex-col justify-between transition-[filter] duration-150 ${
          isAnyModalOpen ? 'blur-[1.5px] pointer-events-none select-none' : ''
        }`}
      >
        <div>
          <div className="pb-2.5 mb-3 border-b border-[#E1E6EC]">
            <div className="text-sm font-bold text-[#1E3A5F] tracking-wide">SENTINEL AI</div>
            <div className="text-[11px] text-[#697586] mt-0.5">Ухаалаг хяналтын систем</div>
          </div>

          <nav className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = currentPage === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setCurrentPage(item.key)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-[4px] text-[13px] border-l-[3px] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#EFF4FA] border-l-[#2563EB] text-[#1E3A5F] font-semibold'
                      : 'border-l-transparent text-[#202B38] hover:bg-[#F5F7FA] hover:text-[#1E3A5F] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.key === 'alerts' && pendingCount > 0 && (
                    <span className="text-[11px] px-1.5 py-0.5 rounded-[3px] bg-[#FCF7EC] text-[#9C6B16] border border-[#EBD8AD] font-semibold">
                      {pendingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-4 pt-3 border-t border-[#E1E6EC] text-xs text-[#697586] space-y-1">
          <div className="font-bold text-[#1E3A5F]">SMART STORE — Салбар 01</div>
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full inline-block ${
                dataMode === 'mock'
                  ? 'bg-[#2563EB]'
                  : apiConnected
                    ? 'bg-[#398263]'
                    : 'bg-[#C94C4C]'
              }`}
            />
            <span>
              Системийн төлөв:{' '}
              <strong className="text-[#202B38]">
                {dataMode === 'mock'
                  ? 'Демо горим'
                  : apiConnected
                    ? 'Backend холбогдсон'
                    : 'Backend холбогдоогүй'}
              </strong>
            </span>
          </div>
          <div>
            Хэрэглэгч: <strong className="text-[#202B38]">Ээлжийн менежер</strong>
          </div>
          <div className="font-mono text-[11px]">{nowDisplay.slice(0, 16)}</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main
        className={`flex-1 min-w-0 p-4 lg:p-5 transition-[filter] duration-150 ${
          isAnyModalOpen ? 'blur-[1.5px] pointer-events-none select-none' : ''
        }`}
      >
        <div className="max-w-[1440px] mx-auto">
          {currentPage !== 'dashboard' && (
            <div className="bg-white border border-[#E1E6EC] border-l-[3px] border-l-[#2563EB] rounded-[4px] px-3 py-2 text-xs text-[#202B38] mb-3">Демо: Камер, анхааруулга, оноо болон үйл явдлын мэдээлэл нь жишээ. ML inference холбогдоогүй.</div>
          )}
          {/* 1. HOMEPAGE — CAMERA MONITORING FIRST */}
          {currentPage === 'dashboard' && (
            <div>
              <div className="flex flex-wrap justify-between items-center gap-2 pb-2.5 mb-3 border-b border-[#E1E6EC]">
                <div>
                  <h1 className="text-lg font-bold text-[#1E3A5F]">Камерын хяналт</h1>
                  <span className="text-xs text-[#697586]">Салбарын камерын одоогийн төлөв</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActivePopupAlertId(null);
                    setPhonePairingNote(null);
                    setOpenPhoneDialog(true);
                  }}
                  className="px-3.5 py-1.5 rounded-[4px] bg-[#2563EB] hover:bg-[#1E3A5F] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Утасны камер холбох
                </button>
              </div>

              {(
                <div className="bg-white border border-[#E1E6EC] border-l-[3px] border-l-[#2563EB] rounded-[4px] px-3 py-2 text-xs text-[#202B38] mb-3">
                  <strong>Демо горим:</strong> Камер, анхааруулга, оноо нь жишээ өгөгдөл. ML inference болон утасны камер холбогдоогүй. {dataMode === 'api' ? (apiConnected ? 'Backend API холбогдсон.' : 'Backend API холбогдоогүй.') : 'Backend API горим идэвхгүй.'}
                </div>
              )}

              {/* 2-Column Layout: Left 2x2 Camera Grid | Right Compact Alert Panel */}
              <div className="flex flex-col lg:flex-row gap-4 items-start">
                <div className="w-full lg:flex-1 min-w-0 space-y-2.5">
                  <div className="bg-white border border-[#E1E6EC] rounded-[5px] p-2.5 flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
                    <div className="flex-1">
                      <label className="block text-[11px] font-semibold text-[#697586] mb-1">
                        Камер сонгох
                      </label>
                      <select
                        value={selectedCameraId}
                        onChange={(e) => setSelectedCameraId(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-[#E1E6EC] rounded-[4px] bg-white text-[#202B38]"
                      >
                        {cameras.map((c) => (
                          <option key={c.camera_id} value={c.camera_id}>
                            {c.name} ({c.status})
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSimulateDetection(selectedCameraId)}
                      className="px-3.5 py-1.5 rounded-[4px] bg-[#2563EB] hover:bg-[#1E3A5F] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Жишээ илрүүлэлт үүсгэх
                    </button>
                  </div>

                  {/* 2x2 Grid (Always remains visible and unobstructed) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {cameras.slice(0, 4).map((cam) => (
                      <CameraCard
                        key={cam.camera_id}
                        camera={cam}
                        isSelected={cam.camera_id === selectedCameraId}
                        hasActiveAlert={pendingCamIds.has(cam.camera_id)}
                        nowDisplay={nowDisplay}
                        onOpenLarge={handleOpenCameraLarge}
                      />
                    ))}
                  </div>

                  {/* Separate Connected Mobile Cameras Section ('Утаснаас холбосон камерууд') */}
                  <div className="pt-3 mt-2 border-t border-[#E1E6EC]">
                    <div className="flex flex-wrap justify-between items-baseline gap-2 mb-2">
                      <span className="text-sm font-bold text-[#1E3A5F]">Утаснаас холбосон камерууд</span>
                      <span className="text-[11px] text-[#697586]">
                        Камерын холболтын UI (демо)
                      </span>
                    </div>
                    <div className="bg-white border border-[#E1E6EC] rounded-[5px] p-3 text-xs text-[#697586] flex flex-wrap justify-between items-center gap-2">
                      <span>
                        Утасны камерын бодит холболт хараахан хөгжүүлэгдээгүй байна.
                      </span>
                      <span className="px-2 py-0.5 rounded-[4px] bg-[#F5F7FA] border border-[#E1E6EC] text-[11px] font-semibold text-[#697586]">
                        Камер холбогдоогүй
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Compact Scrollable Alert Panel */}
                <div className="w-full lg:w-[345px] shrink-0">
                  <div className="bg-white border border-[#E1E6EC] rounded-[5px] p-3 mb-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#1E3A5F]">Анхааруулга</span>
                      <span className="px-2 py-0.5 rounded-[4px] bg-[#FCF7EC] text-[#9C6B16] border border-[#EBD8AD] text-[11px] font-semibold">
                        Шалгах: {pendingCount}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#697586] mt-0.5">
                      Шинэ болон шалгагдаагүй дохионууд эхэнд харагдана
                    </div>
                  </div>

                  <div className="max-h-[540px] overflow-y-auto space-y-2 pr-0.5">
                    {orderedAlerts.map((alert) => {
                      const leftBar =
                        alert.review_status === 'Баталгаажсан'
                          ? 'border-l-[3px] border-l-[#398263]'
                          : alert.review_status === 'Буруу анхааруулга'
                            ? 'border-l-[3px] border-l-slate-400'
                            : alert.risk_level === 'Өндөр'
                              ? 'border-l-[3px] border-l-[#C94C4C]'
                              : 'border-l-[3px] border-l-[#D69A35]';

                      const camName =
                        alert.camera_name ||
                        cameras.find((c) => c.camera_id === alert.camera_id)?.name ||
                        `${alert.camera_id} — ${alert.camera_location}`;

                      return (
                        <div
                          key={alert.alert_id}
                          className={`bg-white border border-[#E1E6EC] rounded-[4px] p-2.5 space-y-1.5 ${leftBar}`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-xs font-bold text-[#1E3A5F] flex items-center gap-1.5">
                              {alert.is_new && alert.review_status === 'Шалгах шаардлагатай' && (
                                <span className="px-1.5 py-0.5 rounded-[3px] bg-[#FBF1F1] text-[#C94C4C] border border-[#EBCACA] text-[10px] font-sans font-semibold">
                                  Шинэ
                                </span>
                              )}
                              {alert.alert_id}
                            </span>
                            <RiskBadge risk={alert.risk_level} />
                          </div>

                          <div className="text-[11px] text-[#202B38] space-y-0.5 leading-snug">
                            <div>
                              <strong>Камер:</strong> {camName}
                            </div>
                            <div>
                              <strong>Цаг:</strong> <span className="font-mono">{alert.timestamp}</span> •{' '}
                              <strong>AI:</strong>{' '}
                              <span className="font-mono font-semibold">{Math.round(alert.ml_score * 100)}%</span>
                            </div>
                            <div className="pt-0.5">{alert.movement_summary}</div>
                            <div className="pt-1">
                              <StatusBadge status={alert.review_status} />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenIncident(alert.alert_id, alert.camera_id)}
                            className={`w-full py-1.5 px-2.5 rounded-[4px] text-xs font-semibold cursor-pointer ${
                              alert.review_status === 'Шалгах шаардлагатай'
                                ? 'bg-[#2563EB] hover:bg-[#1E3A5F] text-white'
                                : 'border border-[#E1E6EC] bg-white hover:bg-[#F5F7FA] text-[#1E3A5F]'
                            }`}
                          >
                            Бичлэг үзэж шалгах
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="text-[11px] text-[#697586] bg-white border border-[#E1E6EC] rounded-[4px] px-2.5 py-2 mt-2 leading-snug">
                    {ALERT_DISCLAIMER}
                  </div>
                </div>
              </div>

              {/* Historical Incidents Section */}
              <div className="mt-5 pt-3 border-t border-[#E1E6EC]">
                <div className="flex justify-between items-baseline mb-2.5">
                  <span className="text-sm font-bold text-[#1E3A5F]">Өмнөх сэжигтэй үйл явдлууд</span>
                  <span className="text-xs text-[#697586]">
                    Сүүлийн шалгагдсан болон бүртгэгдсэн тохиолдлууд
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {sortedByDateDesc.slice(1, 4).map((hist) => {
                    const clip = videoClips[hist.video_clip_id];
                    const clipBadge =
                      clip?.source_type === 'cctv_clip'
                        ? 'CCTV БИЧЛЭГ'
                        : clip?.source_type === 'demo_clip'
                          ? 'DEMO БИЧЛЭГ'
                          : 'БИЧЛЭГГҮЙ';
                    const camName =
                      hist.camera_name ||
                      cameras.find((c) => c.camera_id === hist.camera_id)?.name ||
                      `${hist.camera_id} — ${hist.camera_location}`;
                    return (
                      <div
                        key={hist.alert_id}
                        className="bg-white border border-[#E1E6EC] rounded-[5px] p-2.5 flex flex-col justify-between"
                      >
                        <div>
                          <div className="aspect-video w-full bg-[#E9EEF4] border border-[#E1E6EC] rounded-[4px] flex flex-col items-center justify-center text-center p-2 mb-2">
                            <div className="text-[11px] font-bold text-[#1E3A5F]">{clipBadge}</div>
                            <div className="text-xs font-semibold text-[#2563EB] mt-0.5">{camName}</div>
                          </div>
                          <div className="flex justify-between items-center text-xs mb-1">
                            <span className="font-mono font-bold text-[#202B38]">{hist.alert_id}</span>
                            <span className="font-mono font-semibold text-[#1E3A5F]">
                              AI: {Math.round(hist.ml_score * 100)}%
                            </span>
                          </div>
                          <div className="font-mono text-[11px] text-[#697586] mb-1.5">{hist.timestamp}</div>
                          <div className="mb-1.5">
                            <StatusBadge status={hist.review_status} />
                          </div>
                          {hist.employee_notes && (
                            <div className="text-[11px] text-[#202B38] bg-[#F5F7FA] border border-[#E1E6EC] rounded-[4px] px-2 py-1 mb-2 line-clamp-2">
                              <strong>Тэмдэглэл:</strong> {hist.employee_notes}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenIncident(hist.alert_id, hist.camera_id)}
                          className="w-full py-1 px-2.5 rounded-[4px] border border-[#E1E6EC] bg-white hover:bg-[#F5F7FA] text-[#1E3A5F] text-xs font-semibold cursor-pointer"
                        >
                          Бичлэг үзэх
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 2. DEDICATED CAMERA MONITORING PAGE */}
          {currentPage === 'monitoring' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap justify-between items-baseline gap-2 pb-2.5 border-b border-[#E1E6EC]">
                <h1 className="text-lg font-bold text-[#202B38]">Камерын хяналт</h1>
                <span className="text-xs text-[#697586]">
                  SENTINEL AI • 4 камерын 2×2 сүлжээ, томруулсан харагдац болон илрүүлэлтийн түүх
                </span>
              </div>

              <div className="bg-white border border-[#E1E6EC] rounded-[4px] p-3 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
                <div className="flex-1">
                  <label className="block text-[11px] font-semibold text-[#697586] mb-1">
                    Томруулж харах камер сонгох
                  </label>
                  <select
                    value={selectedCameraId}
                    onChange={(e) => setSelectedCameraId(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E1E6EC] rounded-[3px] bg-white"
                  >
                    {cameras.map((c) => (
                      <option key={c.camera_id} value={c.camera_id}>
                        {c.name} ({c.status})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => handleSimulateDetection(selectedCameraId)}
                  className="px-4 py-1.5 rounded-[3px] bg-[#326DA8] hover:bg-[#23466A] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Жишээ илрүүлэлт үүсгэх
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-8 space-y-3">
                  <CameraCard
                    camera={selectedCamera}
                    isSelected
                    large
                    hasActiveAlert={pendingCamIds.has(selectedCamera.camera_id)}
                    nowDisplay={nowDisplay}
                  />
                  <div className="bg-white border border-[#E1E6EC] rounded-[4px] p-3 grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-[#697586]">Байршил</span>
                      <div className="font-semibold text-[#202B38] mt-0.5">{selectedCamera.location}</div>
                    </div>
                    <div>
                      <span className="text-[#697586]">Холболтын төлөв</span>
                      <div className="font-semibold text-[#202B38] mt-0.5">{selectedCamera.status}</div>
                    </div>
                    <div>
                      <span className="text-[#697586]">Сүүлийн кадр</span>
                      <div className="font-mono font-semibold text-[#202B38] mt-0.5">
                        {selectedCamera.last_frame_time}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-2">
                  <div className="bg-white border border-[#E1E6EC] rounded-[4px] p-3">
                    <div className="text-sm font-bold text-[#23466A]">{selectedCamera.camera_id} — Илрүүлэлтийн түүх</div>
                    <div className="text-xs text-[#697586] mt-0.5">Сонгосон камер дээрх тэмдэглэлүүд</div>
                  </div>
                  {selectedCamera.timeline.map((t, idx) => (
                    <div key={idx} className="bg-white border border-[#E1E6EC] rounded-[3px] p-2.5 text-xs">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-mono font-bold text-[#23466A]">{t.time}</span>
                        <RiskBadge risk={t.risk} />
                      </div>
                      <div className="text-[#202B38]">{t.event}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E1E6EC]">
                <div className="text-sm font-bold text-[#23466A] mb-2.5">Бүх камерууд (2×2 сүлжээ)</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {cameras.slice(0, 4).map((cam) => (
                    <CameraCard
                      key={cam.camera_id}
                      camera={cam}
                      isSelected={cam.camera_id === selectedCameraId}
                      hasActiveAlert={pendingCamIds.has(cam.camera_id)}
                      nowDisplay={nowDisplay}
                      onOpenLarge={(id) => setSelectedCameraId(id)}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3. ALERT MANAGEMENT (CLEAN DATA TABLE WITH CAMERA / DATE / STATUS FILTERS) */}
          {currentPage === 'alerts' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap justify-between items-baseline gap-2 pb-2.5 border-b border-[#E1E6EC]">
                <h1 className="text-lg font-bold text-[#1E3A5F]">Анхааруулга</h1>
                <span className="text-xs text-[#697586]">
                  Шинэ болон өмнөх анхааруулгын жагсаалт — камер, огноо, төлөвөөр шүүх
                </span>
              </div>

              <div className="bg-white border border-[#E1E6EC] rounded-[5px] p-3 grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#697586] mb-1">Хайлт</label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#697586] absolute left-2.5 top-2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="INC-2026-114 эсвэл CAM-02"
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-[#E1E6EC] rounded-[4px] bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#697586] mb-1">Камер</label>
                  <select
                    value={cameraFilter}
                    onChange={(e) => setCameraFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E1E6EC] rounded-[4px] bg-white"
                  >
                    <option value="Бүх камер">Бүх камер</option>
                    {cameras.map((c) => (
                      <option key={c.camera_id} value={c.camera_id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#697586] mb-1">Төлөв</label>
                  <select
                    value={alertFilter}
                    onChange={(e) => setAlertFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E1E6EC] rounded-[4px] bg-white"
                  >
                    {[
                      'Бүх төлөв',
                      'Шалгах шаардлагатай',
                      'Баталгаажсан',
                      'Буруу анхааруулга',
                      'Өндөр эрсдэл',
                      'Дунд эрсдэл',
                    ].map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#697586] mb-1">Огноо</label>
                  <input
                    type="date"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E1E6EC] rounded-[4px] bg-white"
                  />
                </div>
              </div>

              <div className="bg-white border border-[#E1E6EC] rounded-[5px] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#F5F7FA] text-[#1E3A5F] border-b border-[#E1E6EC]">
                      <tr>
                        <th className="py-2.5 px-3 font-bold">ID</th>
                        <th className="py-2.5 px-3 font-bold">Огноо, цаг</th>
                        <th className="py-2.5 px-3 font-bold">Камер</th>
                        <th className="py-2.5 px-3 font-bold">AI</th>
                        <th className="py-2.5 px-3 font-bold">Эрсдэл</th>
                        <th className="py-2.5 px-3 font-bold">Тайлбар</th>
                        <th className="py-2.5 px-3 font-bold">Төлөв</th>
                        <th className="py-2.5 px-3 font-bold">Үйлдэл</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E1E6EC]">
                      {filteredTableAlerts.map((a) => {
                        const camName =
                          a.camera_name ||
                          cameras.find((c) => c.camera_id === a.camera_id)?.name ||
                          `${a.camera_id} — ${a.camera_location}`;
                        return (
                          <tr key={a.alert_id} className="hover:bg-[#F5F7FA]">
                            <td className="py-2 px-3 font-mono font-bold text-[#202B38] whitespace-nowrap">
                              {a.alert_id}
                            </td>
                            <td className="py-2 px-3 font-mono text-[#697586] whitespace-nowrap">
                              {a.timestamp}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap font-semibold text-[#1E3A5F]">
                              {camName}
                            </td>
                            <td className="py-2 px-3 font-mono font-bold text-[#1E3A5F]">
                              {Math.round(a.ml_score * 100)}%
                            </td>
                            <td className="py-2 px-3">
                              <RiskBadge risk={a.risk_level} />
                            </td>
                            <td className="py-2 px-3 max-w-xs">{a.movement_summary}</td>
                            <td className="py-2 px-3">
                              <select
                                value={a.review_status}
                                onChange={(e) =>
                                  handleSaveReview(a.alert_id, e.target.value as ReviewStatus, a.employee_notes)
                                }
                                className="px-2 py-1 text-[11px] border border-[#E1E6EC] rounded-[4px] bg-white font-semibold"
                              >
                                <option value="Шалгах шаардлагатай">Шалгах шаардлагатай</option>
                                <option value="Баталгаажсан">Баталгаажсан</option>
                                <option value="Буруу анхааруулга">Буруу анхааруулга</option>
                              </select>
                            </td>
                            <td className="py-2 px-3">
                              <button
                                type="button"
                                onClick={() => handleOpenIncident(a.alert_id, a.camera_id)}
                                className="px-2.5 py-1 rounded-[4px] bg-[#2563EB] hover:bg-[#1E3A5F] text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Шалгах
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 4. VIDEO EVIDENCE REVIEW PAGE (Review directly BELOW Video Clip + Thumbnail Strip) */}
          {currentPage === 'incident_details' && activeAlert && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap justify-between items-baseline gap-2 pb-2.5 border-b border-[#E1E6EC]">
                <h1 className="text-lg font-bold text-[#1E3A5F]">Үйл явдлын түүх ба бичлэг шалгалт</h1>
                <span className="text-xs text-[#697586]">
                  Сонгосон анхааруулгын камерын бичлэг болон ажилтны шалгалт
                </span>
              </div>

              {/* Prev / Selector / Next Navigation */}
              <div className="bg-white border border-[#E1E6EC] rounded-[5px] p-2.5 flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                <button
                  type="button"
                  disabled={currentIdx <= 0}
                  onClick={() =>
                    currentIdx > 0 && setSelectedAlertId(sortedByDateDesc[currentIdx - 1].alert_id)
                  }
                  className="px-3 py-1.5 rounded-[4px] border border-[#E1E6EC] bg-white hover:bg-[#F5F7FA] disabled:opacity-40 text-xs font-semibold text-[#1E3A5F] cursor-pointer"
                >
                  ← Өмнөх
                </button>
                <select
                  value={activeAlert.alert_id}
                  onChange={(e) => setSelectedAlertId(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 text-xs border border-[#E1E6EC] rounded-[4px] bg-white"
                >
                  {sortedByDateDesc.map((a) => (
                    <option key={a.alert_id} value={a.alert_id}>
                      {a.alert_id} — {a.timestamp} • {a.camera_name || a.camera_id} ({a.review_status})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={currentIdx >= sortedByDateDesc.length - 1}
                  onClick={() =>
                    currentIdx < sortedByDateDesc.length - 1 &&
                    setSelectedAlertId(sortedByDateDesc[currentIdx + 1].alert_id)
                  }
                  className="px-3 py-1.5 rounded-[4px] border border-[#E1E6EC] bg-white hover:bg-[#F5F7FA] disabled:opacity-40 text-xs font-semibold text-[#1E3A5F] cursor-pointer"
                >
                  Дараах →
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* LEFT: Camera Video Clip Player + Below-Video Employee Review */}
                <div className="lg:col-span-7 space-y-3">
                  <VideoClipPlayer
                    alert={activeAlert}
                    videoClip={videoClips[activeAlert.video_clip_id]}
                    scrubSec={scrubSec}
                    playing={isPlayingEvidence}
                    onTogglePlay={() => setIsPlayingEvidence((p) => !p)}
                    onReset={() => {
                      setIsPlayingEvidence(false);
                      setScrubSec(0);
                    }}
                    onScrubChange={setScrubSec}
                  />

                  <ReviewSection
                    alert={activeAlert}
                    defaultExpanded
                    showHistory
                    onSaveReview={handleSaveReview}
                  />
                </div>

                {/* RIGHT: Info, AI Score, Movement Features, Clip Timeline */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="bg-white border border-[#E1E6EC] rounded-[5px] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between pb-2 border-b border-[#E1E6EC]">
                      <span className="text-sm font-bold text-[#1E3A5F]">Үйл явдлын мэдээлэл</span>
                      <div className="flex gap-1">
                        <RiskBadge risk={activeAlert.risk_level} />
                        <StatusBadge status={activeAlert.review_status} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[#697586]">ID:</span>{' '}
                        <strong className="font-mono">{activeAlert.alert_id}</strong>
                      </div>
                      <div>
                        <span className="text-[#697586]">Камер:</span>{' '}
                        <strong>
                          {activeAlert.camera_name ||
                            `${activeAlert.camera_id} — ${activeAlert.camera_location}`}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#697586]">Илэрсэн цаг:</span>{' '}
                        <strong className="font-mono">{activeAlert.timestamp}</strong>
                      </div>
                      <div>
                        <span className="text-[#697586]">Жишээ оноо:</span>{' '}
                        <strong className="text-[#1E3A5F]">{Math.round(activeAlert.ml_score * 100)}%</strong>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[#E1E6EC] text-xs space-y-1">
                      <div>
                        <strong>Товч тайлбар:</strong> {activeAlert.movement_summary}
                      </div>
                      <div>
                        <strong>Биеийн чиглэл:</strong> {activeAlert.movement_features.body_orientation_changes}
                      </div>
                      <div>
                        <strong>Гарын байрлал:</strong> {activeAlert.movement_features.hand_position_changes}
                      </div>
                      <div>
                        <strong>Хугацаа:</strong> {activeAlert.movement_features.movement_duration}
                      </div>
                    </div>
                    <div className="text-[11px] text-[#697586] bg-[#F5F7FA] border border-[#E1E6EC] rounded-[4px] px-2.5 py-1.5">
                      {ALERT_DISCLAIMER}
                    </div>
                  </div>

                  <div className="bg-white border border-[#E1E6EC] rounded-[5px] p-3.5 space-y-2">
                    <div className="text-sm font-bold text-[#1E3A5F] pb-1.5 border-b border-[#E1E6EC]">
                      AI тайлбар ба бичлэгийн цагийн дараалал
                    </div>
                    <p className="text-xs text-[#697586]">Урьдчилан бэлдсэн жишээ тайлбар:</p>
                    <p className="text-xs text-[#202B38] leading-relaxed">{activeAlert.genai_explanation}</p>
                    <DemoExplanation key={`${activeAlert.alert_id}:${apiBaseUrl}:${dataMode}`} apiBaseUrl={apiBaseUrl} enabled={dataMode === 'api'} score={activeAlert.ml_score} />
                    <div className="pt-2 border-t border-[#E1E6EC] space-y-1 text-xs">
                      <div>
                        <span className="font-mono font-semibold text-[#2563EB]">-5.0с – 0.0с:</span> Үйл явдлын өмнөх хэсэг
                      </div>
                      <div>
                        <span className="font-mono font-semibold text-[#C94C4C]">0.0с – 3.0с:</span> Хөдөлгөөний хэв маяг илэрсэн хэсэг
                      </div>
                      <div>
                        <span className="font-mono font-semibold text-[#2563EB]">3.0с – +5.0с:</span> Үйл явдлын дараах хэсэг
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Thumbnail Cards of Events */}
              <div className="pt-3 border-t border-[#E1E6EC]">
                <div className="flex justify-between items-baseline mb-2.5">
                  <span className="text-sm font-bold text-[#1E3A5F]">Өмнөх сэжигтэй үйл явдлууд</span>
                  <span className="text-xs text-[#697586]">Аль ч тохиолдлыг дарж бичлэг рүү шилжинэ</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {sortedByDateDesc.slice(0, 6).map((hist) => {
                    const clip = videoClips[hist.video_clip_id];
                    const clipBadge =
                      clip?.source_type === 'cctv_clip'
                        ? 'CCTV БИЧЛЭГ'
                        : clip?.source_type === 'demo_clip'
                          ? 'DEMO БИЧЛЭГ'
                          : 'БИЧЛЭГГҮЙ';
                    const camName =
                      hist.camera_name || `${hist.camera_id} — ${hist.camera_location}`;
                    return (
                      <div
                        key={hist.alert_id}
                        className="bg-white border border-[#E1E6EC] rounded-[5px] p-2.5 flex flex-col justify-between"
                      >
                        <div>
                          <div className="aspect-video w-full bg-[#E9EEF4] border border-[#E1E6EC] rounded-[4px] flex flex-col items-center justify-center text-center p-2 mb-2">
                            <div className="text-[11px] font-bold text-[#1E3A5F]">{clipBadge}</div>
                            <div className="text-xs font-semibold text-[#2563EB] mt-0.5">{camName}</div>
                          </div>
                          <div className="flex justify-between items-center text-xs mb-1">
                            <span className="font-mono font-bold text-[#202B38]">{hist.alert_id}</span>
                            <span className="font-mono font-semibold text-[#1E3A5F]">
                              AI: {Math.round(hist.ml_score * 100)}%
                            </span>
                          </div>
                          <div className="font-mono text-[11px] text-[#697586] mb-1.5">{hist.timestamp}</div>
                          <div className="mb-2">
                            <StatusBadge status={hist.review_status} />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenIncident(hist.alert_id, hist.camera_id)}
                          className="w-full py-1 px-2.5 rounded-[4px] border border-[#E1E6EC] bg-white hover:bg-[#F5F7FA] text-[#1E3A5F] text-xs font-semibold cursor-pointer"
                        >
                          Бичлэг үзэх
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 5. REPORTS PAGE */}
          {currentPage === 'reports' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap justify-between items-baseline gap-2 pb-2.5 border-b border-[#E1E6EC]">
                <h1 className="text-lg font-bold text-[#202B38]">Тайлан ба статистик</h1>
                <span className="text-xs text-[#697586]">
                  SENTINEL AI • Огнооны хүрээгээр шүүсэн нэгдсэн статистик, график болон CSV экспорт
                </span>
              </div>
              <ResearchMetrics apiBaseUrl={apiBaseUrl} enabled={dataMode === 'api'} />
              <div className="text-xs font-semibold text-[#697586]">Жишээ анхааруулгын тайлан (бодит судалгааны хэмжилт биш)</div>
              <ReportsView alerts={alerts} />
            </div>
          )}

          {/* 6. SETTINGS PAGE (API + Demo Mode + Camera Settings) */}
          {currentPage === 'settings' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap justify-between items-baseline gap-2 pb-2.5 border-b border-[#E1E6EC]">
                <h1 className="text-lg font-bold text-[#1E3A5F]">Тохиргоо</h1>
                <span className="text-xs text-[#697586]">
                  API тохиргоо, демо горим болон камерын тохиргоо
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-6 bg-white border border-[#E1E6EC] rounded-[5px] p-4 space-y-3.5">
                  <div className="text-sm font-bold text-[#1E3A5F] pb-1.5 border-b border-[#E1E6EC]">
                    API болон Демо горимын тохиргоо
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        checked={dataMode === 'mock'}
                        onChange={() => {
                          setDataMode('mock');
                          setApiConnected(false);
                          setSettingsFeedback({ ok: true, msg: 'Демо горим идэвхжлээ.' });
                        }}
                      />
                      <span>Демо горим (Жишээ өгөгдөл)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" checked={dataMode === 'api'} onChange={() => setDataMode('api')} />
                      <span>FastAPI API + демо камер (GenAI, ML судалгааны үр дүн)</span>
                    </label>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#697586] mb-1">
                      API хаяг (API_BASE_URL)
                    </label>
                    <input
                      type="text"
                      value={apiBaseUrl}
                      placeholder="Local Vite proxy → http://127.0.0.1:8000"
                      onChange={(e) => setApiBaseUrl(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-[#E1E6EC] rounded-[4px] bg-white font-mono"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleCheckBackendHealth(apiBaseUrl)}
                      className="px-3.5 py-1.5 rounded-[4px] bg-[#2563EB] hover:bg-[#1E3A5F] text-white text-xs font-semibold cursor-pointer"
                    >
                      Холболт шалгах
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCameras(structuredClone(INITIAL_CAMERAS));
                        setAlerts(structuredClone(INITIAL_ALERTS));
                        setVideoClips(structuredClone(INITIAL_VIDEO_CLIPS));
                        setSelectedCameraId('CAM-01');
                        setSelectedAlertId('INC-2026-114');
                        setSeenPopupAlertIds([]);
                        setActivePopupAlertId(null);
                        setSettingsFeedback({ ok: true, msg: 'Демо өгөгдөл анхны байдалд сэргээгдлээ.' });
                      }}
                      className="px-3.5 py-1.5 rounded-[4px] border border-[#E1E6EC] bg-white hover:bg-[#F5F7FA] text-[#1E3A5F] text-xs font-semibold cursor-pointer"
                    >
                      Демо өгөгдөл сэргээх
                    </button>
                  </div>
                  {settingsFeedback && (
                    <div
                      className={`rounded-[4px] px-3 py-2 text-xs border ${
                        settingsFeedback.ok
                          ? 'bg-[#EEF6F2] border-[#C4DFD2] text-[#398263]'
                          : 'bg-[#FBF1F1] border-[#EBCACA] text-[#C94C4C]'
                      }`}
                    >
                      {settingsFeedback.msg}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-6 bg-white border border-[#E1E6EC] rounded-[5px] p-4 space-y-3">
                  <div className="text-sm font-bold text-[#1E3A5F] pb-1.5 border-b border-[#E1E6EC]">
                    Камерын тохиргоо
                  </div>
                  <div className="space-y-2.5">
                    {cameras.map((cam) => (
                      <div key={cam.camera_id} className="grid grid-cols-12 gap-2 items-center text-xs">
                        <span className="col-span-3 font-mono font-bold text-[#1E3A5F]">
                          {cam.camera_id}
                        </span>
                        <input
                          type="text"
                          value={cam.location}
                          onChange={(e) => {
                            const loc = e.target.value;
                            setCameras((prev) =>
                              prev.map((c) =>
                                c.camera_id === cam.camera_id
                                  ? { ...c, location: loc, name: `${c.camera_id} — ${loc || c.location}` }
                                  : c
                              )
                            );
                          }}
                          className="col-span-5 px-2 py-1 border border-[#E1E6EC] rounded-[4px] bg-white"
                        />
                        <select
                          value={cam.status}
                          onChange={(e) => {
                            const nextStatus = e.target.value as 'Онлайн' | 'Офлайн';
                            setCameras((prev) =>
                              prev.map((c) =>
                                c.camera_id === cam.camera_id
                                  ? {
                                      ...c,
                                      status: nextStatus,
                                      motion_status:
                                        nextStatus === 'Офлайн' ? 'Холболт тасарсан' : 'Хэвийн',
                                    }
                                  : c
                              )
                            );
                          }}
                          className="col-span-4 px-2 py-1 border border-[#E1E6EC] rounded-[4px] bg-white"
                        >
                          <option value="Онлайн">Онлайн</option>
                          <option value="Офлайн">Офлайн</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <footer className="mt-6 pt-2.5 border-t border-[#E1E6EC] flex flex-wrap justify-between gap-2 text-[11px] text-[#697586]">
            <span>SENTINEL AI • {ALERT_DISCLAIMER}</span>
            <span>SMART STORE — Салбар 01</span>
          </footer>
        </div>
      </main>

      {/* SUBTLE LIGHT-GRAY BLURRED OVERLAY + ALERT POPUP MODAL */}
      {isAlertPopupOpen && popupAlert && (
        <div
          className="fixed inset-0 z-50 bg-slate-100/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Шинэ анхааруулга"
        >
          <div className="w-full max-w-[540px] bg-white border border-[#E1E6EC] rounded-[8px] shadow-[0_18px_40px_rgba(15,23,42,0.14)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E1E6EC]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#C94C4C]">ШИНЭ АНХААРУУЛГА (ДЕМО)</span>
                <span className="font-mono text-xs font-bold text-[#1E3A5F]">{popupAlert.alert_id}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <RiskBadge risk={popupAlert.risk_level} />
                <button
                  type="button"
                  onClick={handleClosePopup}
                  className="p-1 rounded text-[#697586] hover:text-[#202B38] hover:bg-[#F5F7FA] cursor-pointer"
                  aria-label="Хаах"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-[#F5F7FA] border border-[#E1E6EC] rounded-[4px] p-2.5 text-xs text-[#202B38] space-y-1 leading-snug">
              <div>
                <strong>Камер:</strong>{' '}
                {popupAlert.camera_name || `${popupAlert.camera_id} — ${popupAlert.camera_location}`}
              </div>
              <div>
                <strong>Илэрсэн цаг:</strong> <span className="font-mono">{popupAlert.timestamp}</span> •{' '}
                <strong>Жишээ оноо:</strong>{' '}
                <strong className="text-[#C94C4C]">{Math.round(popupAlert.ml_score * 100)}%</strong>
              </div>
              <div>
                <strong>Тайлбар:</strong> {popupAlert.movement_summary}
              </div>
            </div>

            <VideoClipPlayer
              alert={popupAlert}
              videoClip={videoClips[popupAlert.video_clip_id]}
              scrubSec={popupScrubSec}
              playing={popupPlayClip}
              compact
              onTogglePlay={() => setPopupPlayClip((p) => !p)}
              onReset={() => {
                setPopupPlayClip(false);
                setPopupScrubSec(0);
              }}
              onScrubChange={setPopupScrubSec}
            />

            <div className="text-[11px] text-[#697586] bg-[#F5F7FA] border border-[#E1E6EC] rounded-[4px] px-2.5 py-1.5">
              {ALERT_DISCLAIMER}
            </div>

            <div className="flex gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => handleOpenIncident(popupAlert.alert_id, popupAlert.camera_id)}
                className="flex-1 py-2 px-3 rounded-[4px] bg-[#2563EB] hover:bg-[#1E3A5F] text-white text-xs font-semibold cursor-pointer"
              >
                Бичлэг үзэж шалгах
              </button>
              <button
                type="button"
                onClick={handleClosePopup}
                className="py-2 px-4 rounded-[4px] border border-[#E1E6EC] bg-white hover:bg-[#F5F7FA] text-[#202B38] text-xs font-semibold cursor-pointer"
              >
                Хаах
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SMARTPHONE CAMERA CONNECTION MODAL ('Утасны камер холбох') — QR + CODE SIDE BY SIDE */}
      {openPhoneDialog && (
        <div
          className="fixed inset-0 z-50 bg-slate-100/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Утасны камер холбох"
        >
          <div className="w-full max-w-[530px] bg-white border border-[#E1E6EC] rounded-[8px] shadow-[0_18px_40px_rgba(15,23,42,0.14)] p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E1E6EC]">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1E3A5F]">
                <Smartphone className="w-4 h-4 text-[#2563EB]" />
                Утасны камер холбох
              </div>
              <button
                type="button"
                onClick={() => setOpenPhoneDialog(false)}
                className="p-1 rounded text-[#697586] hover:text-[#202B38] hover:bg-[#F5F7FA] cursor-pointer"
                aria-label="Хаах"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-white border border-[#E1E6EC] border-l-[3px] border-l-[#2563EB] rounded-[4px] px-3 py-2 text-xs text-[#202B38] leading-relaxed">
              <strong>Холболтын тайлбар:</strong> Энэ нь холболтын UI-ийн жишээ. QR болон 6 оронтой код одоогоор ажиллахгүй. Утасны камерын backend дараагийн шатанд холбогдоно.
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#697586] mb-1">
                Утасны камерын нэр
              </label>
              <input
                type="text"
                value={phoneCamLabel}
                onChange={(e) => setPhoneCamLabel(e.target.value)}
                maxLength={48}
                className="w-full px-2.5 py-1.5 text-xs border border-[#E1E6EC] rounded-[4px] bg-white text-[#202B38]"
              />
            </div>

            <div className="bg-[#F5F7FA] border border-[#E1E6EC] rounded-[4px] p-2.5 text-xs space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-[#697586]">Холболтын төлөв:</span>
                <span className="px-2 py-0.5 rounded-[4px] bg-white text-[#697586] border border-[#E1E6EC] text-[11px] font-semibold">
                  Холбогдоогүй
                </span>
              </div>
              <div>
                <strong>Утасны камерын нэр:</strong> Дараагийн суваг (CAM-05) —{' '}
                {phoneCamLabel.trim() || 'Утасны камер'}
              </div>
            </div>

            {/* Dual Display: QR Code + 6-Digit Pairing Code */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-white border border-[#E1E6EC] rounded-[6px] p-3 flex flex-col items-center justify-center text-center">
                <div className="text-xs font-bold text-[#1E3A5F] mb-2">QR кодоор холбох</div>
                <svg
                  viewBox="0 0 25 25"
                  className="w-28 h-28 bg-white border border-[#E1E6EC] rounded-[4px] p-1"
                  aria-label="Жишээ QR дүрс — уншуулах боломжгүй"
                >
                  <rect width="25" height="25" fill="#FFFFFF" />
                  {qrModules.map(({ r, c }) => (
                    <rect key={`${r}-${c}`} x={c + 2} y={r + 2} width="1" height="1" fill="#1E3A5F" />
                  ))}
                </svg>
                <div className="text-[11px] text-[#697586] mt-2">
                  Жишээ QR — уншуулах боломжгүй
                </div>
              </div>

              <div className="bg-[#F5F7FA] border border-[#E1E6EC] rounded-[6px] p-3 flex flex-col items-center justify-center text-center">
                <div className="text-xs font-bold text-[#1E3A5F] mb-1.5">Холболтын кодоор</div>
                <span className="px-2 py-0.5 rounded-[4px] bg-white text-[#697586] border border-[#E1E6EC] text-[10px] font-semibold mb-2">
                  Жишээ код (Демо)
                </span>
                <div className="font-mono text-2xl font-bold tracking-[0.18em] text-[#1E3A5F] bg-white border border-[#C9DAEC] rounded-[5px] px-3.5 py-2 mb-2">
                  {phonePairingCode.slice(0, 3)} {phonePairingCode.slice(3)}
                </div>
                <div className="text-[11px] text-[#697586] leading-snug">
                  Ирээдүйн холболтын хаяг:
                  <div className="font-mono text-[#1E3A5F] break-all mt-0.5">
                    Одоогоор байхгүй
                  </div>
                </div>
              </div>
            </div>

            {phonePairingNote && (
              <div className="bg-[#FCF7EC] border border-[#EBD8AD] text-[#9C6B16] rounded-[4px] px-3 py-2 text-xs leading-snug">
                {phonePairingNote}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={generatePairingCode}
                className="py-1.5 px-3 rounded-[4px] border border-[#E1E6EC] bg-white hover:bg-[#F5F7FA] text-[#1E3A5F] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                QR код шинэчлэх
              </button>
              <button
                type="button"
                onClick={() =>
                  setPhonePairingNote(
                    'Утасны камерын холболт хараахан хөгжүүлэгдээгүй. Энэ нь зөвхөн UI жишээ.'
                  )
                }
                className="flex-1 py-1.5 px-3 rounded-[4px] bg-[#2563EB] hover:bg-[#1E3A5F] text-white text-xs font-semibold cursor-pointer"
              >
                Төлөв шалгах
              </button>
              <button
                type="button"
                onClick={() => setOpenPhoneDialog(false)}
                className="py-1.5 px-3 rounded-[4px] border border-[#E1E6EC] bg-white hover:bg-[#F5F7FA] text-[#202B38] text-xs font-semibold cursor-pointer"
              >
                Цонх хаах
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
