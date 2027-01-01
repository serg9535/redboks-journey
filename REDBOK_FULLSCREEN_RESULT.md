# Redbok 1.20 — full-screen interface

Base: P25 e62266bd6448e5091d1d5f2aee387cf1cd4c30b5 (1.19). No changes to vocab, assets, combat rules, persistence, or application ID.

- Android: immersive system bars with swipe-to-reveal.
- World: responsive expanded viewport without sprite distortion; compact directional overlay; gear opens pause/menu with existing map actions, zoom and pixel/2.5D switch. Parent controls retain PIN and expiration lock.
- Battle: expanded background, previous 960×640 layout frame centered in the viewport. Other fixed-layout lessons and overlays remain intact.

Verification: 219/219 Node tests; Vite; Chrome 844×390 and 390×844, actual directional movement, menu/style/zoom, inventory transition/resume, rotation, battle and correct answer touch; no page errors. Native Gradle build successful, all 521 dist files match packaged assets. App ID io.github.serg9535.redbok, versionCode 21 versionName 1.20, same debug signer as 1.19. APK SHA256 e38c2e8a2a61662b4cb4e0fd29b3433bb85088ad9e3ed124fd8467f07fbb55ec. Physical Android test pending. No web deployment.
