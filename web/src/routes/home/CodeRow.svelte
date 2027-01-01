<script lang="ts">
	interface Props {
		code: string;
		description?: string;
	}

	let { code, description }: Props = $props();

	let label = $state('複製');
	let timer: ReturnType<typeof setTimeout> | undefined;

	const handleCopyClick = async () => {
		try {
			await navigator.clipboard.writeText(code);
			label = '已複製';
		} catch {
			label = '複製失敗';
		}

		clearTimeout(timer);
		timer = setTimeout(() => (label = '複製'), 2000);
	};
</script>

<div class="flex flex-row items-start gap-4 py-2">
	<div class="flex min-w-0 flex-1 flex-col gap-x-6 md:flex-row md:items-center">
		<pre class="overflow-x-auto py-1 font-mono text-sm text-zinc-200 md:flex-1">{code}</pre>
		{#if description}
			<p class="text-sm text-zinc-400">{description}</p>
		{/if}
	</div>
	<button
		class="w-20 shrink-0 rounded-lg bg-zinc-200 py-1 text-sm text-stone-800 transition-all hover:bg-zinc-300 active:bg-zinc-400"
		aria-live="polite"
		onclick={handleCopyClick}
	>
		{label}
	</button>
</div>
