import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-screen grid-bg flex flex-col items-center justify-center px-6 text-center">
      <div className="hand text-[8rem] text-[#1A1A1A] leading-none mb-4">404</div>
      <h1 className="text-2xl font-black text-[#1A1A1A] mb-3">Nothing here.</h1>
      <p className="text-[#777] text-sm mb-8 max-w-xs">
        This page doesn't exist yet. Maybe it's coming soon.
      </p>
      <Link
        to="/"
        className="bg-[#1A1A1A] text-white text-sm font-bold px-7 py-3.5 rounded-full hover:bg-[#333] transition-colors"
      >
        Back to home
      </Link>
    </div>
  );
}
