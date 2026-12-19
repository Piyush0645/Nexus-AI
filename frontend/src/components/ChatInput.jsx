import { useRef, useEffect } from "react";

import {
  Paperclip,
  Image,
  ArrowUp,
  X,
  FileText,
  LoaderCircle,
  Mic,
  MicOff,
  AlertCircle,
} from "lucide-react";

import useSpeechRecognition
  from "../hooks/useSpeechRecognition";


function ChatInput({

  message,
  setMessage,
  onSend,
  loading,

  imageMode,
  setImageMode,

  selectedFile,
  setSelectedFile,

  preview,
  setPreview,

  activeDocument,
  onRemoveDocument,

}) {

  const fileInputRef = useRef(null);

  const fileReadId = useRef(0);


  // Add recognized speech to chat input
  const handleTranscript = (transcript) => {

    setMessage((previous) => {

      return previous.trim()
        ? `${previous.trim()} ${transcript}`
        : transcript;

    });

  };


  const {

    isListening,

    isSupported,

    error,

    interimTranscript,

    toggleListening,

    cancelListening,

  } = useSpeechRecognition(handleTranscript);


  // Stop microphone when AI is processing
  useEffect(() => {

    if (loading) {

      cancelListening();

    }

  }, [loading]);


  // File selection
  const handleFileChange = (event) => {

    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    const isPDF =
      file.name.toLowerCase().endsWith(".pdf");

    const allowedImages = [

      "image/jpeg",

      "image/png",

      "image/webp",

    ];


    if (
      !isPDF &&
      !allowedImages.includes(file.type)
    ) {

      window.alert(
        "Please select a PDF, JPG, PNG or WEBP file."
      );

      return;

    }


    const maxSize = isPDF

      ? 10 * 1024 * 1024

      : 5 * 1024 * 1024;


    if (file.size > maxSize) {

      window.alert(

        isPDF

          ? "PDF must be below 10 MB."

          : "Image must be below 5 MB."

      );

      return;

    }


    const readId = ++fileReadId.current;

    setSelectedFile(file);

    setImageMode(false);

    setPreview(null);


    if (!isPDF) {

      const reader = new FileReader();

      reader.onload = () => {

        if (fileReadId.current === readId) {

          setPreview(reader.result);

        }

      };

      reader.onerror = () => {

        if (fileReadId.current === readId) {

          setSelectedFile(null);

          setPreview(null);

          window.alert("Unable to read image.");

        }

      };

      reader.readAsDataURL(file);

    }

  };


  // Remove selected attachment
  const handleRemoveFile = () => {

    fileReadId.current++;

    setSelectedFile(null);

    setPreview(null);

    if (fileInputRef.current) {

      fileInputRef.current.value = "";

    }

  };


  // Send message
  const handleSend = () => {

    if (

      loading ||

      isListening ||

      (!message.trim() && !selectedFile)

    ) return;

    fileReadId.current++;

    onSend();

  };


  // Enter key handling
  const handleKeyDown = (event) => {

    if (

      event.key === "Enter" &&

      !event.shiftKey &&

      !event.nativeEvent.isComposing

    ) {

      event.preventDefault();

      handleSend();

    }

  };


  // Dynamic placeholder
  const getPlaceholder = () => {

    if (isListening) {

      return "Listening to your voice...";

    }

    if (selectedFile) {

      return "Ask a question about your attachment...";

    }

    if (imageMode) {

      return "Describe the image you want to create...";

    }

    if (activeDocument) {

      return "Ask a question about your PDF...";

    }

    return "Ask Nexus AI anything...";

  };


  return (

    <div className="w-full px-4 pb-4 pt-2 bg-zinc-950">

      <div className="max-w-4xl mx-auto">


        {/* Active PDF */}
        {activeDocument && (

          <div className="flex items-center gap-3 bg-violet-500/10 border border-violet-500/30 rounded-xl p-3 mb-3">

            <FileText
              size={22}
              className="text-violet-400 shrink-0"
            />

            <div className="flex-1 min-w-0">

              <p className="text-sm text-violet-300 truncate">

                {activeDocument.filename}

              </p>

              <p className="text-xs text-zinc-500">

                {activeDocument.total_pages} pages

                {" • "}

                {activeDocument.total_chunks} chunks

                {" • Ready"}

              </p>

            </div>

            <button

              onClick={onRemoveDocument}

              disabled={loading}

              aria-label="Remove active PDF"

              className="text-zinc-400 hover:text-white disabled:opacity-50"

            >

              <X size={18} />

            </button>

          </div>

        )}


        {/* Voice recognition error */}
        {error && (

          <div
            role="alert"
            className="flex items-center gap-2 text-red-400 text-sm mb-3"
          >

            <AlertCircle size={16} />

            {error}

          </div>

        )}


        {/* Listening indicator */}
        {isListening && (

          <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/30 rounded-xl p-3 mb-3">

            <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />

            <div className="flex-1">

              <p className="text-red-400 text-sm font-medium">

                Listening...

              </p>

              {interimTranscript && (

                <p className="text-zinc-400 text-sm mt-1">

                  {interimTranscript}

                </p>

              )}

            </div>

            <button

              onClick={toggleListening}

              className="text-xs text-red-400 hover:text-red-300"

            >

              Stop

            </button>

          </div>

        )}


        {/* Main input container */}
        <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-3 focus-within:border-violet-500 transition">


          {/* Selected file */}
          {selectedFile && (

            <div className="flex items-center gap-3 bg-zinc-800 rounded-xl p-3 mb-3">

              {preview ? (

                <img

                  src={preview}

                  alt="Selected attachment"

                  className="w-16 h-16 object-cover rounded-lg"

                />

              ) : (

                <FileText

                  size={32}

                  className="text-violet-400 shrink-0"

                />

              )}


              <div className="flex-1 min-w-0">

                <p className="text-sm truncate">

                  {selectedFile.name}

                </p>

                <p className="text-xs text-zinc-500">

                  {(selectedFile.size / 1024).toFixed(1)} KB

                </p>

              </div>


              <button

                onClick={handleRemoveFile}

                disabled={loading}

                aria-label="Remove attachment"

                className="text-zinc-400 hover:text-white"

              >

                <X size={18} />

              </button>

            </div>

          )}


          {/* Message input */}
          <textarea

            value={message}

            onChange={(event) =>
              setMessage(event.target.value)
            }

            onKeyDown={handleKeyDown}

            placeholder={getPlaceholder()}

            disabled={loading}

            rows={2}

            className="w-full bg-transparent text-white resize-none outline-none px-2 py-2 placeholder:text-zinc-500"

          />


          {/* Toolbar */}
          <div className="flex items-center justify-between gap-2">


            <div className="flex items-center gap-2">


              {/* Hidden file input */}
              <input

                type="file"

                ref={fileInputRef}

                onChange={handleFileChange}

                accept=".pdf,image/jpeg,image/png,image/webp"

                className="hidden"

              />


              {/* Attachment button */}
              <button

                onClick={() =>
                  fileInputRef.current?.click()
                }

                disabled={loading}

                title="Attach image or PDF"

                aria-label="Attach image or PDF"

                className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white disabled:opacity-50"

              >

                <Paperclip size={20} />

              </button>


              {/* Image generation button */}
              <button

                onClick={() =>
                  setImageMode(!imageMode)
                }

                disabled={loading || Boolean(selectedFile)}

                aria-pressed={imageMode}

                className={`flex items-center gap-2 p-2 rounded-lg transition disabled:opacity-50 ${

                  imageMode

                    ? "bg-violet-600/20 text-violet-400"

                    : "text-zinc-400 hover:bg-zinc-800"

                }`}

              >

                <Image size={20} />

                <span className="hidden sm:inline text-sm">

                  Image

                </span>

              </button>

            </div>


            <div className="flex items-center gap-2">


              {/* Microphone button */}
              <button

                onClick={toggleListening}

                disabled={loading || !isSupported}

                title={

                  !isSupported

                    ? "Voice recognition unavailable"

                    : isListening

                      ? "Stop listening"

                      : "Start voice input"

                }

                aria-label={

                  isListening

                    ? "Stop listening"

                    : "Start voice input"

                }

                aria-pressed={isListening}

                className={`p-3 rounded-full transition disabled:opacity-40 ${

                  isListening

                    ? "bg-red-500 text-white animate-pulse"

                    : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"

                }`}

              >

                {isListening

                  ? <MicOff size={20} />

                  : <Mic size={20} />}

              </button>


              {/* Send button */}
              <button

                onClick={handleSend}

                disabled={

                  loading ||

                  isListening ||

                  (!message.trim() && !selectedFile)

                }

                aria-label="Send message"

                className="p-3 rounded-full bg-violet-600 hover:bg-violet-700 text-white transition disabled:opacity-40 disabled:cursor-not-allowed"

              >

                {loading ? (

                  <LoaderCircle

                    size={20}

                    className="animate-spin"

                  />

                ) : (

                  <ArrowUp size={20} />

                )}

              </button>

            </div>

          </div>

        </div>


        {/* Footer */}
        <p className="text-center text-xs text-zinc-600 mt-3">

          Nexus AI can make mistakes. Verify important information.

        </p>

      </div>

    </div>

  );

}

export default ChatInput;