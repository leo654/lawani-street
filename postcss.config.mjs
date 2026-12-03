// Each page imports one stylesheet from src/styles/entries/. postcss-import inlines that entry's
// @imports in order (as the old Vite build did), so every page gets one stylesheet with the exact
// cascade order it was designed with, rather than shared chunks the bundler may reorder.
// postcss-url keeps url() paths in the inlined files pointing at the right place.
const config = {
  plugins: {
    "postcss-import": {},
    "postcss-url": { url: "rebase" },
  },
};

export default config;
