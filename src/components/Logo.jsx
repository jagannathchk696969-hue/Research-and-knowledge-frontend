import { Sparkles } from 'lucide-react';

export function Logo({ size = 'md', showTagline = false }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm shadow-blue-600/20`}
        aria-hidden="true"
      >
        <Sparkles className="h-5 w-5" />
      </div>
      <div className="flex flex-col leading-tight">
        <span className={`${textSize} font-bold tracking-tight text-slate-900`}>
          Research<span className="text-blue-600">X</span>{' '}
          <span className="text-violet-600 font-semibold">AI</span>
        </span>
        {showTagline && (
          <span className="text-[11px] font-medium text-slate-500">
            Autonomous Knowledge Intelligence
          </span>
        )}
      </div>
    </div>
  );
}

