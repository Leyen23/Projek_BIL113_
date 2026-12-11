/* =========================================================
   LIGHT MODE: 
   ========================================================= */
const themeToggle = document.querySelector("#theme-toggle");
const savedTheme = localStorage.getItem("liogames-theme");

function setTheme(theme) {
  document.body.dataset.theme = theme;
  themeToggle.setAttribute("aria-pressed", theme === "light");
  themeToggle.textContent = theme === "light" ? "Modo oscuro" : "Modo claro";
}

setTheme(savedTheme === "light" ? "light" : "dark");

themeToggle.addEventListener("click", () => {
  const nextTheme = document.body.dataset.theme === "light" ? "dark" : "light";
  setTheme(nextTheme);
  localStorage.setItem("liogames-theme", nextTheme);
});
