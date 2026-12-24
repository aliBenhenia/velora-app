import { MessageCircleHeart } from "lucide-react";

interface ChatEmptyStateProps {
  isMobile?: boolean;
  sidebarOpen?: boolean;
  onOpenSidebar?: () => void;
}

export const ChatEmptyState: React.FC<ChatEmptyStateProps> = () => (
  <div className="flex-1 flex flex-col items-center justify-center text-white p-8 text-center">
    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/10 border border-white/10 flex items-center justify-center mb-6">
      <MessageCircleHeart className="w-11 h-11 text-purple-300" />
    </div>
    <h3 className="text-2xl font-bold mb-2">Your conversations</h3>
    <p className="text-white/60 max-w-sm">
      Pick a chat on the left. Send a message, a voice note, or call them, with or without video.
    </p>
  </div>
);
