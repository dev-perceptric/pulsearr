// @ts-ignore
import React from "react";
import * as ReactDOM from "react-dom/client";
import App from "./App";
import { BrowserRouter } from "react-router-dom";
import "vite/modulepreload-polyfill";
import "./index.css";
import "./custom.less";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ConfigProvider } from "antd";
import enUS from "antd/lib/locale/en_US";
import { G2 } from "@ant-design/plots";
import { chartColors } from "./styles/chartColors";

// Charts use the built-in dark theme on a see-through background, so they
// sit on PulseARR cards without a separate black box.
G2.registerTheme("dark", {
  ...G2.getTheme("dark"),
  background: "transparent",
  colors10: chartColors,
  defaultColor: chartColors[0],
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true,
      refetchOnReconnect: false,
      retry: false,
      staleTime: 5 * 60 * 1000,
    },
  },
});

const root = ReactDOM.createRoot(
  document.getElementById("root") as HTMLElement
);
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <ConfigProvider locale={enUS}>
          <App />
        </ConfigProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </React.StrictMode>
);
