export function LogoMark({ compact }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2 text-slate-50">
      <div className="size-9 rounded-xl bg-gradient-to-br from-purple-500 to-cyan-400 shadow-lg glow flex items-center justify-center text-lg font-semibold">
        P
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="text-base font-semibold">Pulse</div>
          <div className="text-xs text-slate-400">Social Command Center</div>
        </div>
      )}
    </div>
  );
}
