import PostsGridSkeleton from '../../components/common/PostsGridSkeleton';

export default function SparePartsLoading() {
  return <main className="mx-auto min-h-[60vh] w-full max-w-[1180px] px-3.5 pb-[72px] pt-[46px] md:px-5"><div className="mb-12 h-12 w-72 animate-pulse rounded bg-[#333]" /><PostsGridSkeleton /></main>;
}