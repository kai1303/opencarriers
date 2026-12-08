import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
export default defineConfig({plugins:[react(),tailwind()],build:{lib:{entry:'src/index.ts',formats:['es'],fileName:()=> 'index.js',cssFileName:'styles'},rollupOptions:{output:{banner:"'use client';"},external:id=>/^(react(?:-dom)?)(\/|$)/.test(id)||id==='@opencarriers/labels'}}});
