import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import lemurPhoto from "@/imports/778755666_1384788257181863_6437822985210837126_n.jpg";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handle = (e: React.FormEvent) => {
    e.preventDefault();
    if (email && password.length >= 6) {
      localStorage.setItem("lemu_user", JSON.stringify({ email }));
      navigate("/dashboard");
    }
  };

  return (
    <div className="min-h-screen grid-bg flex flex-col items-center justify-center px-4 py-16">
      {/* Top logo */}
      <Link to="/" className="flex items-center gap-2.5 mb-12">
        <div className="w-10 h-10 rounded-xl overflow-hidden border-2 border-[#1A1A1A]">
          <img src={lemurPhoto} alt="Lemu" className="w-full h-full object-cover" />
        </div>
        <span className="font-black text-xl text-[#1A1A1A]">LEMU</span>
      </Link>

      <form
        onSubmit={handle}
        className="bg-[#FAFAF8] border-2 border-[#1A1A1A] rounded-2xl card-shadow w-full max-w-md p-8"
      >
        <h1 className="text-3xl font-black text-[#1A1A1A] mb-1">Log in</h1>
        <p className="text-sm text-[#777] mb-8">Good to see you again.</p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#1A1A1A] mb-1.5">Email</label>
            <input
              type="email" required
              value={email} onChange={e => setEmail(e.target.value)}
              className="w-full bg-white border-2 border-[#E5DDD0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#1A1A1A] transition-colors"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#1A1A1A] mb-1.5">Password</label>
            <input
              type="password" required minLength={6}
              value={password} onChange={e => setPassword(e.target.value)}
              className="w-full bg-white border-2 border-[#E5DDD0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#1A1A1A] transition-colors"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-[#1A1A1A] text-white text-sm font-bold py-4 rounded-xl hover:bg-[#333] transition-colors mt-2"
          >
            Log in
          </button>
        </div>

        <p className="text-center text-sm text-[#777] mt-7">
          No account?{" "}
          <Link to="/signup" className="text-[#1A1A1A] font-bold underline underline-offset-2 hover:opacity-60">
            Sign up free
          </Link>
        </p>
      </form>
    </div>
  );
}
