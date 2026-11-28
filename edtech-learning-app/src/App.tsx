import { createBrowserRouter, RouterProvider, Outlet, Navigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Landing from "@/pages/Landing";
import Learn from "@/pages/Learn";
import Geometry from "@/pages/Geometry";
import Login from "@/pages/auth/Login";
import Signup from "@/pages/auth/Signup";
import Dashboard from "@/pages/Dashboard";
import AxiomsExplainer from "@/pages/stage/AxiomsExplainer";
import BoxExplainer from "@/pages/stage/BoxExplainer";
import BoxProblem from "@/pages/stage/BoxProblem";
import BoxGame from "@/pages/stage/BoxGame";
import PyramidExplainer from "@/pages/stage/PyramidExplainer";
import PyramidProblem from "@/pages/stage/PyramidProblem";
import NotFound from "@/pages/NotFound";

/* Layout with sticky navbar for all main + stage pages */
function AppLayout() {
  return (
    <div className="min-h-screen bg-[#F2EFE9]">
      <Navbar />
      <Outlet />
    </div>
  );
}

/* Auth pages have their own minimal header (no navbar) */
function AuthLayout() {
  return <Outlet />;
}

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: "/",           element: <Landing /> },
      { path: "/learn",      element: <Learn /> },
      { path: "/geometry",   element: <Geometry /> },
      { path: "/dashboard",  element: <Dashboard /> },
      { path: "/stereometry/axioms/explainer",   element: <AxiomsExplainer /> },
      { path: "/stereometry/box/explainer",      element: <BoxExplainer /> },
      { path: "/stereometry/box/problem",        element: <BoxProblem /> },
      { path: "/stereometry/box/game",           element: <BoxGame /> },
      { path: "/stereometry/pyramid/explainer",  element: <PyramidExplainer /> },
      { path: "/stereometry/pyramid/problem",    element: <PyramidProblem /> },
      { path: "/stereometry/pyramid/game",       element: <Navigate to="/stereometry/box/game" replace /> },
    ],
  },
  {
    element: <AuthLayout />,
    children: [
      { path: "/login",  element: <Login /> },
      { path: "/signup", element: <Signup /> },
    ],
  },
  { path: "*", element: <NotFound /> },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
