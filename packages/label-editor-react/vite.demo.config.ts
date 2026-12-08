import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
export default defineConfig({root:'demo',base:'./',plugins:[react(),tailwind()],build:{outDir:'../demo-dist',emptyOutDir:true,rollupOptions:{output:{inlineDynamicImports:true}}}});
