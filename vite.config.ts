import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.VITE_MCP_INDUSTRY_SERVER': JSON.stringify(env.VITE_MCP_INDUSTRY_SERVER),
        'process.env.VITE_MCP_ROLE_SERVER': JSON.stringify(env.VITE_MCP_ROLE_SERVER),
        'process.env.VITE_MCP_COMPANY_SERVER': JSON.stringify(env.VITE_MCP_COMPANY_SERVER),
        'process.env.VITE_MCP_ENABLED': JSON.stringify(env.VITE_MCP_ENABLED || 'false')
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
