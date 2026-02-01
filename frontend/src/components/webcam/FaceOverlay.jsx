export function FaceOverlay({ faces }) {
  if (!faces?.length) return null;
  return (
    <div className="absolute inset-0 pointer-events-none flex flex-wrap">
      {faces.map((f, i) => (
        <div
          key={i}
          className="absolute border-2 rounded flex flex-col items-center justify-end pb-1"
          style={{
            left: f.x,
            top: f.y,
            width: f.width,
            height: f.height,
            borderColor:
              f.status === "marked"
                ? "#22c55e"
                : f.status === "recognizing"
                ? "#eab308"
                : "#ef4444",
          }}
        >
          <span className="text-xs font-bold text-white drop-shadow-md bg-black/60 px-1 rounded">
            {f.name || (f.status === "unknown" ? "Unknown" : "...")}
          </span>
          {f.status === "marked" && (
            <span className="text-[10px] text-green-300">Marked</span>
          )}
          {f.status === "already" && (
            <span className="text-[10px] text-amber-300">Already Marked</span>
          )}
        </div>
      ))}
    </div>
  );
}
