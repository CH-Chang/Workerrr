<script>
	import '../app.css';
	import MessageBox from '#lib/components/message-box/components/MessageBox.svelte'
	import Spinner from '#lib/components/spinner/components/Spinner.svelte'

	let { children } = $props()
</script>

<div>
	{@render children()}
	<MessageBox />
	<Spinner />
</div>

<style>
</style>
