import React from 'react';
import { Maximize2 } from 'lucide-react';
import { CameraItem } from '../data/mockData';

interface CameraCardProps {
  camera: CameraItem;
  isSelected?: boolean;
  hasActiveAlert?: boolean;
  large?: boolean;
  nowDisplay: string;
  onOpenLarge?: (cameraId: string) => void;
}

export const CameraCard: React.FC<CameraCardProps> = ({
  camera,
  isSelected = false,
  hasActiveAlert = false,
  large = false,
  nowDisplay,
  onOpenLarge,
}) => {
  const isOnline = camera.status === 'Онлайн';

  const borderClass =
    hasActiveAlert && isOnline
      ? 'border-[1.5px] border-[#C94C4C]'
      : isSelected
        ? 'border-[1.5px] border-[#2563EB]'
        : 'border border-[#E1E6EC]';

  return (
    <div className={`bg-white rounded-[5px] overflow-hidden ${borderClass}`}>
      <div className="bg-[#1E3A5F] text-white px-2.5 py-1.5 flex items-center justify-between text-xs font-semibold">
        <span>{camera.name || `${camera.camera_id} — ${camera.location}`}</span>
        <span className={isOnline ? 'text-[#DFF6EA]' : 'text-[#FAD4D4]'}>● {camera.status}</span>
      </div>

      <div
        className={`aspect-video w-full flex flex-col justify-between p-2.5 border-b border-[#E1E6EC] ${
          isOnline ? 'bg-[#E9EEF4]' : 'bg-[#F1F4F8]'
        } ${large ? 'min-h-[280px]' : ''}`}
      >
        <div className="flex justify-between font-mono text-[11px] text-[#1E3A5F]">
          <span>{camera.camera_id}</span>
          <span>{nowDisplay}</span>
        </div>

        <div className="text-center px-2">
          <div className="text-xs font-bold tracking-wide text-[#1E3A5F]">
            {isOnline ? 'КАМЕРЫН ДҮРС (ДЕМО)' : 'КАМЕР ОФЛАЙН'}
          </div>
          <div className="text-[11px] text-[#697586] mt-0.5">
            {isOnline ? 'Хяналт идэвхтэй' : 'Камерын холболтыг шалгана уу.'}
          </div>
        </div>

        <div className="flex justify-between font-mono text-[11px] text-[#697586]">
          <span>{camera.location}</span>
          <span>{camera.resolution}</span>
        </div>
      </div>

      <div className="px-2.5 py-2 bg-white text-xs flex items-center justify-between gap-2">
        <span className="text-[#697586] text-[11px]">Төлөв:</span>
        {!isOnline ? (
          <span className="px-2 py-0.5 rounded-[4px] bg-[#F5F7FA] text-[#697586] border border-[#E1E6EC] text-[11px] font-semibold whitespace-nowrap">
            Холболтгүй
          </span>
        ) : hasActiveAlert ? (
          <span className="px-2 py-0.5 rounded-[4px] bg-[#FBF1F1] text-[#C94C4C] border border-[#EBCACA] text-[11px] font-semibold whitespace-nowrap">
            Анхааруулгатай
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-[4px] bg-[#EEF6F2] text-[#398263] border border-[#C4DFD2] text-[11px] font-semibold whitespace-nowrap">
            Хэвийн
          </span>
        )}
      </div>

      {onOpenLarge && (
        <div className="px-2.5 pb-2 bg-white">
          <button
            type="button"
            onClick={() => onOpenLarge(camera.camera_id)}
            className="w-full py-1 px-2.5 rounded-[4px] border border-[#E1E6EC] bg-white hover:bg-[#F5F7FA] text-[#1E3A5F] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
            Томруулах
          </button>
        </div>
      )}
    </div>
  );
};
