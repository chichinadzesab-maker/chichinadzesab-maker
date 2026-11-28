import { Link, useNavigate } from "react-router-dom";
import lemurPhoto from "@/imports/778755666_1384788257181863_6437822985210837126_n.jpg";

export default function Navbar() {
  const navigate = useNavigate();

  return (
    <nav className="sticky top-0 z-50 bg-[#F2EFE9] border-b-2 border-[#1A1A1A]">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo: photo + wordmark */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl overflow-hidden border-2 border-[#1A1A1A] shrink-0">
            <img
              src={lemurPhoto}
              alt="Lemu mascot"
              className="w-full h-full object-cover"
            />
          </div>
          <span className="font-black text-xl tracking-tight text-[#1A1A1A] group-hover:opacity-75 transition-opacity">
            LEMU
          </span>
        </Link>

        {/* Center nav */}
        <div className="hidden md:flex items-center gap-1">
          <Link
            to="/learn"
            className="px-4 py-2 rounded-full text-sm font-medium text-[#1A1A1A] hover:bg-black/6 transition-colors"
          >
            Learn
          </Link>
          <Link
            to="/geometry"
            className="px-4 py-2 rounded-full text-sm font-medium text-[#1A1A1A] hover:bg-black/6 transition-colors"
          >
            Geometry
          </Link>
        </div>

        {/* Auth actions */}
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="text-sm font-medium text-[#1A1A1A] hover:opacity-60 transition-opacity hidden sm:block"
          >
            Log in
          </Link>
          <button
            onClick={() => navigate("/signup")}
            className="bg-[#F5A623] text-black text-sm font-bold px-5 py-2.5 rounded-full border-2 border-[#1A1A1A] card-shadow-sm hover:translate-y-0.5 hover:shadow-none transition-all active:translate-y-0.5"
          >
            Start learning
          </button>
        </div>
      </div>
    </nav>
  );
}
