/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx}",
    "./src/app/**/*.{js,ts,jsx,tsx}",
    "./src/components/**/*.{js,ts,jsx,tsx}",
    "./src/lib/**/*.{js,ts}",
    "./src/**/*.{js,ts}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          plum: '#311834',
          crimson: '#9E1935',
        },
        'whatsapp-green': '#1B6A5A',
      },
    },
  },
  plugins: [],
}
