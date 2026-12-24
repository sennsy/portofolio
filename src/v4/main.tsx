import React from "react";
import { createRoot } from "react-dom/client";
import "./v4-kage.css";
import { V4KageApp } from "./V4KageApp";

const rootElement = document.getElementById("v4-kage-root");
if (rootElement) {
  createRoot(rootElement).render(
    <React.StrictMode>
      <V4KageApp />
    </React.StrictMode>,
  );
}
