import { createService } from '../multiplayer/server/socket.mjs'
import { redisStore } from '../multiplayer/server/redis.mjs'

export default createService({
  origins: ['https://shipmas-coop.yanqingcheng.chatgpt.site'],
  capacity: Number(process.env.SEATS || 8),
  store: redisStore(process.env.REDIS_URL, Number(process.env.ROOMS || 3)),
})
