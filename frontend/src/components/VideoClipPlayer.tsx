import React from 'react';
import { Pause, Play, RotateCcw, VideoOff } from 'lucide-react';
import { AlertItem, VideoClipItem } from '../data/mockData';

interface VideoClipPlayerProps {
  alert: AlertItem;
  videoClip?: VideoClipItem;
  scrubSec: number;
  playing: boolean;
  compact?: boolean;
  onTogglePlay?: () => void;
  onReset?: () => void;
  onScrubChange?: (sec: number) => void;
}

export const VideoClipPlayer: React.FC<VideoClipPlayerProps> = ({
  alert,
  videoClip,
  scrubSec,
  playing,
  compact = false,
  onTogglePlay,
  onReset,
  onScrubChange,
}) => {
  const camLabel = `${alert.camera_id} — ${alert.camera_location}`;

  if (!videoClip || videoClip.source_type === 'unavailable') {
    return (
      <div className="bg-white border border-[#E1E6EC] rounded-[4px] overflow-hidden">
        <div className="bg-[#23466A] text-white px-3 py-1.5 text-xs font-semibold flex justify-between">
          <span>{camLabel}</span>
          <span>БИЧЛЭГ ОЛДСОНГҮЙ</span>
        </div>
        <div
          className={`bg-[#F1F4F8] flex flex-col justify-between p-3 text-center ${
            compact ? 'min-h-[165px]' : 'min-h-[240px]'
          }`}
        >
          <div className="flex justify-between font-mono text-[11px] text-[#23466A]">
            <span>{alert.alert_id}</span>
            <span>{alert.timestamp}</span>
          </div>
          <div className="py-3">
            <VideoOff className="w-6 h-6 text-[#697586] mx-auto mb-1.5" />
            <div className="text-xs font-bold text-[#23466A]">БИЧЛЭГИЙН ЭХ ҮҮСВЭР БАЙХГҮЙ</div>
            <div className="text-[11px] text-[#697586] mt-1">
              {videoClip?.clip_window || 'Тухайн хугацааны камерын клип холбогдоогүй байна.'}
            </div>
          </div>
          <div className="flex justify-between font-mono text-[10px] text-[#697586]">
            <span>Зохиомол бичлэг үүсгэхгүй</span>
            <span>{alert.camera_id}</span>
          </div>
        </div>
      </div>
    );
  }

  if (videoClip.source_type === 'cctv_clip' && videoClip.video_url) {
    return (
      <div className="bg-white border border-[#E1E6EC] rounded-[4px] overflow-hidden">
        <div className="bg-[#23466A] text-white px-3 py-1.5 text-xs font-semibold flex justify-between">
          <span>{camLabel} • CCTV БИЧЛЭГ</span>
          <span className="font-mono text-[11px]">{videoClip.clip_window}</span>
        </div>
        <video
          src={videoClip.video_url}
          controls
          className="w-full aspect-video bg-black"
        />
      </div>
    );
  }

  const dur = videoClip.duration_seconds || 13.0;
  const pct = Math.max(0, Math.min(100, Math.round((scrubSec / dur) * 100)));
  const eventPct = Math.max(5, Math.min(95, Math.round((videoClip.event_offset_sec / dur) * 100)));
  const phase =
    scrubSec < videoClip.pre_seconds
      ? `Өмнөх агшин (-${Math.max(0, videoClip.pre_seconds - scrubSec).toFixed(1)}с)`
      : scrubSec <= videoClip.pre_seconds + 3.0
        ? 'Илрүүлэлтийн мөч'
        : `Дараах агшин (+${(scrubSec - videoClip.pre_seconds - 3.0).toFixed(1)}с)`;

  return (
    <div className="bg-white border border-[#E1E6EC] rounded-[4px] overflow-hidden">
      <div className="bg-[#23466A] text-white px-3 py-1.5 text-xs font-semibold flex justify-between items-center gap-2">
        <span className="flex items-center gap-2 truncate">
          <span>{camLabel}</span>
          <span className="px-1.5 py-0.5 rounded-[2px] bg-[#326DA8] text-[10px] font-bold">
            DEMO БИЧЛЭГ
          </span>
        </span>
        <span className="text-[11px] shrink-0">
          {playing ? '▶ ТОГЛУУЛЖ БАЙНА' : '⏸ ЗОГССОН'}
        </span>
      </div>

      <div
        className={`bg-[#E9EEF4] flex flex-col justify-between p-3 border-b border-[#E1E6EC] ${
          compact ? 'min-h-[175px]' : 'min-h-[245px]'
        }`}
      >
        <div className="flex justify-between font-mono text-[11px] text-[#23466A]">
          <span>
            {videoClip.clip_id} • {alert.alert_id}
          </span>
          <span>{alert.timestamp}</span>
        </div>

        <div className="text-center space-y-2 py-2">
          <div className="text-xs font-bold text-[#23466A]">
            DEMO БИЧЛЭГ — КАМЕРЫН КЛИП ({videoClip.clip_window})
          </div>
          <div className="text-xs text-[#202B38]">
            Үе шат: <strong>{phase}</strong> •{' '}
            <span className="font-mono">
              {scrubSec.toFixed(1)}с / {dur.toFixed(1)}с
            </span>
          </div>

          <div className="max-w-[340px] mx-auto pt-1">
            <div className="relative h-1.5 bg-[#D5DEE8] rounded-full overflow-hidden">
              <div className="h-full bg-[#326DA8]" style={{ width: `${pct}%` }} />
              <div
                className="absolute top-0 bottom-0 w-1 bg-[#C94C4C]"
                style={{ left: `${eventPct}%` }}
                title="Илэрсэн мөч"
              />
            </div>
            <div className="flex justify-between text-[10px] text-[#697586] mt-1">
              <span>-{videoClip.pre_seconds}с өмнө</span>
              <span className="text-[#C94C4C] font-bold">Илэрсэн мөч</span>
              <span>+{videoClip.post_seconds}с дараа</span>
            </div>
          </div>
        </div>

        <div className="flex justify-between font-mono text-[10px] text-[#697586]">
          <span>Бодит CCTV холбогдоогүй үеийн DEMO клип</span>
          <span>AI үнэлгээ: {Math.round(alert.ml_score * 100)}%</span>
        </div>
      </div>

      {onTogglePlay && onReset && onScrubChange && (
        <div className="p-2.5 bg-white flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            className="px-3 py-1 rounded-[3px] border border-[#E1E6EC] bg-white hover:bg-[#F5F7FA] text-xs font-semibold text-[#23466A] flex items-center gap-1 cursor-pointer"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Түр зогсоох' : 'Тоглуулах'}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="px-2.5 py-1 rounded-[3px] border border-[#E1E6EC] bg-white hover:bg-[#F5F7FA] text-xs font-semibold text-[#23466A] flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            -{videoClip.pre_seconds}с
          </button>
          <input
            type="range"
            min={0}
            max={dur}
            step={0.5}
            value={Math.min(scrubSec, dur)}
            onChange={(e) => onScrubChange(Number(e.target.value))}
            className="flex-1 accent-[#326DA8]"
          />
        </div>
      )}
    </div>
  );
};
