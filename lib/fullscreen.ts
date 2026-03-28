/** Cross-browser fullscreen helpers (Safari / Firefox). */

export function getFullscreenElement(): Element | null {
  const d = document as Document & {
    webkitFullscreenElement?: Element | null;
    mozFullScreenElement?: Element | null;
  };
  return (
    document.fullscreenElement ??
    d.webkitFullscreenElement ??
    d.mozFullScreenElement ??
    null
  );
}

export function requestFullscreen(el: HTMLElement): Promise<void> {
  const e = el as HTMLElement & {
    webkitRequestFullscreen?: () => void;
    mozRequestFullScreen?: () => void;
  };
  if (typeof e.requestFullscreen === "function") {
    return e.requestFullscreen();
  }
  if (typeof e.webkitRequestFullscreen === "function") {
    e.webkitRequestFullscreen();
    return Promise.resolve();
  }
  if (typeof e.mozRequestFullScreen === "function") {
    e.mozRequestFullScreen();
    return Promise.resolve();
  }
  return Promise.reject(new Error("Fullscreen is not supported"));
}

export function exitFullscreen(): Promise<void> {
  const d = document as Document & {
    webkitExitFullscreen?: () => void;
    mozCancelFullScreen?: () => void;
  };
  if (typeof document.exitFullscreen === "function") {
    return document.exitFullscreen();
  }
  if (typeof d.webkitExitFullscreen === "function") {
    d.webkitExitFullscreen();
    return Promise.resolve();
  }
  if (typeof d.mozCancelFullScreen === "function") {
    d.mozCancelFullScreen();
    return Promise.resolve();
  }
  return Promise.reject(new Error("Fullscreen is not supported"));
}
