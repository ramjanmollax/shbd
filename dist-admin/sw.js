/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "2834bf2eb0fa323d56ad738f85877753"
  }, {
    "url": "pwa-512x512.png",
    "revision": "e8ebd1aa6c337ed0d982d07a6c016aa3"
  }, {
    "url": "pwa-192x192.png",
    "revision": "f6dfcdc23807403860eba430b0335c17"
  }, {
    "url": "index.html",
    "revision": "bf7b3f08b24e6dc1023cb45b4373c7c7"
  }, {
    "url": "icon.svg",
    "revision": "fe039cdd742c36f87fcb4cd14503acdf"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "b85371185aab05cafb1a34777038628f"
  }, {
    "url": "assets/index-Ds4FvLj4.css",
    "revision": null
  }, {
    "url": "assets/index-08O4yrTS.js",
    "revision": null
  }, {
    "url": "assets/AdminShell-D0s9DMnH.js",
    "revision": null
  }, {
    "url": "assets/aistudio/image_8f569796.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-08_223106_6a407f15.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-08_222724_39ce6c62.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-08_222310_82a36870.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-08_221309_e69e6e3e.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-08_221301_34735529.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-08_221253_809c6ca0.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-08_220603_e1866344.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-08_213226_4fac19ba.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-08_212502_58d78004.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-08_211429_12d3edbc.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-12-08_211247_8c23d867.png",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "b85371185aab05cafb1a34777038628f"
  }, {
    "url": "icon.svg",
    "revision": "fe039cdd742c36f87fcb4cd14503acdf"
  }, {
    "url": "pwa-192x192.png",
    "revision": "f6dfcdc23807403860eba430b0335c17"
  }, {
    "url": "pwa-512x512.png",
    "revision": "e8ebd1aa6c337ed0d982d07a6c016aa3"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "2834bf2eb0fa323d56ad738f85877753"
  }, {
    "url": "manifest.webmanifest",
    "revision": "99e0ddc4f92cee63488ce14e3b8aa124"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
