import { events as systemEvents, system, type SystemAppearance } from "@lantharos/sabine";
import { untrack } from "svelte";
import { commands, events, type Looks, type Palette } from "../bindings";
import { coverUrl } from "../media";
import { player } from "../stores/player.svelte";
import { accentFrom } from "./cover";
import { lightThemes, night, systemTheme, type Painted, type Scheme } from "./themes";

const kebab = (role: string) => role.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

class LooksStore {
  looks = $state<Looks>({ theme: "ink", accent: null, cover: true });
  palette = $state.raw<Palette | null>(null);
  scheme = $state<Scheme>("dark");
  /** Whether the desktop's corners are square. */
  square = $state(false);
  /** Bumps whenever the colours change, so canvases know to repaint. */
  painted = $state(0);
  #systemAccent = $state<string | null>(null);
  #coverAccent = $state<string | null>(null);
  #saving: ReturnType<typeof setTimeout> | null = null;

  theme = $derived<Painted>(this.looks.theme === "system" ? systemTheme(this.scheme, !!this.palette) : this.looks.theme);
  light = $derived(lightThemes.includes(this.theme));
  night = $derived(night(this.theme));
  /** Following Luft takes its square corners into the interface too. */
  squared = $derived(this.square && this.looks.theme === "system");
  accent = $derived(
    (this.looks.cover ? this.#coverAccent : null) ??
      this.looks.accent ??
      (this.looks.theme === "system" && !this.palette ? this.#systemAccent : null),
  );

  async start() {
    const [state, appearance] = await Promise.all([commands.looksGet(), system.appearance()]);
    this.looks = state.looks;
    this.palette = state.palette;
    this.square = state.square;
    this.#follow(appearance);
    events.looksPalette((palette) => (this.palette = palette));
    events.looksCorners((square) => (this.square = square));
    systemEvents.appearanceChanged((appearance) => this.#follow(appearance));
    $effect.root(() => {
      $effect(() => this.#paintPalette());
      $effect(() => this.#paint());
      $effect(() => this.#readCover());
    });
  }

  change(update: (looks: Looks) => void) {
    update(this.looks);
    if (this.#saving) clearTimeout(this.#saving);
    const looks = $state.snapshot(this.looks);
    this.#saving = setTimeout(() => void commands.looksSet({ looks }), 60);
  }

  #follow({ colorScheme, accentColor }: SystemAppearance) {
    this.scheme = colorScheme;
    this.#systemAccent = accentColor;
  }

  #paintPalette() {
    const root = document.documentElement.style;
    for (const scheme of ["light", "dark"] as const) {
      for (const [role, colour] of Object.entries(this.palette?.[scheme] ?? {})) root.setProperty(`--kestrel-${scheme}-${kebab(role)}`, colour);
    }
    this.#repainted();
  }

  #paint() {
    const root = document.documentElement;
    root.dataset.theme = this.theme;
    root.toggleAttribute("data-square", this.squared);
    if (this.accent) root.style.setProperty("--chosen-accent", this.accent);
    else root.style.removeProperty("--chosen-accent");
    this.#repainted();
  }

  #repainted() {
    untrack(() => this.painted++);
  }

  #readCover() {
    const url = this.looks.cover ? coverUrl(player.song?.cover, true) : null;
    if (!url) {
      this.#coverAccent = null;
      return;
    }
    void accentFrom(url).then((colour) => {
      if (url === coverUrl(player.song?.cover, true)) this.#coverAccent = colour;
    });
  }
}

export const looks = new LooksStore();
