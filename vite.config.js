import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
    // GitHub Pagesのリポジトリ名を even-train-hud に固定する想定
    base: process.env.GITHUB_ACTIONS ? "/even-train-hud/" : "/",
    plugins: [
        react(),
        VitePWA({
            registerType: "autoUpdate",
            includeAssets: ["favicon-192.png", "apple-touch-icon.png"],
            manifest: {
                name: "Train Journey HUD",
                short_name: "Train HUD",
                description: "時刻表ベースで乗車中の進行と乗換番線を表示するアプリ",
                theme_color: "#05090b",
                background_color: "#05090b",
                display: "standalone",
                orientation: "portrait",
                start_url: ".",
                scope: ".",
                icons: [
                    {
                        src: "pwa-192x192.png",
                        sizes: "192x192",
                        type: "image/png",
                    },
                    {
                        src: "pwa-512x512.png",
                        sizes: "512x512",
                        type: "image/png",
                    },
                    {
                        src: "pwa-512x512.png",
                        sizes: "512x512",
                        type: "image/png",
                        purpose: "any maskable",
                    },
                ],
            },
            workbox: {
                navigateFallback: "index.html",
                globPatterns: ["**/*.{js,css,html,ico,png,svg}"],
            },
            devOptions: {
                enabled: true,
            },
        }),
    ],
});
