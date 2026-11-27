import { useState } from "react";

export default function useSidebarExpansion() {
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [hoverDismissed, setHoverDismissed] = useState(false);
  const collapsed = !pinned && (!hovered || hoverDismissed);

  function setCollapsed(next) {
    const shouldCollapse = typeof next === "function" ? next(collapsed) : next;
    setPinned(!shouldCollapse);
    // A manual collapse stays closed until the pointer leaves and enters again.
    setHoverDismissed(shouldCollapse && hovered);
  }

  return {
    collapsed,
    setCollapsed,
    onPointerEnter: (event) => {
      if (event.pointerType !== "touch") setHovered(true);
    },
    onPointerLeave: () => {
      setHovered(false);
      setHoverDismissed(false);
    },
  };
}
