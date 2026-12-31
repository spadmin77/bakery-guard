import { BusinessLogo } from "./components/BusinessLogo";
import { startBranding, useBusinessName } from "./lib/branding";
import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import "./index.css";
import "./design.css";

document.title = import.meta.env.VITE_BUSINESS_NAME;
startBranding();

function Startup() {
  const [visible, setVisible] = React.useState(true);
  const name = useBusinessName();
  React.useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 850);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      <App />
      {visible && (
        <div className="startup" role="status">
          <BusinessLogo />
          <strong>{name}</strong>
        </div>
      )}
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <Startup />
  </React.StrictMode>,
);
