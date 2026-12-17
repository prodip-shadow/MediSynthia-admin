import { useContext } from "react";
import { ThemeContext } from "../contexts/themeContext.js";

export const useTheme = () => useContext(ThemeContext);
