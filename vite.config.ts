import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      // OneDrive can lock .env while Vite is watching it on Windows.
      ignored: ['**/.env', '**/.env.*'],
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // React 관련 코드를 분리
          react: ['react', 'react-dom'],
          // Recharts 관련 차트 라이브러리 분리
          recharts: ['recharts'],
          // Supabase 관련 클라이언트 분리
          supabase: ['@supabase/supabase-js'],
          // html-to-image PNG 생성 관련
          'html-to-image': ['html-to-image'],
          // lucode-react 아이콘 분리
          lucide: ['lucide-react'],
        },
      },
    },
    chunkSizeWarningLimit: 500,
  },
});

