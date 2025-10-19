/**** Tailwind 配置（仅前端使用） ****/
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/web/index.html",
    "./src/web/src/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}