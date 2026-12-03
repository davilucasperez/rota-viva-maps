interface SpeedLimitSignProps {
  limitKmh: number;
  isExceeded?: boolean;
  size?: 'sm' | 'md';
}

export function SpeedLimitSign({
  limitKmh,
  isExceeded = false,
  size = 'md',
}: SpeedLimitSignProps) {
  const dims =
    size === 'sm' ? 'w-11 h-11 border-[3px]' : 'w-12 h-12 border-[3.5px]';
  const numSize = size === 'sm' ? 'text-[15px]' : 'text-[17px]';

  return (
    <div
      title={`Limite de velocidade: ${limitKmh} km/h`}
      aria-label={`Limite de velocidade: ${limitKmh} quilômetros por hora`}
      className={`${dims} rounded-full bg-white border-red-600 flex flex-col items-center justify-center shrink-0 shadow-md select-none transition-transform ${
        isExceeded ? 'ring-2 ring-red-500/80 scale-105' : ''
      }`}
    >
      <span
        className={`${numSize} font-extrabold font-mono-tabular text-slate-900 leading-none tracking-tight`}
      >
        {limitKmh}
      </span>
      <span className="text-[7px] font-bold uppercase text-slate-700 leading-none mt-0.5">
        km/h
      </span>
    </div>
  );
}
