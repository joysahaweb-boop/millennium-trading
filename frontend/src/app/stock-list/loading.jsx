import PostsGridSkeleton from '../../components/common/PostsGridSkeleton';

export default function StockListLoading() {
  return <main className="mx-auto min-h-[60vh] w-full max-w-[1180px] px-4 pb-[72px] pt-[46px]"><div className="mb-12 h-[150px] animate-pulse rounded border border-white/10 bg-[#1a1a1a] lg:h-[320px]" /><div className="mb-12 h-[110px] animate-pulse rounded border border-white/10 bg-[#111]" /><PostsGridSkeleton /></main>;
}