# SABI HTML PUBLISHER

Platformë për publikim real të faqeve HTML në Cloudflare Workers + R2.

## Çfarë përfshihet
- `public/index.html`: panel responsive për iPhone, editor HTML dhe ngarkim HTML/ZIP.
- `src/worker.js`: API, autentikim admin, ruajtje R2, shërbim publik i faqeve dhe fshirje projektesh.
- `wrangler.toml`: konfigurimi i Worker + assets + R2.

## Kërkesat
- Llogari Cloudflare.
- R2 aktiv (mund të kërkojë aktivizim faturimi; kontrollo çmimet aktuale të Cloudflare).
- Node.js + Wrangler për deploy-in fillestar. Pasi publikohet, paneli përdoret nga Safari në iPhone.

## Instalimi fillestar
1. Krijo një bucket R2 me emrin `sabi-html-publisher-sites`.
2. Instalo Wrangler në kompjuter ose përdor GitHub Codespaces:
   `npm install -g wrangler`
3. Hyr: `wrangler login`
4. Vendos një fjalëkalim të fortë:
   `wrangler secret put ADMIN_PASSWORD`
5. Nga folderi i projektit ekzekuto:
   `wrangler deploy`
6. Hap URL-në `https://sabi-html-publisher.<account>.workers.dev` në Safari.

## Përdorimi nga iPhone
- Hape URL-në e Worker në Safari.
- Vendos `ADMIN_PASSWORD` që konfigurove.
- Ngjit HTML ose ngarko `.html` / `.zip`.
- Shtyp Publish. Linku publik do të jetë `https://...workers.dev/p/<slug>/`.
- Për ta vendosur si ikonë: Safari → Share → Add to Home Screen.

## Kufizime / shënime
- ZIP-i zgjerohet në pajisje përmes JSZip CDN; interneti kërkohet për këtë bibliotekë.
- Maksimumi 150 skedarë dhe 25 MB për publikim në këtë version.
- Projekti duhet të ketë `index.html` në root ose në një folder të vetëm të brendshëm.
- Emri kthehet në slug. Dy projekte me të njëjtin emër do të zëvendësojnë njëri-tjetrin. Përdor emra unikë.
- Kjo platformë publikon faqe statike HTML/CSS/JS. Nuk ekzekuton backend-in e projektit të ngarkuar.
- Përditësohet duke publikuar sërish të njëjtin emër.
