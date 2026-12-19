import { useState, useEffect } from "react";

import ReactMarkdown from "react-markdown";

import {

  Sparkles,
  UserRound,
  Copy,
  Check,
  Download,
  FileText,
  Volume2,
  Square,
  BookOpen,

} from "lucide-react";

import useTextToSpeech
  from "../hooks/useTextToSpeech";


function Message({

  role,
  content,
  image,
  mimeType,
  filename,
  sources = [],

}) {

  const isAssistant = role === "assistant";

  const [copied, setCopied] = useState(false);

  const {

    isSpeaking,

    isSupported,

    error,

    toggleSpeaking,

  } = useTextToSpeech();


  // Reset copy indicator
  useEffect(() => {

    if (!copied) return;

    const timer = setTimeout(() => {

      setCopied(false);

    }, 2000);

    return () => clearTimeout(timer);

  }, [copied]);


  // Copy message
  const handleCopy = async () => {

    try {

      await navigator.clipboard.writeText(
        content || ""
      );

      setCopied(true);

    } catch {

      window.alert("Unable to copy message.");

    }

  };


  // Download generated image
  const handleDownload = () => {

    if (!image) return;

    const type = mimeType || "image/png";

    const extension =
      type === "image/jpeg"
        ? "jpg"
        : type === "image/webp"
          ? "webp"
          : "png";

    const link = document.createElement("a");

    link.href = `data:${type};base64,${image}`;

    link.download =
      `nexus-ai-${Date.now()}.${extension}`;

    document.body.appendChild(link);

    link.click();

    link.remove();

  };


  // Unique PDF source pages
  const sourcePages = [

    ...new Set(

      sources

        .map((source) => source.page)

        .filter((page) =>
          Number.isInteger(page) && page > 0
        )

    ),

  ].sort((a, b) => a - b);


  return (

    <div className={`flex gap-4 mb-8 ${

      isAssistant
        ? "justify-start"
        : "justify-end"

    }`}>


      {/* Assistant avatar */}
      {isAssistant && (

        <div className="w-9 h-9 shrink-0 rounded-xl bg-violet-600 flex items-center justify-center">

          <Sparkles size={20} />

        </div>

      )}


      {/* Message content */}
      <div className={`min-w-0 max-w-[85%] ${

        isAssistant
          ? "flex-1"
          : "bg-zinc-800 rounded-2xl px-4 py-3"

      }`}>


        {/* Assistant name */}
        {isAssistant && (

          <p className="font-semibold text-sm mb-3">

            Nexus AI

          </p>

        )}


        {/* PDF attachment */}
        {filename && (

          <div className="flex items-center gap-3 bg-zinc-900 border border-zinc-700 rounded-xl p-3 mb-3">

            <FileText
              size={25}
              className="text-violet-400 shrink-0"
            />

            <div className="min-w-0">

              <p className="text-sm truncate">

                {filename}

              </p>

              <p className="text-xs text-zinc-500">

                Attached file

              </p>

            </div>

          </div>

        )}


        {/* Uploaded or generated image */}
        {image && (

          <div className="mb-4">

            <img

              src={`data:${mimeType || "image/png"};base64,${image}`}

              alt={
                isAssistant
                  ? "AI-generated image"
                  : "Uploaded image"
              }

              className="max-w-full max-h-[500px] object-contain rounded-xl border border-zinc-700"

            />


            {isAssistant && (

              <button

                onClick={handleDownload}

                className="flex items-center gap-2 mt-3 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm"

              >

                <Download size={16} />

                Download Image

              </button>

            )}

          </div>

        )}


        {/* Markdown response */}
        <div className="text-zinc-200 text-sm sm:text-base leading-relaxed break-words">

          <ReactMarkdown

            components={{

              h1: ({ children }) => (

                <h1 className="text-2xl font-bold my-4">

                  {children}

                </h1>

              ),

              h2: ({ children }) => (

                <h2 className="text-xl font-bold my-4">

                  {children}

                </h2>

              ),

              h3: ({ children }) => (

                <h3 className="text-lg font-semibold my-3">

                  {children}

                </h3>

              ),

              p: ({ children }) => (

                <p className="mb-3">

                  {children}

                </p>

              ),

              ul: ({ children }) => (

                <ul className="list-disc pl-6 my-3 space-y-1">

                  {children}

                </ul>

              ),

              ol: ({ children }) => (

                <ol className="list-decimal pl-6 my-3 space-y-1">

                  {children}

                </ol>

              ),

              pre: ({ children }) => (

                <pre className="bg-black border border-zinc-800 rounded-xl p-4 overflow-x-auto my-4 text-sm">

                  {children}

                </pre>

              ),

              code: ({ children, className }) => (

                <code className={`${className || ""} font-mono text-violet-300`}>

                  {children}

                </code>

              ),

              blockquote: ({ children }) => (

                <blockquote className="border-l-4 border-violet-500 pl-4 text-zinc-400 my-3">

                  {children}

                </blockquote>

              ),

              a: ({ children, href }) => (

                <a

                  href={href}

                  target="_blank"

                  rel="noopener noreferrer"

                  className="text-violet-400 underline"

                >

                  {children}

                </a>

              ),

            }}

          >

            {content || ""}

          </ReactMarkdown>

        </div>


        {/* RAG source references */}
        {sourcePages.length > 0 && (

          <div className="mt-4 border border-zinc-800 rounded-xl p-3">

            <div className="flex items-center gap-2 text-sm text-violet-400 mb-2">

              <BookOpen size={16} />

              Retrieved PDF Sources

            </div>

            <div className="flex flex-wrap gap-2">

              {sourcePages.map((page) => (

                <span

                  key={page}

                  className="bg-violet-500/10 border border-violet-500/20 text-violet-300 rounded-lg px-3 py-1 text-xs"

                >

                  Page {page}

                </span>

              ))}

            </div>

          </div>

        )}


        {/* Assistant action buttons */}
        {isAssistant && content && (

          <div className="flex items-center gap-2 mt-3">


            {/* Copy button */}
            <button

              onClick={handleCopy}

              title={copied ? "Copied" : "Copy response"}

              aria-label="Copy response"

              className="p-2 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-lg transition"

            >

              {copied

                ? <Check size={17} className="text-green-400" />

                : <Copy size={17} />}

            </button>


            {/* Read aloud button */}
            <button

              onClick={() => toggleSpeaking(content)}

              disabled={!isSupported}

              title={

                isSpeaking

                  ? "Stop speaking"

                  : "Read aloud"

              }

              aria-label={

                isSpeaking

                  ? "Stop speaking"

                  : "Read aloud"

              }

              className={`p-2 rounded-lg transition disabled:opacity-40 ${

                isSpeaking

                  ? "text-violet-400 bg-violet-500/10"

                  : "text-zinc-500 hover:text-white hover:bg-zinc-800"

              }`}

            >

              {isSpeaking

                ? <Square size={17} />

                : <Volume2 size={17} />}

            </button>


            {/* Speaking indicator */}
            {isSpeaking && (

              <div className="flex items-center gap-2">

                <div className="flex items-center gap-0.5 h-5">

                  {[0, 1, 2, 3, 4].map((bar) => (

                    <div

                      key={bar}

                      className="w-1 h-4 bg-violet-400 rounded-full animate-pulse"

                      style={{

                        animationDelay: `${bar * 120}ms`,

                        height: `${8 + (bar % 3) * 5}px`,

                      }}

                    />

                  ))}

                </div>

                <span className="text-xs text-violet-400">

                  Speaking...

                </span>

              </div>

            )}

          </div>

        )}


        {/* Voice playback error */}
        {error && (

          <p className="text-xs text-red-400 mt-2">

            {error}

          </p>

        )}

      </div>


      {/* User avatar */}
      {!isAssistant && (

        <div className="w-9 h-9 shrink-0 rounded-full bg-zinc-700 flex items-center justify-center">

          <UserRound size={20} />

        </div>

      )}

    </div>

  );

}

export default Message;