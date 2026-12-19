import { useEffect, useRef } from "react";

import {
  Sparkles,
  Code2,
  Image,
  Lightbulb,
  FileText
} from "lucide-react";

import Message from "./Message";


const suggestions = [
  {
    icon: Code2,
    title: "Write code",
    description: "Create a Python program",
    prompt: "Write a simple Python program with explanation."
  },
  {
    icon: Lightbulb,
    title: "Brainstorm ideas",
    description: "Discover creative project ideas",
    prompt: "Suggest five innovative AI project ideas."
  },
  {
    icon: Image,
    title: "Image ideas",
    description: "Discover creative image prompts",
    prompt: "Suggest a creative image generation prompt."
  },
  {
    icon: FileText,
    title: "Analyze documents",
    description: "Upload a PDF and ask questions",
    prompt: "Summarize this document."
  }
];


function ChatArea({
  messages,
  loading,
  loadingText,
  onSelectPrompt
}) {

  const bottomRef = useRef(null);

  useEffect(() => {

    bottomRef.current?.scrollIntoView({
      behavior: "smooth"
    });

  }, [messages, loading, loadingText]);


  return (

    <div className="flex-1 min-h-0 overflow-y-auto px-4 py-6">

      {messages.length === 0 && (

        <div className="flex flex-col items-center justify-center min-h-full max-w-3xl mx-auto">

          <div className="bg-violet-600/20 p-5 rounded-3xl mb-6">

            <Sparkles
              size={42}
              className="text-violet-400"
            />

          </div>

          <h1 className="text-3xl md:text-4xl font-bold text-center mb-3">
            How can I help you today?
          </h1>

          <p className="text-zinc-400 text-center mb-10">
            Your intelligent AI assistant for learning,
            coding, creativity and document analysis.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">

            {suggestions.map((item, index) => {

              const Icon = item.icon;

              return (

                <button
                  key={index}
                  onClick={() => onSelectPrompt(item.prompt)}
                  className="bg-zinc-900 border border-zinc-800 hover:border-violet-500 hover:bg-zinc-800 rounded-2xl p-5 text-left transition-all cursor-pointer"
                >

                  <Icon
                    size={24}
                    className="text-violet-400 mb-3"
                  />

                  <h3 className="font-semibold mb-1">
                    {item.title}
                  </h3>

                  <p className="text-sm text-zinc-400">
                    {item.description}
                  </p>

                </button>

              );
            })}

          </div>

        </div>

      )}

      <div className="max-w-4xl mx-auto space-y-6">

        {messages.map((msg, index) => (

          <Message
            key={index}
            role={msg.role}
            content={msg.content}
            image={msg.image}
            mimeType={msg.mimeType}
            filename={msg.filename}
            sources={msg.sources}
          />

        ))}

        {loading && (

          <div className="flex items-center gap-3 py-4">

            <div className="bg-violet-600 rounded-xl p-2">
              <Sparkles size={20} />
            </div>

            <div className="flex items-center gap-3 bg-zinc-900 px-4 py-3 rounded-2xl">

              <span className="text-sm text-zinc-400">
                {loadingText || "Nexus AI is thinking..."}
              </span>

              <div className="flex gap-1">

                <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" />

                <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce [animation-delay:150ms]" />

                <span className="w-2 h-2 bg-violet-400 rounded-full animate-bounce [animation-delay:300ms]" />

              </div>

            </div>

          </div>

        )}

        <div ref={bottomRef} />

      </div>

    </div>
  );
}

export default ChatArea;