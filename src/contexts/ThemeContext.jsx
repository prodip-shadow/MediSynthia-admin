// src/contexts/ThemeContext.jsx
import React, { useState, useEffect } from "react";
import { ThemeContext } from "./themeContext.js";

export const ThemeProvider = ({ children }) => {
  const [isDayMode, setIsDayMode] = useState(true);

  useEffect(() => {
    const savedTheme = localStorage.getItem("isDayMode");
    if (savedTheme !== null) setIsDayMode(savedTheme === "true");
  }, []);

  useEffect(() => {
    localStorage.setItem("isDayMode", isDayMode);
    document.documentElement.classList.toggle("dark", !isDayMode);
  }, [isDayMode]);

  const toggleTheme = () => setIsDayMode(prev => !prev);

  return (
    <ThemeContext.Provider value={{ isDayMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
