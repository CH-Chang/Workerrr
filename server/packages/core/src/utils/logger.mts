export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent'

export interface LogRecord {
	time: Date
	level: Exclude<LogLevel, 'silent'>
	scope: string
	message: string
	data?: Record<string, unknown>
}

export type LogSink = (record: LogRecord) => void

export interface Logger {
	debug: (message: string, data?: Record<string, unknown>) => void
	info: (message: string, data?: Record<string, unknown>) => void
	warn: (message: string, data?: Record<string, unknown>) => void
	error: (message: string, data?: Record<string, unknown>) => void
}

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40, silent: 99 }

export const formatLogRecord = (record: LogRecord): string => {
	const data = Object.entries(record.data ?? {})
		.map(([key, value]) => `${key}=${typeof value === 'string' ? value : JSON.stringify(value)}`)
		.join(' ')
	return `${record.time.toISOString()} ${record.level.toUpperCase().padEnd(5)} [${record.scope}] ${record.message}${data ? ' ' + data : ''}`
}

export const stdioSink = (stream: 'stdout' | 'stderr' = 'stderr'): LogSink => {
	const write = stream === 'stdout' ? console.log : console.error
	return record => write(formatLogRecord(record))
}

// 用 getBuiltinModule 而非 import，core 才能繼續給 Cloudflare worker 打包
export const fileSink = (path: string): LogSink => {
	const fs = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process?.getBuiltinModule?.('node:fs') as
		| { appendFileSync: (path: string, data: string) => void }
		| undefined
	if (fs === undefined) throw new Error('寫入 log 檔需要 Node.js 22.3 以上')
	return record => fs.appendFileSync(path, formatLogRecord(record) + '\n')
}

let currentLevel: LogLevel = 'silent'
let currentSink: LogSink = stdioSink('stderr')

export const configureLogger = (options: { level?: LogLevel, sink?: LogSink }): void => {
	if (options.level !== undefined) currentLevel = options.level
	if (options.sink !== undefined) currentSink = options.sink
}

/**
 * 依環境變數設定：
 * WORKERRR_LOG_LEVEL=debug|info|warn|error|silent（預設 silent）
 * WORKERRR_LOG_FILE=路徑（設定時寫入檔案）
 * WORKERRR_LOG_STDIO=stdout|stderr（未設定檔案時使用，預設 stderr）
 */
export const configureLoggerFromEnv = (env: Record<string, string | undefined> = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}): void => {
	const level = env.WORKERRR_LOG_LEVEL?.toLowerCase()
	configureLogger({
		level: level !== undefined && level in LEVEL_ORDER ? level as LogLevel : undefined,
		sink: env.WORKERRR_LOG_FILE ? fileSink(env.WORKERRR_LOG_FILE) : stdioSink(env.WORKERRR_LOG_STDIO === 'stdout' ? 'stdout' : 'stderr')
	})
}

export const createLogger = (scope: string): Logger => {
	const emit = (level: LogRecord['level']) => (message: string, data?: Record<string, unknown>) => {
		if (LEVEL_ORDER[level] < LEVEL_ORDER[currentLevel]) return
		try {
			currentSink({ time: new Date(), level, scope, message, data })
		} catch {
			// log 失敗不能影響打卡流程
		}
	}
	return { debug: emit('debug'), info: emit('info'), warn: emit('warn'), error: emit('error') }
}
