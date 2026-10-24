import React from 'react';
import { useTheme } from "../context/ThemeContext";
import { Link } from "react-router-dom";

export default function Footer({ className = "" }) {
  const { isDarkMode } = useTheme();

  return (
    <footer className={`border-t py-6 px-4 sm:py-4 sm:px-8 text-center transition-colors duration-300 ${isDarkMode ? "bg-[#020617] border-slate-800" : "bg-white border-gray-200"} ${className}`}>
      <div className="max-w-7xl mx-auto space-y-1 sm:space-y-2">
        <p className={`text-sm sm:text-sm md:text-base font-medium ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
          &copy; {new Date().getFullYear()} Madhav Institute of Technology & Science - CampusAuth Platform
        </p>

        <p className={`text-sm sm:text-xs md:text-sm ${isDarkMode ? "text-gray-500" : "text-gray-600"}`}>
          Developed by <span className="font-bold text-indigo-500">Harsh Manmode (IT)</span> under <span className="font-bold text-indigo-500">Software Development Club</span>
        </p>

        <div className="flex items-center justify-center gap-2 sm:gap-3 mt-1 sm:mt-2">
          <span className={`text-xs sm:text-xs ${isDarkMode ? "text-gray-600" : "text-gray-500"}`}>
            Powered by
          </span>
          <img
            src="/assets/images/mits-logo.png"
            alt="MITS Logo"
            className="h-6 sm:h-7 w-auto object-contain opacity-90 hover:opacity-100 transition-all"
          />
          <span className={`text-xs sm:text-xs ${isDarkMode ? "text-gray-600" : "text-gray-500"}`}>
            &
          </span>
          <img
            src="/assets/images/sdc.png"
            alt="SDC Club Logo"
            className="h-6 sm:h-7 w-auto object-contain opacity-90 hover:opacity-100 transition-all"
          />
        </div>
      </div>
    </footer>
  );
}
