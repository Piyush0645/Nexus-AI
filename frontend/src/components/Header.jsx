
import {
  Menu,
  Sparkles,
  AudioLines,
} from "lucide-react";

function Header({
  onToggleSidebar,
  onOpenVoice,
  loading = false,
}) {

  return (

    <header className="
      flex items-center justify-between
      gap-2 px-3 sm:px-5 py-3
      border-b border-zinc-800
      bg-zinc-950 shrink-0
    ">

      <div className="flex items-center gap-2 sm:gap-3 min-w-0">

        <button
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
          className="
            p-2 rounded-lg
            text-zinc-400 hover:text-white
            hover:bg-zinc-800
          "
        >
          <Menu size={22} />
        </button>

        <div className="
          bg-violet-600 p-2
          rounded-xl shrink-0
        ">
          <Sparkles size={19} />
        </div>

        <div className="min-w-0">

          <h1 className="
            text-base sm:text-lg
            font-semibold truncate
          ">
            Nexus AI
          </h1>

          <p className="
            text-xs text-zinc-500
            hidden sm:block
          ">
            Nexus Auto
          </p>

        </div>

      </div>

      <button
        onClick={onOpenVoice}
        disabled={loading || !onOpenVoice}
        aria-label="Open voice mode"
        title="Voice Mode"
        className="
          flex items-center gap-2
          px-3 sm:px-4 py-2.5
          bg-violet-600
          hover:bg-violet-700
          rounded-xl text-white
          text-sm font-medium
          disabled:opacity-40
          shrink-0
        "
      >

        <AudioLines size={19} />

        <span className="hidden sm:inline">
          Voice Mode
        </span>

      </button>

    </header>
  );
}

export default Header;
