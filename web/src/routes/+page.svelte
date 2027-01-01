<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { createMessageBoxStore } from '#lib/components/message-box/store/index.ts';
	import dayjs from 'dayjs';
	import CodeRow from './home/CodeRow.svelte';
	import Footer from './dashboard/Footer.svelte';

	const ON_DUTY_HOUR = 9;
	const OFF_DUTY_HOUR = 18;

	const COMMANDS = [
		{ command: 'npm install -g @workerrr/cli', description: '把打工人請回家' },
		{ command: 'workerrr config', description: '告訴他你是誰' },
		{ command: 'workerrr punchIn', description: '打卡' },
		{ command: 'workerrr tcs', description: '看看哪幾天的日報還沒交' }
	];

	const MCP_CONFIG = JSON.stringify(
		{
			mcpServers: {
				workerrr: {
					command: 'npx',
					args: ['-y', '@workerrr/mcp'],
					env: {
						WORKERRR_PUNCH_IN_SYSTEX_ACCOUNT: '帳號（Base64）',
						WORKERRR_PUNCH_IN_SYSTEX_PASSWORD: '密碼（Base64）'
					}
				}
			}
		},
		null,
		2
	);

	const messageBoxStore = createMessageBoxStore();

	let now = $state(dayjs());

	$effect(() => {
		const timer = setInterval(() => (now = dayjs()), 1000);
		return () => clearInterval(timer);
	});

	const remaining = (hour: number) => {
		const minutes = Math.ceil(now.startOf('day').hour(hour).diff(now, 'minute', true));
		const hours = Math.floor(minutes / 60);
		return hours > 0 ? `${hours} 小時 ${minutes % 60} 分` : `${minutes} 分`;
	};

	const duty = $derived.by(() => {
		if (now.day() === 0 || now.day() === 6)
			return { working: false, title: '打工人放假中！', detail: '今天不用打卡，回去躺好' };
		if (now.hour() < ON_DUTY_HOUR)
			return {
				working: false,
				title: '打工人還沒醒！',
				detail: `距離上班還有 ${remaining(ON_DUTY_HOUR)}`
			};
		if (now.hour() < OFF_DUTY_HOUR)
			return {
				working: true,
				title: '打工人上班中！',
				detail: `距離下班還有 ${remaining(OFF_DUTY_HOUR)}`
			};
		return { working: false, title: '打工人下班了！', detail: '還在公司的話，快走' };
	});

	const handleEnterClick = () => {
		if (localStorage.getItem('token') === null) {
			messageBoxStore.push('提示訊息', '請從打工人寄給你的通知信連結登入', [{ text: '確認' }]);
			return;
		}

		goto(resolve('/dashboard'));
	};
</script>

<svelte:head>
	<title>打工人</title>
	<meta name="description" content="打工人幫你打卡、交日報。" />
</svelte:head>

<div class="relative flex min-h-svh flex-col items-center justify-center bg-stone-800 px-8 py-44">
	<p class="absolute top-20 left-8 font-noto text-base font-black text-zinc-200 md:text-xl">
		WORKERRR<br />
		{duty.working ? 'ON' : 'OFF'} DUTY
	</p>

	<div>
		<p
			class="-rotate-12 font-noto text-7xl font-black text-zinc-200 tabular-nums sm:text-8xl md:text-9xl"
		>
			{now.format('HH:mm')}
		</p>
		<h1 class="mt-8 ml-14 font-noto text-2xl font-bold text-zinc-200 md:ml-36 md:text-4xl">
			{duty.title}
		</h1>
		<p class="mt-2 ml-14 font-noto text-sm text-zinc-400 tabular-nums md:ml-36 md:text-base">
			{duty.detail}
		</p>
	</div>

	<div class="mt-16 flex flex-row items-center justify-center gap-4">
		<button
			class="rounded-md border-2 border-zinc-200 bg-zinc-200 px-4 py-1 font-noto text-base text-stone-800 transition-all hover:bg-stone-800 hover:text-zinc-200"
			onclick={handleEnterClick}
		>
			進入打工人
		</button>
		<a
			href="#install"
			class="rounded-md border-2 border-zinc-200 bg-stone-800 px-4 py-1 font-noto text-base text-zinc-200 transition-all hover:bg-zinc-200 hover:text-stone-800"
		>
			安裝 CLI
		</a>
	</div>

	<p
		class="absolute right-8 bottom-20 text-right font-noto text-base font-black text-zinc-200 md:text-xl"
	>
		WORKERRR<br />
		{duty.working ? 'ON' : 'OFF'} DUTY
	</p>
</div>

<div class="bg-zinc-100 font-noto">
	<div class="m-auto flex w-full max-w-screen-xl flex-col gap-16 px-6 pt-24 pb-12">
		<section id="install" class="scroll-mt-12">
			<h2 class="text-2xl font-black text-stone-800">打卡、交日報，一行搞定</h2>
			<p class="mt-2 text-base text-stone-600">裝在自己的電腦上，帳號密碼也存在自己的電腦。</p>
			<div class="mt-6 flex flex-col rounded-xl bg-stone-800 px-6 py-6">
				{#each COMMANDS as { command, description } (command)}
					<CodeRow code={command} {description} />
				{/each}
			</div>
		</section>

		<section>
			<h2 class="text-2xl font-black text-stone-800">懶得打指令，就叫 AI 去做</h2>
			<p class="mt-2 text-base text-stone-600">
				把這段貼進支援 MCP 的 AI 工具，之後說一聲「幫我打卡」就好。
			</p>
			<div class="mt-6 rounded-xl bg-stone-800 px-6 py-6">
				<CodeRow code={MCP_CONFIG} />
			</div>
		</section>
	</div>
	<Footer />
</div>
