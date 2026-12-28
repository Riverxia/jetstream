# Jetstream

Jetstream is a static Scramjet browser interface intended for GitHub Pages. It
does not run a proxy server: configure it with the Wisp WebSocket endpoint you
want to use from **Wisp settings**. The endpoint is saved in this browser.

## Deploy to GitHub Pages

The workflow in `.github/workflows/pages.yml` builds and deploys the site when
changes are pushed to `main`. In the repository's **Settings → Pages**, set the
build and deployment source to **GitHub Actions**. The workflow builds the
Scramjet runtime assets and publishes them with the site.

On the published site, enter a Wisp endpoint and a URL to browse. Since GitHub
Pages uses HTTPS, remote Wisp endpoints need to support secure WebSockets
(`wss://`). A local `ws://` endpoint may be used for local development.

## Local development

```sh
npm ci
npm run dev
```

Create a production build with `npm run build`; the static site is written to
`dist/`.