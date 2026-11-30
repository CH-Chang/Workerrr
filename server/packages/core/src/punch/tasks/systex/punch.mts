import { CookieJar } from 'tough-cookie'
import { PUNCH_BASE_URL } from './share.mjs'
import * as requests from '../../../utils/requests.mjs'
import dayjs from 'dayjs'

interface ApiResponse<T> {
	statusCode: string
	statusMsg: string | null
	clientResponse: T | null
}

interface SearchResponse {
	minStartTime: number
	maxStartTime: number
	punchLog: { punchTimeS?: string } | null
	userLocation: string | null
	DayCountTime: Array<{ punchTimeArea: string, countTime: string }> | null
}

const headers = {
	'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
	'Content-Type': 'application/json; charset=utf-8'
}

const call = async <T,>(jar: CookieJar, path: string, clientRequest: Record<string, unknown>): Promise<ApiResponse<T> | null> => {
	const response = await requests.post(jar, `${PUNCH_BASE_URL}${path}`, JSON.stringify({ clientRequest }), headers)
	if (response.status !== 200) return null
	return await response.json() as ApiResponse<T>
}

// 伺服器時間以台北時區計，換算成當日分鐘數
const taipeiMinuteOfDay = (ms: number): number => {
	const d = new Date(ms + 8 * 60 * 60 * 1000)
	return d.getUTCHours() * 60 + d.getUTCMinutes()
}

// 沿用舊行為：09:0X，X 為星期幾，避免每天固定同一時間；並限制在可打卡區間內
const pickStartTime = (search: SearchResponse): { hours: number, minutes: number } => {
	const min = taipeiMinuteOfDay(search.minStartTime)
	const max = taipeiMinuteOfDay(search.maxStartTime)
	const target = Math.min(Math.max(9 * 60 + dayjs().day(), min), max)
	return { hours: Math.floor(target / 60), minutes: target % 60 }
}

export const punch = async (jar: CookieJar, account: string, guid: string): Promise<{ success: boolean, memo: string }> => {
	const base = { userId: account, guid: guid, appName: 'eip' }

	const search = await call<SearchResponse>(jar, '/internal-api/api/attendance/search/v1', { ...base, year: '', month: '' })
	if (search === null) return { success: false, memo: 'BMS查詢失敗' }
	if (search.statusCode !== '0000' || search.clientResponse === null) {
		return { success: false, memo: `BMS查詢失敗(${search.statusCode})${search.statusMsg ? ': ' + search.statusMsg : ''}` }
	}

	const data = search.clientResponse
	if (data.punchLog?.punchTimeS) return { success: false, memo: '每日只能執行一次' }
	if (search.statusMsg) return { success: false, memo: search.statusMsg }
	if (typeof data.userLocation !== 'string' || data.userLocation === '') return { success: false, memo: 'BMS回傳非法的用戶打卡地點' }

	const { hours, minutes } = pickStartTime(data)

	const save = await call<unknown>(jar, '/internal-api/api/attendance/punch/v1', {
		...base,
		hours: hours,
		minutes: minutes,
		locationF: '工作地點',
		locationS: data.userLocation,
		textFields: ''
	})
	if (save === null) return { success: false, memo: '打卡失敗' }
	if (save.statusCode !== '0000') {
		return { success: false, memo: `打卡失敗(${save.statusCode})${save.statusMsg ? ': ' + save.statusMsg : ''}` }
	}

	return { success: true, memo: '' }
}
