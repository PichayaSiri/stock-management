"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import ThemeToggle from "./ThemeToggle";

const menuItems = [
  { id: "dashboard", href: "/dashboard", label: "แดชบอร์ด", icon: "dashboard" },
  { id: "parts", href: "/parts", label: "รายการอะไหล่", icon: "build" },
  { id: "requisitions", href: "/requisitions", label: "รายการเบิก", icon: "outbox" },
  { id: "receives", href: "/receives", label: "รับเข้า", icon: "inbox" },
  { id: "returns", href: "/returns", label: "คืนของ", icon: "keyboard_return" },
  { id: "adjustments", href: "/adjustments", label: "ปรับปรุงสต็อก", icon: "tune" },
  { id: "vehicles", href: "/vehicles", label: "จัดการรถ", icon: "local_shipping" },
  { id: "employees", href: "/employees", label: "พนักงาน", icon: "group" },
  { id: "roles", href: "/roles", label: "จัดการสิทธิ์", icon: "key" },
];

interface UserPermissions {
  [key: string]: { read?: boolean; write?: boolean; delete?: boolean };
}

interface CurrentUser {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  role: string;
  permissions: UserPermissions;
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [permissions, setPermissions] = useState<UserPermissions>({});
  const [user, setUser] = useState<CurrentUser | null>(null);
  
  // Auto-hiding topbar state
  const [showMobileHeader, setShowMobileHeader] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    // Fetch current user and permissions
    const fetchUser = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setPermissions(data.user?.permissions || {});
        }
      } catch (e) {
        console.error("Failed to fetch user permissions");
      }
    };
    fetchUser();
  }, []);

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
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
    } catch (e) {
      console.error("Logout failed", e);
    }
  };

  return (
    <>
      {/* Mobile Header (Auto-hiding) */}
      <div 
        className={`md:hidden flex items-center justify-end bg-surface border-b border-border px-4 h-[60px] fixed top-0 left-0 right-0 z-20 shadow-sm transition-transform duration-300 ${showMobileHeader ? "translate-y-0" : "-translate-y-full"}`}
      >
        <button 
          onClick={() => setIsOpen(true)} 
          className="p-2 rounded-md bg-transparent text-text hover:bg-black/5 transition-colors border-none cursor-pointer flex items-center justify-center"
          aria-label="Open menu"
        >
          <span className="material-symbols-outlined">menu</span>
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
            <span className="text-2xl material-symbols-outlined text-primary">inventory_2</span>
            <span className="text-xl font-bold text-primary">TruckStock</span>
          </div>
          <button 
            onClick={() => setIsOpen(false)} 
            className="md:hidden p-1.5 rounded-md text-gray-500 hover:bg-gray-100 hover:text-text transition-colors border-none bg-transparent cursor-pointer flex items-center justify-center"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 flex flex-col gap-1">
          {menuItems.map((item) => {
            // Check if user has read permission for this menu (or if they are admin with no specific rules? Let's just check read)
            const hasAccess = permissions[item.id]?.read === true;
            if (!hasAccess && user?.role !== "admin") return null; // Always allow admin or if explicitly permitted

            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors font-medium ${isActive ? "bg-primary/10 text-primary font-semibold" : "text-text-muted hover:bg-gray-50 hover:text-primary"}`}
              >
                <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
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
              <span className="w-9 h-9 rounded-full bg-primary-light text-primary-dark flex items-center justify-center font-bold shadow-sm">
                {user?.firstName?.charAt(0) || "U"}
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-text leading-tight">{user ? `${user.firstName} ${user.lastName}` : "Loading..."}</span>
                <span className="text-xs text-text-muted">{user?.role || "ผู้ใช้งาน"}</span>
              </div>
            </div>
            <button 
              className="p-2 text-danger hover:bg-red-50 rounded-md transition-colors border-none bg-transparent cursor-pointer flex items-center justify-center" 
              onClick={handleLogout}
              aria-label="Logout"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
