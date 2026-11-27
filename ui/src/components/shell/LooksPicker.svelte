<script lang="ts">
  import type { Theme } from "../../lib/bindings";
  import { looks } from "../../lib/looks/looks.svelte";
  import { accents, systemTheme, themes, type Painted } from "../../lib/looks/themes";
  import Icon from "../ui/Icon.svelte";
  import Popover from "../ui/Popover.svelte";
  import Toggle from "../ui/Toggle.svelte";

  const luft = $derived(!!looks.palette);
  const choices = $derived<{ id: Theme; name: string; halves: Painted[] }[]>([
    { id: "system", name: luft ? "Luft" : "System", halves: [systemTheme("dark", luft), systemTheme("light", luft)] },
    ...themes.map((theme) => ({ ...theme, halves: [theme.id] })),
  ]);
</script>

<Popover align="right" width={324} class="h-full">
  {#snippet trigger(toggle)}
    <button type="button" aria-label="Appearance" class="no-drag flex h-full w-[46px] items-center justify-center text-paper-2 transition-colors duration-150 hover:bg-ink-3 hover:text-paper" onclick={toggle}>
      <Icon name="looks" size={17} />
    </button>
  {/snippet}
  {#snippet children()}
    <h2 class="mb-2.5 text-[13px] text-paper-2">Theme</h2>
    <div class="grid grid-cols-3 gap-x-2 gap-y-3">
      {#each choices as choice (choice.id)}
        {@const chosen = looks.looks.theme === choice.id}
        <button type="button" aria-pressed={chosen} class="group flex flex-col gap-1.5 text-left" onclick={() => looks.change((current) => (current.theme = choice.id))}>
          <span class="rounded-[13px] border-2 p-0.5 transition-colors duration-150 {chosen ? 'border-accent' : 'border-transparent group-hover:border-line-strong'}">
            <span class="flex h-14 overflow-hidden rounded-[9px]">
              {#each choice.halves as half (half)}
                <span data-theme={half} class="flex flex-1 items-end justify-between gap-1.5 bg-ink p-2">
                  <span class="flex min-w-0 flex-1 flex-col gap-1">
                    <span class="h-1.5 w-full max-w-7 rounded-full bg-paper"></span>
                    <span class="h-1.5 w-3/5 max-w-4 rounded-full bg-paper-4"></span>
                  </span>
                  <span class="size-3 shrink-0 rounded-full bg-accent"></span>
                </span>
              {/each}
            </span>
          </span>
          <span class="pl-1 text-[12px] transition-colors duration-150 {chosen ? 'text-paper' : 'text-paper-3 group-hover:text-paper-2'}">{choice.name}</span>
        </button>
      {/each}
    </div>

    <h2 class="mt-5 mb-2.5 text-[13px] text-paper-2">Accent</h2>
    <div class="flex items-center justify-between">
      {#each [null, ...accents] as accent (accent)}
        {@const chosen = looks.looks.accent === accent}
        <button
          type="button"
          aria-label={accent ?? "The theme's own"}
          aria-pressed={chosen}
          class="relative size-7 rounded-full outline-2 outline-offset-2 transition-[outline-color,scale] duration-150 active:scale-90 {chosen ? 'outline-paper' : 'outline-transparent hover:outline-line-strong'}"
          style="background:{accent ?? 'var(--theme-accent)'}"
          onclick={() => looks.change((current) => (current.accent = accent))}
        >
          {#if !accent}<span class="absolute inset-[9px] rounded-full bg-ink-4"></span>{/if}
        </button>
      {/each}
    </div>

    <div class="mt-5 flex items-center justify-between gap-4">
      <span class="text-[13px] text-paper-2">Tint from the cover</span>
      <Toggle checked={looks.looks.cover} label="Tint from the cover" onchange={(on) => looks.change((current) => (current.cover = on))} />
    </div>
  {/snippet}
</Popover>
