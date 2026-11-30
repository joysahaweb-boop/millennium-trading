import PostsGridSkeleton from '../../../components/common/PostsGridSkeleton';

export default function CategoryLoading() {
  return <main className="site-container min-h-[60vh] py-14 md:py-20"><div className="mb-5 h-4 w-48 animate-pulse rounded bg-[#333]" /><div className="mb-10 h-12 w-72 animate-pulse rounded bg-[#333]" /><PostsGridSkeleton /></main>;
}