"use client";

import { useEffect, useState } from "react";


export default function ThemeToggle() {
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const currentTheme = document.documentElement.getAttribute("data-theme") || "light";
    setTheme(currentTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);
  };

  return (
    <button onClick={toggleTheme} className="px-3 py-1.5 rounded-full flex items-center gap-2 text-sm font-medium transition-colors hover:bg-gray-100 border border-border bg-surface text-text cursor-pointer" aria-label="Toggle Theme">
      {theme === "light" ? "🌙 Dark" : "☀️ Light"}
    </button>
  );
}
