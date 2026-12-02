import PostsGridSkeleton from "../components/common/PostsGridSkeleton";

export default function HomeLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading posts"
      className="bg-black px-4 py-8 sm:px-8"
    >
      <div className="mx-auto max-w-[1180px]">
        <div className="mb-10 aspect-[2.1/1] min-h-56 animate-pulse rounded bg-gradient-to-r from-[#151515] via-[#292929] to-[#151515] bg-[length:200%_100%] motion-reduce:animate-none" />
        <div className="mx-auto mb-8 h-9 w-64 animate-pulse rounded bg-[#333] motion-reduce:animate-none" />
        <PostsGridSkeleton count={6} />
      </div>
    </div>
  );
}
