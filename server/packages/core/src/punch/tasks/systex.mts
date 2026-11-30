import { type PunchInTask } from "../share.mjs"
import { CookieJar } from 'tough-cookie'
import { loginEip } from './systex/eip.mjs'
import { loginBMS } from './systex/bms.mjs'
import { punch } from './systex/punch.mjs'
import { createLogger } from '../../utils/logger.mjs'

const logger = createLogger('systex')

const task: PunchInTask = async (punchInAccount: string, punchInPassword: string): Promise<{ punchInStatus: boolean, punchInMemo: string }> => {
	const jar = new CookieJar()
	logger.info('開始打卡', { account: punchInAccount })

	try {
		const { success: eipSuccess, memo: eipMemo } = await loginEip(jar, punchInAccount, punchInPassword)
		if (!eipSuccess) {
			logger.warn('EIP登入失敗', { memo: eipMemo })
			return { punchInStatus: false, punchInMemo: eipMemo }
		}
		logger.info('EIP登入成功')

		const { success: bsmSuccess, memo: bmsMemo, guid: bsmGuid } = await loginBMS(jar)
		if (!bsmSuccess) {
			logger.warn('BMS登入失敗', { memo: bmsMemo })
			return { punchInStatus: false, punchInMemo: bmsMemo }
		}
		logger.info('BMS登入成功')

		const { success: punchSuccess, memo: punchMemo } = await punch(jar, punchInAccount, bsmGuid)
		if (!punchSuccess) {
			logger.warn('打卡失敗', { memo: punchMemo })
			return { punchInStatus: false, punchInMemo: punchMemo }
		}

		logger.info('打卡成功')
		return { punchInStatus: true, punchInMemo: '' }
	} catch (e) {
		logger.error('發生未知錯誤', { error: e instanceof Error ? e.message : String(e) })
		return { punchInStatus: false, punchInMemo: '發生未知錯誤' + (e instanceof Error ? ': ' +e.message : '') }
	}
}

export default task
