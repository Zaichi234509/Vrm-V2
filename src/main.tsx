import React from "react";
import { createRoot } from "react-dom/client";
import { StoryExperience } from "./components/StoryExperience";
import "./styles/global.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <StoryExperience />
  </React.StrictMode>,
);
