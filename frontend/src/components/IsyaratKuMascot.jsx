import React, { useState } from 'react';

const TARSI_POSES = {
  menyapa: { src: '/images/tarsi-flat-wave.png?v=4', label: 'Menyapa!' },
  berisyarat: { src: '/images/tarsi-flat-ily.png?v=4', label: 'Berisyarat!' },
  semangat: { src: '/images/tarsi-flat-cheer.png?v=4', label: 'Semangat!' },
  // Alias kompatibilitas dengan halaman lain
  wave: { src: '/images/tarsi-flat-wave.png?v=4', label: 'Menyapa!' },
  ily: { src: '/images/tarsi-flat-ily.png?v=4', label: 'Berisyarat!' },
  mantap: { src: '/images/tarsi-flat-ily.png?v=4', label: 'Berisyarat!' },
  speak: { src: '/images/tarsi-flat-cheer.png?v=4', label: 'Semangat!' },
  gembira: { src: '/images/tarsi-flat-wave.png?v=4', label: 'Menyapa!' },
};

const POSE_CYCLE = ['menyapa', 'berisyarat', 'semangat'];

/**
 * Maskot resmi IsyaratKu ("Si Tarsi") bergaya Lineless 2D Flat Vector
 * beresolusi tinggi dengan latar transparan, animasi melayang halus, dan klik ganti pose.
 */
export default function IsyaratKuMascot({
  className = 'h-32 w-32',
  variant = 'menyapa',
  animate = true,
  interactive = true,
}) {
  const initialKey = TARSI_POSES[variant] ? variant : 'menyapa';
  const [activeKey, setActiveKey] = useState(initialKey);

  const pose = TARSI_POSES[activeKey] || TARSI_POSES.menyapa;

  const handleCyclePose = () => {
    if (!interactive) return;
    const normalized =
      activeKey === 'wave' || activeKey === 'gembira'
        ? 'menyapa'
        : activeKey === 'ily' || activeKey === 'mantap'
        ? 'berisyarat'
        : activeKey === 'speak'
        ? 'semangat'
        : activeKey;
    const idx = POSE_CYCLE.indexOf(normalized);
    const nextKey = POSE_CYCLE[(idx + 1) % POSE_CYCLE.length];
    setActiveKey(nextKey);
  };

  return (
    <div
      onClick={handleCyclePose}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={(e) => {
        if (interactive && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          handleCyclePose();
        }
      }}
      title={interactive ? `Si Tarsi: ${pose.label} (klik untuk ganti pose)` : `Si Tarsi: ${pose.label}`}
      className={`group relative inline-flex select-none items-center justify-center ${
        interactive ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <img
        src={pose.src}
        alt={`Maskot Si Tarsi - ${pose.label}`}
        draggable={false}
        className={`h-full w-full object-contain transition-all duration-300 group-hover:-translate-y-1.5 group-hover:scale-105 group-active:scale-95 ${
          animate ? 'animate-float-slow' : ''
        }`}
      />
    </div>
  );
}
