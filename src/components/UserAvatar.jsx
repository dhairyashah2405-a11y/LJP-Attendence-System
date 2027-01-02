import React, { useState, useEffect } from 'react';
import { Camera } from 'lucide-react';

const SIZE_MAP = {
  xs: { box: 'w-6 h-6 text-[10px]', icon: 'w-2.5 h-2.5' },
  sm: { box: 'w-8 h-8 text-xs', icon: 'w-3 h-3' },
  md: { box: 'w-10 h-10 text-sm font-semibold', icon: 'w-3.5 h-3.5' },
  lg: { box: 'w-14 h-14 text-base font-bold', icon: 'w-4 h-4' },
  xl: { box: 'w-20 h-20 text-xl font-bold', icon: 'w-5 h-5' },
  '2xl': { box: 'w-28 h-28 text-3xl font-extrabold', icon: 'w-7 h-7' }
};

// Deterministic pastel/vibrant gradient generator based on user name
const GRADIENTS = [
  'from-indigo-500 to-purple-600 text-white',
  'from-blue-500 to-indigo-600 text-white',
  'from-emerald-500 to-teal-600 text-white',
  'from-violet-500 to-fuchsia-600 text-white',
  'from-rose-500 to-pink-600 text-white',
  'from-amber-500 to-orange-600 text-white'
];

function getInitials(name) {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getGradient(name) {
  if (!name) return GRADIENTS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % GRADIENTS.length;
  return GRADIENTS[index];
}

export const UserAvatar = ({
  user,
  size = 'md',
  className = '',
  showEditOverlay = false,
  onEditClick,
  ring = true
}) => {
  const [imgError, setImgError] = useState(false);
  const avatarUrl = user?.avatar || user?.facePhoto;
  const name = user?.name || 'User';

  // Reset imgError if avatarUrl changes
  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  const sizeClasses = SIZE_MAP[size] || SIZE_MAP.md;
  const initials = getInitials(name);
  const gradientClass = getGradient(name);
  const ringClass = ring ? 'ring-2 ring-indigo-500/20 shadow-sm' : '';

  const hasValidImage = Boolean(avatarUrl && !imgError);

  return (
    <div className={`relative inline-block select-none shrink-0 group ${className}`}>
      <div
        className={`${sizeClasses.box} rounded-full overflow-hidden flex items-center justify-center border border-slate-200/80 ${ringClass}`}
      >
        {hasValidImage ? (
          <img
            src={avatarUrl}
            alt={name}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div
            className={`w-full h-full flex items-center justify-center bg-gradient-to-tr ${gradientClass} tracking-wider font-sans`}
          >
            {initials}
          </div>
        )}
      </div>

      {/* Optional Edit Badge / Camera Overlay */}
      {showEditOverlay && (
        <button
          type="button"
          onClick={onEditClick}
          aria-label="Change profile photo"
          title="Change profile photo"
          className="absolute -bottom-1 -right-1 bg-indigo-600 hover:bg-indigo-700 text-white p-1.5 rounded-full shadow-md border-2 border-white transition-all transform hover:scale-110 cursor-pointer"
        >
          <Camera className={sizeClasses.icon} />
        </button>
      )}
    </div>
  );
};

export default UserAvatar;
