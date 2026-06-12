export default function InterviewSkeleton() {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6 animate-pulse">
      <div className="max-w-2xl w-full space-y-8">
        {/* Header skeleton */}
        <div className="text-center space-y-4">
          <div className="mx-auto w-20 h-20 rounded-full bg-zinc-800" />
          <div className="mx-auto h-8 w-64 rounded-xl bg-zinc-800" />
          <div className="mx-auto h-4 w-48 rounded-lg bg-zinc-900" />
        </div>

        {/* Card skeleton */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 space-y-6">
          <div className="space-y-3">
            <div className="h-3 w-24 rounded bg-zinc-800" />
            <div className="h-6 w-56 rounded-lg bg-zinc-800" />
          </div>
          <div className="space-y-3">
            <div className="h-3 w-24 rounded bg-zinc-800" />
            <div className="h-6 w-40 rounded-lg bg-zinc-800" />
          </div>
          <div className="h-px bg-zinc-800" />
          <div className="space-y-2">
            <div className="h-4 w-full rounded bg-zinc-900" />
            <div className="h-4 w-5/6 rounded bg-zinc-900" />
            <div className="h-4 w-4/6 rounded bg-zinc-900" />
          </div>
          <div className="mx-auto h-14 w-48 rounded-2xl bg-zinc-800" />
        </div>
      </div>
    </div>
  );
}
