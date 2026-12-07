import React from 'react';
import { ReviewStatus, RiskLevel } from '../data/mockData';

export const RiskBadge: React.FC<{ risk: RiskLevel }> = ({ risk }) => {
  const styles =
    risk === 'Өндөр'
      ? 'bg-[#FBF1F1] text-[#C94C4C] border-[#EBCACA]'
      : risk === 'Дунд'
        ? 'bg-[#FCF7EC] text-[#9C6B16] border-[#EBD8AD]'
        : 'bg-[#EFF4FA] text-[#326DA8] border-[#C9DAEC]';

  const label =
    risk === 'Өндөр' ? 'Өндөр эрсдэл' : risk === 'Дунд' ? 'Дунд эрсдэл' : 'Бага эрсдэл';

  return (
    <span className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded-[3px] border whitespace-nowrap ${styles}`}>
      {label}
    </span>
  );
};

export const StatusBadge: React.FC<{ status: ReviewStatus }> = ({ status }) => {
  const styles =
    status === 'Баталгаажсан'
      ? 'bg-[#EEF6F2] text-[#398263] border-[#C4DFD2]'
      : status === 'Шалгах шаардлагатай'
        ? 'bg-[#FCF7EC] text-[#9C6B16] border-[#EBD8AD]'
        : 'bg-[#F5F7FA] text-[#697586] border-[#E1E6EC]';

  return (
    <span className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded-[3px] border whitespace-nowrap ${styles}`}>
      {status}
    </span>
  );
};
