<script lang="ts">
	import Header from "./Header.svelte";
	import Footer from "./Footer.svelte";

	let { children } = $props();
</script>

<div class="flex flex-col min-h-screen min-w-screen bg-zinc-100">
	<Header />
	<div class="flex-1 w-full">
		{@render children()}
	</div>
	<Footer />
</div>
