
import { useState, useEffect } from "react";

import {
  Sparkles,
  Plus,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Trash2,
  LogOut,
  X,
} from "lucide-react";

function Sidebar({
  user,
  conversations = [],
  activeConversation,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
  onLogout,
  loading = false,
}) {

  const [openMenu, setOpenMenu] = useState(null);

  useEffect(() => {

    const closeMenu = () => setOpenMenu(null);

    window.addEventListener("click", closeMenu);

    return () => {
      window.removeEventListener("click", closeMenu);
    };

  }, []);

  const handleRename = (conversation) => {

    setOpenMenu(null);

    const title = window.prompt(
      "Enter a new conversation name:",
      conversation.title
    );

    if (title?.trim()) {
      onRenameConversation(
        conversation._id,
        title.trim()
      );
    }
  };

  const handleDelete = (conversation) => {

    setOpenMenu(null);

    const confirmed = window.confirm(
      "Delete this conversation permanently?"
    );

    if (confirmed) {
      onDeleteConversation(conversation._id);
    }
  };

  const closeMobileSidebar = () => {

    window.dispatchEvent(
      new Event("nexus:close-sidebar")
    );
  };

  const handleNewChat = () => {

    onNewChat();

    if (window.innerWidth < 768) {
      closeMobileSidebar();
    }
  };

  const handleSelect = (conversationId) => {

    onSelectConversation(conversationId);

    if (window.innerWidth < 768) {
      closeMobileSidebar();
    }
  };

  return (

    <aside className="
      nexus-sidebar
      flex flex-col
      w-64 max-w-[85vw]
      h-full shrink-0
      bg-zinc-950
      border-r border-zinc-800
      text-white
    ">

      {/* Logo */}

      <div className="flex items-center gap-3 p-4">

        <div className="
          bg-violet-600
          p-2.5 rounded-xl
          shrink-0
        ">
          <Sparkles size={21} />
        </div>

        <div className="flex-1 min-w-0">

          <h1 className="font-bold text-base">
            Nexus AI
          </h1>

          <p className="text-xs text-zinc-500">
            Intelligent Assistant
          </p>

        </div>

        <button
          onClick={closeMobileSidebar}
          aria-label="Close sidebar"
          className="
            md:hidden
            p-2 rounded-lg
            text-zinc-400
            hover:bg-zinc-800
          "
        >
          <X size={20} />
        </button>

      </div>


      {/* New Chat */}

      <div className="px-3 pb-4">

        <button
          onClick={handleNewChat}
          disabled={loading}
          className="
            w-full flex items-center gap-3
            px-4 py-3 rounded-xl
            border border-zinc-700
            hover:bg-zinc-800
            disabled:opacity-40
            text-sm font-medium
          "
        >

          <Plus size={18} />

          New Chat

        </button>

      </div>


      {/* Chat History */}

      <div className="
        flex-1 min-h-0
        overflow-y-auto
        px-3
      ">

        <p className="
          text-xs uppercase
          tracking-wider
          text-zinc-500
          px-2 mb-3
        ">
          Recent Chats
        </p>

        {conversations.length === 0 && (

          <p className="
            text-sm text-zinc-600
            px-2 py-4
          ">
            No conversations yet.
          </p>

        )}

        <div className="space-y-1">

          {conversations.map(conversation => (

            <div
              key={conversation._id}
              className={`
                relative flex items-center
                rounded-lg group

                ${
                  activeConversation === conversation._id
                    ? "bg-zinc-800"
                    : "hover:bg-zinc-900"
                }
              `}
            >

              <button
                disabled={loading}
                onClick={() =>
                  handleSelect(conversation._id)
                }
                className="
                  flex-1 min-w-0
                  flex items-center gap-3
                  px-3 py-3
                  text-left text-sm
                  disabled:opacity-50
                "
              >

                <MessageSquare
                  size={16}
                  className="
                    shrink-0 text-zinc-400
                  "
                />

                <span className="truncate">

                  {conversation.title || "New Chat"}

                </span>

              </button>

              <button
                disabled={loading}
                aria-label="Conversation options"
                aria-expanded={
                  openMenu === conversation._id
                }
                onClick={event => {

                  event.stopPropagation();

                  setOpenMenu(previous =>
                    previous === conversation._id
                      ? null
                      : conversation._id
                  );
                }}
                className="
                  p-2 mr-1
                  rounded-lg
                  text-zinc-400
                  hover:bg-zinc-700
                  hover:text-white
                  disabled:opacity-40
                "
              >
                <MoreHorizontal size={18} />
              </button>


              {/* Conversation Options */}

              {openMenu === conversation._id && (

                <div
                  onClick={event =>
                    event.stopPropagation()
                  }
                  className="
                    absolute right-2 top-11
                    w-40 z-30
                    bg-zinc-900
                    border border-zinc-700
                    rounded-xl shadow-xl
                    p-1
                  "
                >

                  <button
                    onClick={() =>
                      handleRename(conversation)
                    }
                    className="
                      w-full flex items-center
                      gap-3 px-3 py-2.5
                      rounded-lg
                      hover:bg-zinc-800
                      text-sm
                    "
                  >

                    <Pencil size={15} />

                    Rename

                  </button>

                  <button
                    onClick={() =>
                      handleDelete(conversation)
                    }
                    className="
                      w-full flex items-center
                      gap-3 px-3 py-2.5
                      rounded-lg
                      text-red-400
                      hover:bg-red-950
                      text-sm
                    "
                  >

                    <Trash2 size={15} />

                    Delete

                  </button>

                </div>

              )}

            </div>

          ))}

        </div>

      </div>


      {/* User Profile */}

      <div className="
        border-t border-zinc-800
        p-3 shrink-0
      ">

        <div className="
          flex items-center gap-3
          mb-3 px-1
        ">

          <div className="
            w-10 h-10
            bg-violet-600
            rounded-full
            flex items-center
            justify-center
            font-semibold shrink-0
          ">

            {user?.name?.charAt(0).toUpperCase() || "U"}

          </div>

          <div className="min-w-0 flex-1">

            <p className="
              text-sm font-medium truncate
            ">

              {user?.name || "User"}

            </p>

            <p className="
              text-xs text-zinc-500 truncate
            ">

              {user?.email}

            </p>

          </div>

        </div>


        {/* Logout */}

        <button
          onClick={onLogout}
          disabled={loading}
          className="
            w-full flex items-center
            justify-center gap-2
            px-3 py-2.5
            border border-zinc-700
            rounded-xl text-sm
            text-red-400
            hover:bg-red-950
            hover:border-red-800
            disabled:opacity-40
          "
        >

          <LogOut size={17} />

          Logout

        </button>

      </div>

    </aside>
  );
}

export default Sidebar;
