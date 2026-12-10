import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {INITIAL_STORE_STATE} from './src/data/seedCatalog';
import {generateDynamicSitemapXml} from './src/utils/seo';
import {renderStaticProductHtml} from './src/utils/staticProductHtml';

export default defineConfig({
  base: '/',
  define: {
    'import.meta.env.VITE_APP_MODE': JSON.stringify('store'),
  },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'copy-unbundled-src-assets-and-prerender-products',
      apply: 'build',
      closeBundle(error?: Error): void {
        if (error) return;
        const distDir = path.resolve(__dirname, 'dist-store');
        const srcAssets = path.resolve(__dirname, 'src/assets');
        const distAssets = path.resolve(distDir, 'src/assets');
        if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
          fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
        }

        const indexHtmlPath = path.resolve(distDir, 'index.html');
        if (!fs.existsSync(indexHtmlPath)) return;

        const templateHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
        const siteUrl = (process.env.VITE_SITE_URL || 'https://shbdshop.com').replace(/\/+$/, '');
        const brandName = INITIAL_STORE_STATE.settings.brandNameEn || 'Seed Haven Bd';
        const fallbackImage = INITIAL_STORE_STATE.settings.logoUrl;
        const categoryMap = new Map(
          INITIAL_STORE_STATE.categories.map((c) => [c.id, c.nameBn || c.nameEn])
        );

        for (const product of INITIAL_STORE_STATE.products) {
          if (product.isArchived || !product.isVisible || !product.slug) continue;
          const productDir = path.resolve(distDir, 'product', product.slug);
          fs.mkdirSync(productDir, {recursive: true});
          const renderedHtml = renderStaticProductHtml({
            templateHtml,
            product,
            siteUrl,
            brandName,
            fallbackImage,
            categoryName: categoryMap.get(product.categoryId),
          });
          fs.writeFileSync(path.resolve(productDir, 'index.html'), renderedHtml, 'utf-8');
        }

        const sitemapXml = generateDynamicSitemapXml(
          siteUrl,
          INITIAL_STORE_STATE.categories,
          INITIAL_STORE_STATE.products
        );
        fs.writeFileSync(path.resolve(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
      },
    },
  ],
  build: {
    outDir: 'dist-store',
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
});
