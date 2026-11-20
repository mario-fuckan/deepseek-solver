import "dotenv/config"
import { create_pow_header } from "./utils.ts"
import { completion } from "./deepseek.ts"

const header = await create_pow_header("/api/v0/chat/completion")

await completion(header)