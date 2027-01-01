import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_BASE_URL: { public: true, static: true },
	PUBLIC_RSA_PUBLIC_KEY: { public: true, static: true }
});
