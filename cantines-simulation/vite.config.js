import { defineConfig } from 'vite';
import { resolve } from 'node:path';
export default defineConfig({publicDir:'lab/public',appType:'mpa',build:{rollupOptions:{input:resolve(import.meta.dirname,'viewer.html')}},server:{port:4186},preview:{port:4187}});
