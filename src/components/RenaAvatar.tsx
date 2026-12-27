import {useState} from 'react';

interface RenaAvatarProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<RenaAvatarProps['size']>, string> = {
  sm: 'w-7 h-7 text-xs',
  md: 'w-8 h-8 text-sm',
  lg: 'w-16 h-16 text-xl',
};

export function RenaAvatar({size = 'md', className = ''}: RenaAvatarProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`relative shrink-0 rounded-full overflow-hidden border border-black/10 dark:border-white/15 bg-[#f4f4f4] dark:bg-[#2f2f2f] select-none flex items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
    >
      {!imgError ? (
        <img
          src={`${import.meta.env.BASE_URL}assets/aistudio/image_13721ac7.png`}
          alt="RenaGPT profil fotoğrafı"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-center rounded-full"
        />
      ) : (
        <span className="font-semibold text-[#0d0d0d] dark:text-[#ececec]">R</span>
      )}
    </div>
  );
}
