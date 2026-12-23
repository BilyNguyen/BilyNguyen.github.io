import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Api } from "./api/client";
import { loadConfig } from "./config";
import { App } from "./ui/App";
import { restoreRoute } from "./ui/Login";
import "./style.css";

const root = createRoot(document.getElementById("root")!);

async function start() {
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    // Không chờ: ứng dụng vẫn chạy được khi trình duyệt không cho cài service worker.
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(console.warn);
  }
  try {
    const config = await loadConfig();
    if (!config) {
      root.render(<Message title="PVTK Voice chưa mở" text="Máy chủ chưa được cấu hình nên chưa đăng nhập được." />);
      return;
    }
    restoreRoute();
    root.render(
      <StrictMode>
        <App api={new Api(config)} />
      </StrictMode>,
    );
  } catch (error) {
    root.render(<Message title="Không mở được PVTK Voice" text={(error as Error).message} />);
  }
}

function Message({ title, text }: { title: string; text: string }) {
  return (
    <main className="center">
      <h1>{title}</h1>
      <p>{text}</p>
      <button onClick={() => location.reload()}>Tải lại</button>
    </main>
  );
}

void start();
