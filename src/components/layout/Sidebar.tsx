"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import ThemeToggle from "./ThemeToggle";

const menuItems = [
  { href: "/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/parts", label: "Part Items", icon: "⚙️" },
  { href: "/requisitions", label: "Requisitions (เบิก)", icon: "📤" },
  { href: "/receives", label: "Receives (รับเข้า)", icon: "📥" },
  { href: "/returns", label: "Returns (คืน)", icon: "🔄" },
  { href: "/adjustments", label: "Adjustments (ปรับปรุง)", icon: "⚖️" },
  { href: "/vehicles", label: "Vehicles (รถ)", icon: "🚚" },
  { href: "/employees", label: "Employees", icon: "👥" },
  { href: "/roles", label: "Role Management", icon: "🔑" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  
  // Auto-hiding topbar state
  const [showMobileHeader, setShowMobileHeader] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  // Close sidebar on route change on mobile
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Handle scroll for auto-hiding topbar
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY && currentScrollY > 50) {
        setShowMobileHeader(false); // Scroll down -> hide
      } else {
        setShowMobileHeader(true);  // Scroll up -> show
      }
      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  const handleLogout = async () => {
    document.cookie = "auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    router.push("/login");
  };

  return (
    <>
      {/* Mobile Header (Auto-hiding) */}
      <div 
        className={`md:hidden flex items-center justify-end bg-surface border-b border-border px-4 h-[60px] fixed top-0 left-0 right-0 z-20 shadow-sm transition-transform duration-300 ${showMobileHeader ? "translate-y-0" : "-translate-y-full"}`}
      >
        <button 
          onClick={() => setIsOpen(true)} 
          className="p-2 rounded-md bg-transparent text-text hover:bg-black/5 transition-colors border-none cursor-pointer"
          aria-label="Open menu"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
        </button>
      </div>

      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 md:hidden" 
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Content (Slides from Right on Mobile, but stays on Left on Desktop) */}
      <aside className={`fixed inset-y-0 right-0 z-40 w-72 bg-surface border-l border-border flex flex-col h-[100dvh] transition-transform duration-300 md:static md:translate-x-0 md:w-64 md:border-l-0 md:border-r ${isOpen ? "translate-x-0 shadow-2xl" : "translate-x-full"}`}>
        <div className="h-16 flex items-center justify-between px-6 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📦</span>
            <span className="text-xl font-bold text-primary">TruckStock</span>
          </div>
          <button 
            onClick={() => setIsOpen(false)} 
            className="md:hidden p-1.5 rounded-md text-gray-500 hover:bg-gray-100 hover:text-text transition-colors border-none bg-transparent cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 flex flex-col gap-1">
          {menuItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors font-medium ${isActive ? "bg-primary/10 text-primary font-semibold" : "text-text-muted hover:bg-gray-50 hover:text-primary"}`}
              >
                <span className="text-lg">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer Area (Theme Toggle & User Profile) */}
        <div className="border-t border-border p-4 flex flex-col gap-4 shrink-0 bg-gray-50/30">
          <ThemeToggle />
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-primary-light text-primary-dark flex items-center justify-center font-bold shadow-sm">A</span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-text leading-tight">Admin</span>
                <span className="text-xs text-text-muted">System Admin</span>
              </div>
            </div>
            <button 
              className="p-2 text-danger hover:bg-red-50 rounded-md transition-colors border-none bg-transparent cursor-pointer" 
              onClick={handleLogout}
              aria-label="Logout"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
