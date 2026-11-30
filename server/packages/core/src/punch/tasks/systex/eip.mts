import { CookieJar } from 'tough-cookie'
import { EIP_BASE_URL } from './share.mjs'
import urlParse from 'url-parse'
import qs from 'qs'
import * as requests from '../../../utils/requests.mjs'
import * as cheerio from 'cheerio'
import { createLogger } from '../../../utils/logger.mjs'

const logger = createLogger('eip')

const prepareLoginData = async (jar: CookieJar, punchInAccount: string, punchInPassword: string): Promise<string> => {
	const response = await requests.get(jar, `${EIP_BASE_URL}/UOF/Login.aspx?ReturnUrl=/UOF/`, { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36' })
	const content = await response.text()

	const $ = cheerio.load(content)

	const scriptManager1 = 'UpdatePanel1|btnSubmit'
	const ddiCulture = 'zh-TW'
	const txtAccount2 = ''
	const lastFocus = ''
	const eventTarget = ''
	const eventArgument = ''
	const txtAccount = punchInAccount
	const txtPwd = punchInPassword
	const asyncPost = 'true'
	const btnSubmit = '登入'
	const viewState = $('input[name="__VIEWSTATE"]').val() as string
	const viewStateGenerator = $('input[name="__VIEWSTATEGENERATOR"]').val() as string
	const viewStateEncrypted = $('input[name="__VIEWSTATEENCRYPTED"]').val() as string
	const eventValidation = $('input[name="__EVENTVALIDATION"]').val() as string
	const hdFlag = $('input[name="hdflag"]').val() as string
	const hfIsAdAuth = $('input[name="hfIsAdAuth"]').val() as string
	const hfUserGuid = ''
	const hfIsDownloadComplete = $('input[name="hfIsDownloadComplete"]').val() as string || '0'

	let scriptManager1TSM = ''

	$('script').each((idx, elem) => {
		const scriptSrc = $(elem).attr('src')
		if (scriptSrc === undefined) return true

		const parsedScriptSrc = urlParse(scriptSrc)
		const parsedScriptSrcQuery = qs.parse(parsedScriptSrc.query, { ignoreQueryPrefix: true })

		const parsedScriptSrcQueryKeys = Object.keys(parsedScriptSrcQuery)
		if (!parsedScriptSrcQueryKeys.includes('_TSM_CombinedScripts_')) return true

		scriptManager1TSM = parsedScriptSrcQuery['_TSM_CombinedScripts_'] as string
	})

	const data = {
		'ScriptManager1': scriptManager1,
		'ScriptManager1_TSM': scriptManager1TSM,
		'__EVENTTARGET': eventTarget,
		'__EVENTARGUMENT': eventArgument,
		'__LASTFOCUS': lastFocus,
		'__VIEWSTATE': viewState,
		'__VIEWSTATEGENERATOR': viewStateGenerator,
		'__VIEWSTATEENCRYPTED': viewStateEncrypted,
		'__EVENTVALIDATION': eventValidation,
		'ddlCulture': ddiCulture,
		'txtAccount': txtAccount,
		'txtPwd': txtPwd,
		'txtAccount2': txtAccount2,
		'hdflag': hdFlag,
		'hfIsAdAuth': hfIsAdAuth,
		'hfUserGuid': hfUserGuid,
		'hfIsDownloadComplete': hfIsDownloadComplete,
		'__ASYNCPOST': asyncPost,
		'btnSubmit': btnSubmit
	}

	return qs.stringify(data)
}

const prepareLoginHeaders = (): Record<string, string> => {
	return {
		'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
		'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
	}
}

const prepareAuthHeaders = (): Record<string, string> => {
	return {
		'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
	}
}

// 不可帶 ddlCulture，否則會被 EIP 事件驗證拒絕
const prepareOverLoginData = async (jar: CookieJar, loginData: string, loginResponseText: string): Promise<string> => {
	const parsed = qs.parse(loginData, { ignoreQueryPrefix: true })

	const scriptManager1 = 'UpdatePanel1|btnSubmit'
	const scriptManager1TSM = parsed['ScriptManager1_TSM'] as string
	const eventTarget = ''
	const eventArgument = ''
	const lastFocus = ''
	const viewState = new RegExp('__VIEWSTATE\\|([^|]+)').exec(loginResponseText)?.[1]
	const viewStateGenerator = 'C873A585'
	const viewStateEncrypted = ''
	const eventValidation = new RegExp('__EVENTVALIDATION\\|([^|]+)').exec(loginResponseText)?.[1]
	const txtAccount = parsed['txtAccount'] as string
	const txtPwd = ''
	const txtAccount2 = ''
	const hdflag = 'false'
	const hfIsAdAuth = 'true'
	const hfIsDownloadComplete = '0'
	const hfUserGuid = new RegExp('<input type=\\"hidden\\" name=\\"hfUserGuid\\" id=\\"hfUserGuid\\" value=\\"(.*)\\" />').exec(loginResponseText)?.[1]
	const asyncPost = 'true'
	const btnRemoveRepeatLogin = '確定'

	const data = {
		'ScriptManager1': scriptManager1,
		'ScriptManager1_TSM': scriptManager1TSM,
		'__EVENTTARGET': eventTarget,
		'__EVENTARGUMENT': eventArgument,
		'__LASTFOCUS': lastFocus,
		'__VIEWSTATE': viewState,
		'__VIEWSTATEGENERATOR': viewStateGenerator,
		'__VIEWSTATEENCRYPTED': viewStateEncrypted,
		'__EVENTVALIDATION': eventValidation,
		'txtAccount': txtAccount,
		'txtPwd': txtPwd,
		'txtAccount2': txtAccount2,
		'hdflag': hdflag,
		'hfIsAdAuth': hfIsAdAuth,
		'hfUserGuid': hfUserGuid,
		'hfIsDownloadComplete': hfIsDownloadComplete,
		'__ASYNCPOST': asyncPost,
		'btnRemoveRepeatLogin': btnRemoveRepeatLogin
	}

	return qs.stringify(data)
}

const prepareOverLoginHeaders = (): Record<string, string> => {
	return {
		'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
		'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
	}
}

const login = async (jar: CookieJar, punchInAccount: string, punchInPassword: string): Promise<{ success: boolean, memo: string }> => {
	const loginData = await prepareLoginData(jar, punchInAccount, punchInPassword)
	const loginHeaders = prepareLoginHeaders()
	const loginResponse = await requests.post(jar, `${EIP_BASE_URL}/UOF/Login.aspx?ReturnUrl=/UOF`, loginData, loginHeaders)
	const loginResponseText = await loginResponse.text()

	if (loginResponse.status !== 200) {
		return { success: false, memo: `EIP登入回傳非200的狀態碼(${loginResponse.status})` }
	}

	if (!loginResponseText.includes('Authentication.aspx'))
	{
		if (/captchaImage|Captcha\.aspx|txtCaptcha/i.test(loginResponseText)) {
			return { success: false, memo: 'EIP要求輸入圖形驗證碼(可能登入失敗太多次)，請先到EIP網頁登入一次後再試' }
		}

		const repeat = /openRepeatLoginDialog\('([^']*)',\s*'([^']*)'\)/.exec(loginResponseText)
		if (repeat === null) {
			return { success: false, memo: 'EIP登入失敗，請確認帳號密碼' }
		}
		logger.info('帳號已在其他裝置登入，嘗試踢除', { ip: repeat[1], time: repeat[2] })

		const overLoginData = await prepareOverLoginData(jar, loginData, loginResponseText)
		const overLoginHeaders = prepareOverLoginHeaders()
		const overLoginResponse = await requests.post(jar, `${EIP_BASE_URL}/UOF/Login.aspx?ReturnUrl=/UOF`, overLoginData, overLoginHeaders)
		const overLoginResponseText = await overLoginResponse.text()

		if (overLoginResponse.status !== 200) {
			return { success: false, memo: `EIP重複登入回傳非200的狀態碼(${overLoginResponse.status})` }
		}

		if (!overLoginResponseText.includes('Authentication.aspx')) {
			logger.warn('踢除失敗', { error: /\|error\|(\d+)\|/.exec(overLoginResponseText)?.[1] })
			return { success: false, memo: `EIP帳號已在其他裝置登入(IP ${repeat[1]}，${repeat[2]})，自動踢除失敗，請先登出該裝置的EIP後再試` }
		}
		logger.info('踢除成功')
	}

	const authHeaders = prepareAuthHeaders()
	const authResponse = await requests.get(jar, `${EIP_BASE_URL}/UOF/Login/Authentication.aspx`, authHeaders)
	if (authResponse.status !== 302) {
		return { success: false, memo: `EIP授權回傳非302的狀態碼(${authResponse.status})` }
	}

	return { success: true, memo: '' }
}

export const loginEip = login
