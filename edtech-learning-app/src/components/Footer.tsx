import { Link } from "react-router-dom";
import lemurPhoto from "@/imports/778755666_1384788257181863_6437822985210837126_n.jpg";

export default function Footer() {
  return (
    <footer className="bg-[#F2EFE9] border-t-2 border-[#1A1A1A] py-14">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row items-start justify-between gap-10">
          <div className="max-w-xs">
            <Link to="/" className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-xl overflow-hidden border-2 border-[#1A1A1A]">
                <img src={lemurPhoto} alt="Lemu" className="w-full h-full object-cover" />
              </div>
              <span className="font-black text-lg text-[#1A1A1A]">LEMU</span>
            </Link>
            <p className="text-sm text-[#777] leading-relaxed">
              Maths you can look at. Built for students who need to see it before they believe it.
            </p>
          </div>

          <div className="flex gap-14">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-[#999] mb-4">Learn</p>
              <ul className="space-y-2.5">
                <li><Link to="/learn"    className="text-sm font-medium text-[#1A1A1A] hover:opacity-60 transition-opacity">Subjects</Link></li>
                <li><Link to="/geometry" className="text-sm font-medium text-[#1A1A1A] hover:opacity-60 transition-opacity">Geometry</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-[#999] mb-4">Account</p>
              <ul className="space-y-2.5">
                <li><Link to="/login"   className="text-sm font-medium text-[#1A1A1A] hover:opacity-60 transition-opacity">Log in</Link></li>
                <li><Link to="/signup"  className="text-sm font-medium text-[#1A1A1A] hover:opacity-60 transition-opacity">Sign up</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#1A1A1A]/10 text-center">
          <p className="text-[11px] font-mono text-[#999]">© 2026 LEMU — interactive mathematics</p>
        </div>
      </div>
    </footer>
  );
}
