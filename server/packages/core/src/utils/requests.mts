import { CookieJar, Cookie } from 'tough-cookie'
import { createLogger } from './logger.mjs'

const logger = createLogger('http')

const withoutQuery = (url: string): string => url.split('?')[0]

const timedFetch = async (method: string, url: string, init: RequestInit): Promise<Response> => {
	const start = Date.now()
	try {
		const response = await fetch(url, init)
		logger.debug(`${method} ${withoutQuery(url)}`, { status: response.status, ms: Date.now() - start })
		return response
	} catch (e) {
		const cause = (e as { cause?: { code?: string } }).cause?.code
		logger.error(`${method} ${withoutQuery(url)} failed`, { error: e instanceof Error ? e.message : String(e), cause, ms: Date.now() - start })
		throw e
	}
}

export const get = async (jar: CookieJar, url: string, headers?: Record<string, string>): Promise<ReturnType<typeof fetch>> => {
	const cookies = await jar.getCookies(url)
	const cookie = cookies.map(c => `${c.key}=${c.value}`).join('; ')

	headers = {
		...(headers ?? {}),
		...(cookie === '' ? {} : { Cookie: cookie }),
	}

	const response = await timedFetch(
		'GET',
		url,
		{
			method: 'get',
			headers: headers,
			redirect: 'manual'
		})

	const responseHeader = response.headers
	const responseHeaderSetCookies = responseHeader.getSetCookie()
	for (const responseHeaderSetCookie of responseHeaderSetCookies) {
		const parsedResponseHeaderSetCookie = Cookie.parse(responseHeaderSetCookie)
		if (parsedResponseHeaderSetCookie !== undefined) {
			await jar.setCookie(responseHeaderSetCookie, url)
		}
	}

	return response
}

export const post = async (jar: CookieJar, url: string, data?: string, headers?: Record<string, string>): Promise<ReturnType<typeof fetch>> => {
	const cookies = await jar.getCookies(url)
	const cookie = cookies.map(c => `${c.key}=${c.value}`).join('; ')

	headers = {
		...(headers ?? {}),
		...(cookie === '' ? {} : { Cookie: cookie })
	}

	const response = await timedFetch(
		'POST',
		url,
		{
			method: 'post',
			body: data,
			headers: headers,
			redirect: 'manual'
		})

	const responseHeader = response.headers
	const responseHeaderSetCookies = responseHeader.getSetCookie()
	for (const responseHeaderSetCookie of responseHeaderSetCookies) {
		const parsedResponseHeaderSetCookie = Cookie.parse(responseHeaderSetCookie)
		if (parsedResponseHeaderSetCookie !== undefined) {
			await jar.setCookie(responseHeaderSetCookie, url)
		}
	}

	return response
}
