import { useState, useRef, useEffect } from "react";

function useSpeechRecognition(onTranscript) {

  const [isListening, setIsListening] = useState(false);

  const [error, setError] = useState("");

  const [interimTranscript, setInterimTranscript] =
    useState("");

  const recognitionRef = useRef(null);

  const callbackRef = useRef(onTranscript);

  const mountedRef = useRef(true);

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  const isSupported = Boolean(SpeechRecognition);


  useEffect(() => {

    callbackRef.current = onTranscript;

  }, [onTranscript]);


  // Clean up microphone on unmount
  useEffect(() => {

    mountedRef.current = true;

    return () => {

      mountedRef.current = false;

      if (recognitionRef.current) {

        recognitionRef.current.abort();

        recognitionRef.current = null;

      }

    };

  }, []);


  // Start microphone
  const startListening = () => {

    if (!isSupported) {

      setError(
        "Speech recognition is not supported in this browser."
      );

      return;

    }

    if (recognitionRef.current) return;

    setError("");
    setInterimTranscript("");

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";

    recognition.continuous = true;

    recognition.interimResults = true;

    recognition.maxAlternatives = 1;


    recognition.onstart = () => {

      if (mountedRef.current) {

        setIsListening(true);

      }

    };


    recognition.onresult = (event) => {

      if (!mountedRef.current) return;

      let finalText = "";

      let interimText = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {

        const transcript =
          event.results[i][0].transcript;

        if (event.results[i].isFinal) {

          finalText += transcript + " ";

        } else {

          interimText += transcript;

        }

      }

      setInterimTranscript(interimText);

      if (finalText.trim()) {

        callbackRef.current?.(
          finalText.trim()
        );

      }

    };


    recognition.onerror = (event) => {

      if (!mountedRef.current) return;

      const errors = {

        "not-allowed":
          "Microphone permission was denied.",

        "no-speech":
          "No speech detected. Please try again.",

        "audio-capture":
          "No microphone was found.",

        "network":
          "Speech recognition network error.",

        "service-not-allowed":
          "Speech recognition service is unavailable.",

      };

      if (event.error !== "aborted") {

        setError(
          errors[event.error] ||
          "Speech recognition failed."
        );

      }

      setIsListening(false);

    };


    recognition.onend = () => {

      if (recognitionRef.current === recognition) {

        recognitionRef.current = null;

      }

      if (mountedRef.current) {

        setIsListening(false);

        setInterimTranscript("");

      }

    };


    recognitionRef.current = recognition;

    try {

      recognition.start();

    } catch (err) {

      recognitionRef.current = null;

      setIsListening(false);

      setError("Unable to start microphone.");

    }

  };


  // Stop microphone and finalize speech
  const stopListening = () => {

    recognitionRef.current?.stop();

  };


  // Cancel microphone immediately
  const cancelListening = () => {

    recognitionRef.current?.abort();

  };


  const toggleListening = () => {

    if (recognitionRef.current) {

      stopListening();

    } else {

      startListening();

    }

  };


  return {

    isListening,

    isSupported,

    error,

    interimTranscript,

    startListening,

    stopListening,

    cancelListening,

    toggleListening,

  };

}

export default useSpeechRecognition;