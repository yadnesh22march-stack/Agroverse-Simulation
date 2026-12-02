import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig(({ mode }) => {
  // Always enable HTTPS unless explicitly running in http mode, because WebXR requires a secure context
  const isHttps = mode !== 'http' && mode !== 'pages' && process.env.HTTP !== 'true';
  return {
    base: mode === 'pages' ? '/Agroverse-Simulation/' : '/',
    plugins: isHttps ? [basicSsl()] : [],
    server: {
      host: true,
      port: 5173,
      https: isHttps,
      headers: {
        'Access-Control-Allow-Origin': '*'
      },
      watch: {
        ignored: ['**/public/models/**', '**/3D Models/**', '**/*.glb', '**/*.blend', '**/*.bak']
      }
    },
    assetsInclude: ['**/*.glb', '**/*.gltf', '**/*.hdr', '**/*.mp3', '**/*.wav'],
    build: {
      target: 'esnext',
      chunkSizeWarningLimit: 2000
    }
  };
});
