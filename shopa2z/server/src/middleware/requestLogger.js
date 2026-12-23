import morgan from 'morgan'
import { env } from '../config/environment.js'

const format = env.isProduction ? 'combined' : 'dev'

export const requestLogger = morgan(format)
