import { File } from "lucide-react";
import { FaAndroid, FaApple, FaLinux, FaWindows } from "react-icons/fa6";
import type { DownloadPlatform } from "@/lib/downloads";

export function DownloadPlatformIcon({
  platform,
  className = "size-5",
}: {
  platform: DownloadPlatform;
  className?: string;
}) {
  switch (platform) {
    case "Windows":
      return <FaWindows className={className} aria-hidden="true" />;
    case "macOS":
      return <FaApple className={className} aria-hidden="true" />;
    case "Android":
      return <FaAndroid className={className} aria-hidden="true" />;
    case "Linux":
      return <FaLinux className={className} aria-hidden="true" />;
    default:
      return <File className={className} aria-hidden="true" />;
  }
}
