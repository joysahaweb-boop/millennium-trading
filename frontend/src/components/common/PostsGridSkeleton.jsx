'use client';

export default function PostsGridSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading posts" aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="overflow-hidden rounded border border-[#333] bg-[#202020]">
          <div className="aspect-[1.58/1] animate-pulse bg-gradient-to-r from-[#222] via-[#383838] to-[#222] bg-[length:200%_100%]" />
          <div className="space-y-4 p-5">
            <div className="h-5 w-4/5 animate-pulse rounded bg-[#3a3a3a]" />
            <div className="h-4 w-full animate-pulse rounded bg-[#333]" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-[#333]" />
          </div>
        </div>
      ))}
      <span className="sr-only">Loading equipment posts…</span>
    </div>
  );
}