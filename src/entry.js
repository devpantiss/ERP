// Keep the two workspaces' global styles and startup code isolated.
if (location.pathname.startsWith("/lms/")) {
  import("./lms/main.tsx");
} else {
  import("./main.jsx");
}
