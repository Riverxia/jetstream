import { defaultConfig } from "@mercuryworkshop/scramjet";
import {
  config as defaultControllerConfig,
  Controller,
} from "@mercuryworkshop/scramjet-controller";
import LibcurlClient from "@mercuryworkshop/libcurl-transport";
import "./style.css";

const baseUrl = new URL(import.meta.env.BASE_URL, location.href);
const basePath = baseUrl.pathname;
const addressInput = document.querySelector("#address");
const browser = document.querySelector("#browser");
const status = document.querySelector("#status");
const settings = document.querySelector("#settings");
const settingsToggle = document.querySelector("#settings-toggle");
const wispInput = document.querySelector("#wisp-url");
const savedWisp = localStorage.getItem("jetstream.wisp-url");

let controller;
let frame;
let starting;

addressInput.value = "https://example.com";
wispInput.value = savedWisp || "";

function normalizeWispUrl(value) {
  let input = value.trim();
  if (!input) throw new TypeError("Enter a Wisp server URL.");
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(input) && !/^wss?:\/\//i.test(input)) {
    throw new TypeError("Wisp URLs must use ws:// or wss://.");
  }
  if (!/^wss?:\/\//i.test(input)) {
    input = `${location.protocol === "https:" ? "wss:" : "ws:"}//${input}`;
  }

  const url = new URL(input);
  if (!["ws:", "wss:"].includes(url.protocol)) {
    throw new TypeError("Wisp URLs must use ws:// or wss://.");
  }
  if (url.username || url.password || url.hash) {
    throw new TypeError("Wisp URLs cannot contain credentials or a fragment.");
  }
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  return url.href;
}

function normalizeAddress(value) {
  const input = value.trim();
  if (!input) throw new TypeError("Enter a website URL or search.");
  if (/\s/.test(input) || (!input.includes(".") && !input.startsWith("localhost"))) {
    return `https://www.google.com/search?q=${encodeURIComponent(input)}`;
  }

  const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(input) ? input : `https://${input}`);
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new TypeError("Only HTTP and HTTPS addresses are supported.");
  }
  return url.href;
}

async function createController(wispUrl) {
  if (controller) {
    controller.setTransport(new LibcurlClient({ wisp: wispUrl }));
    return;
  }
  if (starting) return starting;

  starting = (async () => {
    const scope = new URL(basePath, location.origin).href;
    const script = new URL("sw.js", scope).href;
    const registration = await navigator.serviceWorker.register(script, { scope });
    await navigator.serviceWorker.ready;
    const serviceworker = navigator.serviceWorker.controller || registration.active;
    if (!serviceworker) throw new Error("The Scramjet service worker did not activate.");

    controller = new Controller({
      serviceworker,
      transport: new LibcurlClient({ wisp: wispUrl }),
      config: {
        ...defaultControllerConfig,
        prefix: `${basePath}~/sj/`,
        scramjetPath: `${basePath}scramjet/scramjet.js`,
        injectPath: `${basePath}controller/controller.inject.js`,
        wasmPath: `${basePath}scramjet/scramjet.wasm`,
      },
      scramjetConfig: defaultConfig,
    });
    await controller.wait();
    frame = controller.createFrame(browser);
  })();

  try {
    await starting;
  } finally {
    starting = undefined;
  }
}

document.querySelector("#address-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const address = normalizeAddress(addressInput.value);
    const wispUrl = normalizeWispUrl(wispInput.value);
    status.textContent = "Connecting to Wisp…";
    await createController(wispUrl);
    localStorage.setItem("jetstream.wisp-url", wispUrl);
    wispInput.value = wispUrl;
    frame.go(address);
    status.textContent = `Connected to ${new URL(wispUrl).host}`;
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : "Could not connect.";
  }
});

document.querySelector("#wisp-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const wispUrl = normalizeWispUrl(wispInput.value);
    status.textContent = "Connecting to Wisp…";
    await createController(wispUrl);
    localStorage.setItem("jetstream.wisp-url", wispUrl);
    wispInput.value = wispUrl;
    settings.hidden = true;
    settingsToggle.setAttribute("aria-expanded", "false");
    const address = normalizeAddress(addressInput.value);
    frame.go(address);
    status.textContent = `Connected to ${new URL(wispUrl).host}`;
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : "Could not connect.";
  }
});

settingsToggle.addEventListener("click", () => {
  settings.hidden = !settings.hidden;
  settingsToggle.setAttribute("aria-expanded", String(!settings.hidden));
  if (!settings.hidden) wispInput.focus();
});

if (savedWisp) {
  status.textContent = "Saved Wisp server. Enter an address and press Go.";
}
