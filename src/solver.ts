import { readFile } from "node:fs/promises"

let wasm = null // wasm exports
let cachedU8 = null // Uint8Array view over memory.buffer
let cachedDV = null // DataView view over memory.buffer
let lastWrittenLen = 0 // byte length of last string written

const encoder = new TextEncoder()

function getU8() {
    if (!cachedU8 || cachedU8.byteLength === 0 || cachedU8.buffer !== wasm.memory.buffer) {
        cachedU8 = new Uint8Array(wasm.memory.buffer)
    }
    return cachedU8
}

function getDV() {
    if (!cachedDV || cachedDV.buffer !== wasm.memory.buffer) {
        cachedDV = new DataView(wasm.memory.buffer)
    }
    return cachedDV
}

// Writes a JS string into wasm memory, returns the pointer.
function passString(str, malloc) {
    const bytes = encoder.encode(str)
    const ptr = malloc(bytes.length, 1) >>> 0
    getU8()
        .subarray(ptr, ptr + bytes.length)
        .set(bytes)
    lastWrittenLen = bytes.length
    return ptr
}

function wasmSolve(challenge, prefix, difficulty) {
    const retptr = wasm.__wbindgen_add_to_stack_pointer(-16)
    try {
        const cPtr = passString(challenge, wasm.__wbindgen_export_0)
        const cLen = lastWrittenLen
        const pPtr = passString(prefix, wasm.__wbindgen_export_0)
        const pLen = lastWrittenLen

        wasm.wasm_solve(retptr, cPtr, cLen, pPtr, pLen, difficulty)

        const status = getDV().getInt32(retptr + 0, true)
        const answer = getDV().getFloat64(retptr + 8, true)
        return status === 0 ? undefined : answer
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16)
    }
}

/**
 * Initialize the solver with the DeepSeek wasm module.
 * @param {string} wasmPath - Path to sha3_wasm_bg.7b9ca65ddd.wasm
 */
export async function init(wasmPath) {
    const bytes = await readFile(wasmPath)
    const { instance } = await WebAssembly.instantiate(bytes, { wbg: {} })
    wasm = instance.exports
    return wasm
}

/**
 * Initialize from a URL (browser or Node fetch).
 * @param {string|URL} url
 */
export async function initFromUrl(url) {
    const response = await fetch(url)
    const { instance } = await WebAssembly.instantiateStreaming(response, { wbg: {} })
    wasm = instance.exports
    return wasm
}

/**
 * Solve a DeepSeek PoW challenge.
 * @param {object} challenge
 * @param {string} challenge.algorithm
 * @param {string} challenge.challenge
 * @param {string} challenge.salt
 * @param {string} challenge.signature
 * @param {number} challenge.difficulty
 * @param {number} [challenge.expireAt]  - camelCase
 * @param {number} [challenge.expire_at] - snake_case
 * @returns {{algorithm:string, challenge:string, salt:string, answer:number, signature:string}}
 */
export function solve(challenge) {
    if (!wasm) throw new Error("solver not initialized — call init() first")
    if (challenge.algorithm !== "DeepSeekHashV1") {
        throw new Error("Unsupported algorithm: " + challenge.algorithm)
    }

    const expire = challenge.expireAt ?? challenge.expire_at
    const prefix = `${challenge.salt}_${expire}_`

    const answer = wasmSolve(challenge.challenge, prefix, challenge.difficulty)
    if (typeof answer !== "number") {
        throw new Error("No solution found within difficulty limit")
    }

    return {
        algorithm: challenge.algorithm,
        challenge: challenge.challenge,
        salt: challenge.salt,
        answer,
        signature: challenge.signature
    }
}

export default { init, initFromUrl, solve }