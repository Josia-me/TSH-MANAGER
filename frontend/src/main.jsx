import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { LanguageProvider } from "./context/LanguageContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <App />
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 3000,
                style: {
                  background: "#0f172a",
                  color: "#ffffff",
                  borderRadius: "0.75rem",
                  padding: "12px 16px",
                  fontSize: "13px",
                  fontWeight: 600,
                  boxShadow: "0 10px 30px -4px rgba(15, 23, 42, 0.35)",
                  border: "1px solid rgba(255,255,255,0.1)",
                },
                success: {
                  iconTheme: { primary: "#92a8d3", secondary: "#0f172a" },
                  style: { borderLeft: "4px solid #92a8d3" },
                },
                error: {
                  iconTheme: { primary: "#ef4444", secondary: "#ffffff" },
                  style: { borderLeft: "4px solid #ef4444" },
                },
              }}
            />
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);