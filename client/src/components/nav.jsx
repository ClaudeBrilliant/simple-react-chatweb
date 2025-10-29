import { Link, useLocation } from "react-router-dom";

export default function Navbar() {
  const { pathname } = useLocation();

  const navItems = [
    { path: "/", label: "Home" },
    { path: "/about", label: "About" },
    { path: "/services", label: "Services" },
    { path: "/chat", label: "Chat" },
  ];

  return (
    <nav className="bg-gradient-to-r from-orange-500 to-pink-500 text-white p-4 shadow-lg">
      <div className="max-w-6xl mx-auto flex justify-between items-center">
        <h1 className="text-xl font-bold">Realtime Chat</h1>
        <ul className="flex gap-6">
          {navItems.map(({ path, label }) => (
            <li key={path}>
              <Link
                to={path}
                className={`hover:underline ${
                  pathname === path ? "font-semibold underline" : ""
                }`}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
