
import { useEffect } from "react";

function ResponsiveLayout({
  sidebarOpen,
  onCloseSidebar,
  sidebar,
  children,
}) {

  useEffect(() => {

    const handleClose = () => {
      onCloseSidebar();
    };

    const handleKeyDown = event => {

      if (event.key === "Escape") {
        onCloseSidebar();
      }
    };

    window.addEventListener(
      "nexus:close-sidebar",
      handleClose
    );

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {

      window.removeEventListener(
        "nexus:close-sidebar",
        handleClose
      );

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };

  }, [onCloseSidebar]);

  return (

    <div className="
      relative flex flex-1
      min-w-0 min-h-0
      overflow-hidden
    ">

      {sidebarOpen && (

        <>

          {/* Mobile backdrop */}

          <button
            onClick={onCloseSidebar}
            aria-label="Close navigation menu"
            className="
              fixed inset-0
              bg-black/70
              z-30 md:hidden
            "
          />


          {/* Responsive sidebar */}

          <div className="
            fixed inset-y-0 left-0
            z-40
            md:static
            md:z-auto
            h-full shrink-0
          ">

            {sidebar}

          </div>

        </>

      )}


      {/* Main content */}

      <div className="
        flex flex-col flex-1
        min-w-0 min-h-0
        overflow-hidden
      ">

        {children}

      </div>

    </div>
  );
}

export default ResponsiveLayout;
