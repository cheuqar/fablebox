declare global {
  interface Window {
    AndroidBridge?: {
      playVideo: (streamUrl: string, title: string, youtubeId: string) => void;
      playVideoHd?: (
        streamUrl: string,
        audioUrl: string,
        title: string,
        youtubeId: string
      ) => void;
      openServerSettings?: () => void;
      isTvShell?: () => boolean;
    };
    onNativeVideoEnded?: (
      youtubeId: string,
      watchedSec: number,
      completed: boolean
    ) => void;
  }
}

export function isRunningInAndroidTvShell(): boolean {
  return typeof window !== "undefined" && Boolean(window.AndroidBridge?.playVideo);
}

export function playInAndroidExoPlayer(
  streamUrl: string,
  title: string,
  youtubeId: string,
  audioUrl?: string | null
): boolean {
  if (typeof window === "undefined" || !window.AndroidBridge) {
    return false;
  }
  if (window.AndroidBridge.playVideoHd) {
    window.AndroidBridge.playVideoHd(streamUrl, audioUrl || "", title, youtubeId);
    return true;
  }
  if (window.AndroidBridge.playVideo) {
    window.AndroidBridge.playVideo(streamUrl, title, youtubeId);
    return true;
  }
  return false;
}

export function openNativeServerSettings(): boolean {
  if (typeof window !== "undefined" && window.AndroidBridge?.openServerSettings) {
    window.AndroidBridge.openServerSettings();
    return true;
  }
  return false;
}
