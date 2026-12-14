/* =========================================================
   SHARED LIGHT AND DARK THEME SWITCH
   ========================================================= */
const themeToggle = document.querySelector("#theme-toggle");
const savedTheme = localStorage.getItem("liogames-theme");

function setTheme(theme) {
  document.body.dataset.theme = theme;
  themeToggle.setAttribute("aria-pressed", theme === "light");
  const nextMode = theme === "light" ? "dark" : "light";
  const accessibleLabel = `Switch to ${nextMode} mode`;
  themeToggle.setAttribute("aria-label", accessibleLabel);
  themeToggle.title = accessibleLabel;
}

setTheme(savedTheme === "light" ? "light" : "dark");

themeToggle.addEventListener("click", () => {
  const nextTheme = document.body.dataset.theme === "light" ? "dark" : "light";
  setTheme(nextTheme);
  localStorage.setItem("liogames-theme", nextTheme);
});
