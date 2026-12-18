# Paddock — Identidade Visual e Kit de Splash/Ícones

Arte oficial da marca, splash e ícones PWA do **Paddock**, integrada e atualizada para o logotipo **PADDOCK**.

- **Paleta:** fundo `#0B0D12`, vermelho `#D6232A`, luz acesa `#FF3B3B`.
- **Originalidade (A12):** 100% original, visão única de cockpit, sem marcas, logos ou patrocinadores reais.
- **Rasterização:** gerada com `Microsoft Edge Headless` (`--headless=new --screenshot`) e `Pillow (PIL)` para verificação/ajuste exato de dimensões.
- **Tipografia:** o texto do logo está convertido em curvas nos SVGs (não depende de fonte). As fontes de interface (`Orbitron` e `Barlow Condensed`) não acompanham este kit e seguem como pendência.

---

## Estrutura de Pastas

- `assets/brand/` — SVGs de produção:
  - `logo.svg`, `emblem.svg`, `emblem-maskable.svg`
  - `splash-scene.svg` — cena do cockpit para o fundo da splash (`preserveAspectRatio="xMidYMid slice"`)
  - `splash-lights.svg` — 5 luzes de largada (`#lamp-1` … `#lamp-5`)
  - `rotate-hint.svg` — ícone do aviso "Gire o celular"
- `assets/icons/` — ícones PWA e favicons (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon-180.png`, `favicon-32.png`, `favicon-48.png`, `favicon.svg`).
- `assets/splash/` — 22 imagens `apple-touch-startup-image` (11 aparelhos iOS × retrato e paisagem) + `splash-fundo-1920x1080.png`.
- `design/brand/` — fontes vetoriais originais (SVGs).
- `design/screens/` — 6 imagens de preview do kit (4 estados da splash, tela "gire o celular" e `folha-de-contato.png`).

---

## Como Usar na Splash do Jogo

1. **Pré-splash sem tela preta:** mantenha `<body>` com `background: #0B0D12` e o logo inline no HTML antes do JavaScript carregar.
2. **Camadas da splash:**
   - Fundo: `assets/brand/splash-scene.svg` com `preserveAspectRatio="xMidYMid slice"`.
   - Marca: `assets/brand/logo.svg` com fade.
   - Luzes: `assets/brand/splash-lights.svg` **inline no HTML**; para acender cada luz em sequência (0,4 s cada), adicione a classe `lit` em `#lamp-1`, `#lamp-2`, `#lamp-3`, `#lamp-4`, `#lamp-5`. Em `prefers-reduced-motion: reduce`, acenda todas de uma vez.
3. **Aviso de orientação:** use `assets/brand/rotate-hint.svg` na tela "Gire o celular".

---

## `manifest.webmanifest`

```json
{
  "name": "Paddock",
  "short_name": "Paddock",
  "display": "fullscreen",
  "orientation": "landscape",
  "background_color": "#0B0D12",
  "theme_color": "#0B0D12",
  "icons": [
    { "src": "assets/icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "assets/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "assets/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

---

## `<head>` do `index.html` e Tags `apple-touch-startup-image`

```html
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="assets/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="assets/icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="assets/icons/apple-touch-icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#0B0D12">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">

<!-- iPhone 16 Pro Max -->
<link rel="apple-touch-startup-image" media="(device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="assets/splash/ios-portrait-1320x2868.png">
<link rel="apple-touch-startup-image" media="(device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" href="assets/splash/ios-landscape-2868x1320.png">
<!-- iPhone 16 Pro -->
<link rel="apple-touch-startup-image" media="(device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="assets/splash/ios-portrait-1206x2622.png">
<link rel="apple-touch-startup-image" media="(device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" href="assets/splash/ios-landscape-2622x1206.png">
<!-- iPhone 15 Pro Max, 15 Plus, 16 Plus, 14 Pro Max -->
<link rel="apple-touch-startup-image" media="(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="assets/splash/ios-portrait-1290x2796.png">
<link rel="apple-touch-startup-image" media="(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" href="assets/splash/ios-landscape-2796x1290.png">
<!-- iPhone 15, 15 Pro, 16, 14 Pro -->
<link rel="apple-touch-startup-image" media="(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="assets/splash/ios-portrait-1179x2556.png">
<link rel="apple-touch-startup-image" media="(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" href="assets/splash/ios-landscape-2556x1179.png">
<!-- iPhone 14, 13, 13 Pro, 12, 12 Pro -->
<link rel="apple-touch-startup-image" media="(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="assets/splash/ios-portrait-1170x2532.png">
<link rel="apple-touch-startup-image" media="(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" href="assets/splash/ios-landscape-2532x1170.png">
<!-- iPhone 14 Plus, 13 Pro Max, 12 Pro Max -->
<link rel="apple-touch-startup-image" media="(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="assets/splash/ios-portrait-1284x2778.png">
<link rel="apple-touch-startup-image" media="(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" href="assets/splash/ios-landscape-2778x1284.png">
<!-- iPhone 13 mini, 12 mini, 11 Pro, XS, X -->
<link rel="apple-touch-startup-image" media="(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="assets/splash/ios-portrait-1125x2436.png">
<link rel="apple-touch-startup-image" media="(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" href="assets/splash/ios-landscape-2436x1125.png">
<!-- iPhone 11 Pro Max, XS Max -->
<link rel="apple-touch-startup-image" media="(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="assets/splash/ios-portrait-1242x2688.png">
<link rel="apple-touch-startup-image" media="(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" href="assets/splash/ios-landscape-2688x1242.png">
<!-- iPhone 11, XR -->
<link rel="apple-touch-startup-image" media="(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="assets/splash/ios-portrait-828x1792.png">
<link rel="apple-touch-startup-image" media="(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: landscape)" href="assets/splash/ios-landscape-1792x828.png">
<!-- iPhone 8 Plus -->
<link rel="apple-touch-startup-image" media="(device-width: 414px) and (device-height: 736px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" href="assets/splash/ios-portrait-1242x2208.png">
<link rel="apple-touch-startup-image" media="(device-width: 414px) and (device-height: 736px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" href="assets/splash/ios-landscape-2208x1242.png">
<!-- iPhone SE, 8 -->
<link rel="apple-touch-startup-image" media="(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" href="assets/splash/ios-portrait-750x1334.png">
<link rel="apple-touch-startup-image" media="(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: landscape)" href="assets/splash/ios-landscape-1334x750.png">
```
