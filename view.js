import { validateContent } from "./model.js";

export const byId = (id) => document.getElementById(id);
export const preview = new URLSearchParams(window.location.search).has("preview") && window.parent !== window;

export function pageHref(href) {
  if (!preview) return href;
  const url = new URL(href, window.location.href);
  url.searchParams.set("preview", "1");
  return url.href;
}

export function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function logoImage(logo, className) {
  const image = node("img", className);
  image.src = "./assets/" + logo + ".png";
  image.alt = "";
  return image;
}

export function connectContent(render, schoolId = "") {
  const source = schoolId ? "./content.json?" + new URLSearchParams({ school: schoolId }) : "./content.json";
  const status = byId("load-status");
  let signature = "";
  let receivedPreview = false;
  let loading = false;

  async function refresh() {
    if (loading || receivedPreview) return;
    loading = true;
    try {
      const response = await fetch(source, { cache: "no-store" });
      if (!response.ok) throw new Error("콘텐츠를 불러오지 못했습니다.");
      const data = validateContent(await response.json());
      const nextSignature = JSON.stringify(data);
      if (!receivedPreview && nextSignature !== signature) {
        render(data);
        signature = nextSignature;
      }
      status.hidden = true;
    } catch {
      if (!signature && !receivedPreview) {
        status.textContent = "행사 정보를 불러오지 못했습니다. 페이지를 새로고침해주세요.";
        status.hidden = false;
      }
    } finally {
      loading = false;
    }
  }

  if (preview) {
    window.addEventListener("message", (event) => {
      if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== "symposium-preview") return;
      receivedPreview = true;
      render(event.data.content);
      status.hidden = true;
    });
    window.parent.postMessage({ type: "symposium-preview-ready", schoolId }, location.origin);
  } else if (document.querySelector('meta[name="symposium-host"]')?.content === "live") {
    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel("symposium-content");
      channel.addEventListener("message", refresh);
    }
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) refresh();
    });
  }

  refresh();
}
