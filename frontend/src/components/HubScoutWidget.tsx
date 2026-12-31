"use client";

import React, { useState, useEffect, useRef, FormEvent } from "react";
import { useDraggable } from "@/hooks/useDraggable";
import {
  SparklesIcon,
  XMarkIcon,
  PaperAirplaneIcon,
  ChatBubbleLeftRightIcon,
  ChevronDoubleUpIcon,
} from "@heroicons/react/24/outline";
import { toast } from "react-hot-toast";

// Simple markdown-to-plain-text converter for readable AI responses
// Preserves links as clickable format
const stripMarkdown = (text: string): string => {
  return text
    // Remove markdown headers but keep the text
    .replace(/^#{1,6}\s+/gm, '')
    // Remove bold formatting but keep text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    // Remove italic formatting but keep text
    .replace(/\*(.*?)\*/g, '$1')
    // Remove code blocks
    .replace(/```[\s\S]*?```/g, '')
    // Remove inline code backticks but keep text
    .replace(/`([^`]+)`/g, '$1')
    // Convert markdown links to plain text clickable format: "View Listing (URL)"
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    // Remove horizontal rules
    .replace(/^[-*_]{3,}$/gm, '')
    // Convert bullet points to plain text with dash
    .replace(/^\s*[-*+]\s+/gm, '• ')
    // Convert numbered lists to plain text
    .replace(/^\s*(\d+)\.\s+/gm, '$1. ')
    // Clean up excessive newlines (max 2 consecutive)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

// Render text with clickable URLs
const renderTextWithLinks = (text: string): React.ReactNode => {
  // Detect URLs in the text (http/https URLs)
  const urlRegex = /(https?:\/\/[^\s)]+)/g;
  const parts = text.split(urlRegex);

  return parts.map((part, index) => {
    if (part.match(urlRegex)) {
      return (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-400 hover:text-blue-300 underline"
        >
          {part}
        </a>
      );
    }
    return <span key={index}>{part}</span>;
  });
};

interface Message {
  id: string;
  content: string;
  sender: "user" | "ai";
  createdAt: string;
}

const HubScoutWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const handleToggle = () => {
    setIsOpen(!isOpen);
  };

  return (
    <>
      {!isOpen && (
        <button
          className="fixed bottom-6 left-6 z-50 p-4 rounded-full bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 shadow-xl text-white hover:scale-110 active:scale-95 focus:outline-none focus:ring-4 focus:ring-pink-400"
          aria-label="Launch AI Hub Scout Assistant"
          onClick={handleToggle}
        >
          <div className="flex items-center space-x-2">
            <SparklesIcon className="w-7 h-7 animate-pulse group-hover:animate-none" />
            <span className="sr-only">Hub Scout AI</span>
          </div>
        </button>
      )}

      {mounted && isOpen && <DraggableChatWindow onClose={handleToggle} />}
    </>
  );
};

// --- Resizer Component ---
interface ResizerProps {
  onMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void;
}

const Resizer: React.FC<ResizerProps> = ({ onMouseDown }) => (
  <div
    className="absolute bottom-0 right-0 w-5 h-5 cursor-nwse-resize bg-pink-500 hover:bg-pink-600 rounded-tl-xl flex items-center justify-center text-white p-1 shadow-inner"
    onMouseDown={(e) => {
      e.stopPropagation(); // Prevent drag
      onMouseDown(e);
    }}
  >
    <ChevronDoubleUpIcon className="w-3 h-3 transform -rotate-45" />
  </div>
);
// ----------------------------------

interface ChatWindowProps {
  onClose: () => void;
}

const DraggableChatWindow: React.FC<ChatWindowProps> = ({ onClose }) => {
  const chatRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Calculate initial position based on screen size
  const getInitialPosition = () => {
    if (typeof window === "undefined") return { x: 50, y: 50 };
    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;
    const widgetWidth = 380;
    const widgetHeight = 500;

    if (screenWidth < 640) {
      // Mobile: centered (CSS will make it full screen)
      return { x: (screenWidth - widgetWidth) / 2, y: (screenHeight - widgetHeight) / 2 };
    } else if (screenWidth < 1024) {
      // Tablet: centered
      return { x: (screenWidth - widgetWidth) / 2, y: (screenHeight - widgetHeight) / 2 };
    } else {
      // Desktop: bottom right with margin, but ensure it's within viewport
      const x = Math.max(20, screenWidth - widgetWidth - 20);
      const y = Math.max(20, screenHeight - widgetHeight - 20);
      return { x, y };
    }
  };

  const draggableChat = useDraggable({
    initialPosition: getInitialPosition(),
  });

  const [width, setWidth] = useState(320);
  const [height, setHeight] = useState(384);
  const [isResizing, setIsResizing] = useState(false);

  // Disable drag on mobile
  const handlePointerDown = (e: React.PointerEvent) => {
    if (isMobile) return; // Don't allow dragging on mobile
    draggableChat.onPointerDown(e);
  };

  // Detect mobile screen
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: Date.now().toString(),
      content: stripMarkdown(
        "Hello! I am Hub Scout AI, your personal assistant for rentals in Uganda. How can I help you today?"
      ),
      sender: "ai",
      createdAt: new Date().toISOString(),
    },
  ]);
  const [newMessage, setNewMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  useEffect(() => scrollToBottom(), [messages, width, height]);

  // Combine refs
  const setRefs = (el: HTMLDivElement | null) => {
    draggableChat.targetRef.current = el;
    chatRef.current = el;
  };

  // --- Resizing ---
  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing || !chatRef.current) return;

      const rect = chatRef.current.getBoundingClientRect();
      const MIN_WIDTH = 300;
      const MIN_HEIGHT = 200;

      setWidth(Math.max(MIN_WIDTH, e.clientX - rect.left));
      setHeight(Math.max(MIN_HEIGHT, e.clientY - rect.top));
    };

    const handleMouseUp = () => setIsResizing(false);

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing]);

  // --- Message handlers ---
  const handleAskSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const content = newMessage.trim();
    if (!content) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      content,
      sender: "user",
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setNewMessage("");
    setIsTyping(true);

    try {
      // Streaming response using fetch (same credentials as api.ts)
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

      const response = await fetch(`${backendUrl}/api/ai/ask-expert`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        credentials: "include",
        body: JSON.stringify({ question: content }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to get response from Hub Scout AI.");
      }

      // Stream the response
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let aiContent = "";

      const aiMsg: Message = {
        id: Date.now().toString() + "-ai",
        content: "",
        sender: "ai",
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMsg]);

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          aiContent += chunk;

          // Strip markdown for plain text display
          const plainTextContent = stripMarkdown(aiContent);

          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === aiMsg.id ? { ...msg, content: plainTextContent } : msg
            )
          );
        }
      }
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : "Failed to get response from Hub Scout AI.");
    } finally {
      setIsTyping(false);
    }
  };



  return (
    <div
      ref={setRefs}
      style={{
        ...draggableChat.style,
        width: isMobile ? "100vw" : `${width}px`,
        height: isMobile ? "100vh" : `${height}px`,
        ...(isMobile ? { left: "0 !important", top: "0 !important" } : {}),
      }}
      className={`bg-gray-900/95 backdrop-blur-md shadow-2xl flex flex-col overflow-hidden border border-purple-500/50 fixed z-50 transition-shadow duration-100 ${isMobile ? "rounded-none" : "rounded-xl"}`}
    >
      {/* Header - ONLY draggable area */}
      <div
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          handlePointerDown(e);
        }}
        className={`flex items-center justify-between p-3 bg-gray-800/80 text-white border-b border-purple-500/30 select-none ${!isMobile ? "cursor-grab active:cursor-grabbing" : ""}`}
      >
        <div className="flex items-center space-x-2">
          <ChatBubbleLeftRightIcon className="w-5 h-5 text-pink-400" />
          <h3 className="text-sm font-semibold text-gray-100">Hub Scout AI</h3>
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors"
        >
          <XMarkIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex">
        <button
          className="flex-1 py-1 text-sm bg-purple-600 text-white"
          disabled
        >
          Ask AI
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 p-3 space-y-2 overflow-y-auto custom-scrollbar">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${
              msg.sender === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`p-2 rounded-lg text-sm shadow-md max-w-[75%] ${
                msg.sender === "user"
                  ? "bg-purple-600/70 text-white rounded-bl-none"
                  : "bg-gray-800/70 text-white rounded-br-none"
              }`}
            >
              <div className="whitespace-pre-wrap break-words">
                {msg.sender === "ai" ? renderTextWithLinks(msg.content) : msg.content}
              </div>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="p-2 rounded-lg text-sm bg-gray-800/60 text-white animate-pulse">
              Hub Scout AI is typing...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleAskSubmit}
        className="p-3 border-t border-purple-500/30 bg-gray-800/80 flex space-x-2"
      >
        <input
          type="text"
          placeholder="Ask Hub Scout AI..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          className="flex-1 p-2 rounded-lg bg-gray-700 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500 text-sm"
        />
        <button
          type="submit"
          className="p-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
        >
          <PaperAirplaneIcon className="w-5 h-5 transform rotate-45 -mt-1" />
        </button>
      </form>

      {/* Resizer - hide on mobile */}
      {!isMobile && <Resizer onMouseDown={startResize} />}
    </div>
  );
};

export default HubScoutWidget;
