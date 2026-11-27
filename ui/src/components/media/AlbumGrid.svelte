<script lang="ts">
  import type { Album } from "../../lib/stores/library.svelte";
  import { ui } from "../../lib/stores/ui.svelte";
  import { player } from "../../lib/stores/player.svelte";
  import Cover from "./Cover.svelte";
  import Icon from "../ui/Icon.svelte";
  import { fly } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { motion } from "../../lib/motion";

  let { albums }: { albums: Album[] } = $props();

  function play(album: Album, event: MouseEvent) {
    event.stopPropagation();
    void player.play(album.songs.map((song) => song.id), 0, { type: "album", key: album.key });
  }
</script>

<div class="grid grid-cols-[repeat(auto-fit,176px)] justify-center gap-x-6 gap-y-8">
  {#each albums as album, index (album.key)}
    <div
      in:fly={{ y: 14, duration: motion(320), delay: motion(Math.min(index, 18) * 22), easing: cubicOut }}
      role="button"
      tabindex="0"
      class="group flex min-w-0 flex-col gap-2.5 text-left"
      onclick={() => ui.go({ view: "album", key: album.key })}
      onkeydown={(event) => event.key === "Enter" && ui.go({ view: "album", key: album.key })}
    >
      <div class="relative">
        <Cover cover={album.cover} label={album.title} size="fill" large class="rounded-2xl! transition duration-300 ease-out-soft group-hover:-translate-y-1 group-hover:shadow-[0_18px_44px] shadow-shade/50 group-active:scale-[0.98]" />
        <button
          type="button"
          aria-label="Play {album.title}"
          class="absolute right-2.5 bottom-2.5 flex size-10 translate-y-1 items-center justify-center rounded-full bg-accent text-on-accent opacity-0 shadow-[0_6px_20px] shadow-shade/45 transition duration-200 group-hover:translate-y-0 group-hover:opacity-100 active:scale-90"
          onclick={(event) => play(album, event)}
        >
          <Icon name="play" size={18} />
        </button>
      </div>
      <div class="min-w-0">
        <div class="truncate text-[14px] font-medium">{album.title}</div>
        <div class="truncate text-[13px] text-paper-3">{album.artist}{album.year ? ` · ${album.year}` : ""}</div>
      </div>
    </div>
  {/each}
</div>
