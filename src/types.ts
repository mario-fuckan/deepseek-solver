export type CREATE_POW_ENVELOPE = {
    code: number
    msg: string
    data: {
        biz_code: number
        biz_msg: string
        biz_data: {
            challenge: challenge
        }
    }
}

type challenge = {
    algorithm: string
    challenge: string
    salt: string
    signature: string
    difficulty: number
    expire_at: number
    expire_after: number
    target_path: string
}