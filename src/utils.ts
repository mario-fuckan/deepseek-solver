import { solve, init } from "./solver.ts"
import type { CREATE_POW_ENVELOPE } from "./types.ts"

await init("./src/sha.wasm")

const create_pow_challenge = async (
    target_path: string
): Promise<CREATE_POW_ENVELOPE["data"]["biz_data"]["challenge"]> => {
    try {
        const response = await fetch("https://chat.deepseek.com/api/v0/chat/create_pow_challenge", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.BEARER_TOKEN}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                target_path
            })
        })

        if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)

        const data = (await response.json()) as CREATE_POW_ENVELOPE

        return data.data.biz_data.challenge
    } catch (e) {
        throw new Error("create_pow_challenge failed", { cause: e })
    }
}

export const create_pow_header = async (target_path: string): Promise<string> => {
    const challenge = await create_pow_challenge(target_path)

    console.log(challenge)
    const solution = solve(challenge)

    return Buffer.from(JSON.stringify({ ...solution, target_path })).toString("base64")
}