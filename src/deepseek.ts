const decoder = new TextDecoder("utf-8")

export const completion = async (header: string) => {
    const response = await fetch("https://chat.deepseek.com/api/v0/chat/completion", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.BEARER_TOKEN}`,
            "x-ds-pow-response": header
        },
        body: JSON.stringify({
            chat_session_id: "7391c2fc-0870-4a75-85d9-e4a0d1390a50",
            //parent_message_id: null,
            model_type: null,
            prompt: "singing these love songs",
            ref_file_ids: [],
            thinking_enabled: false,
            search_enabled: true,
            action: null,
            preempt: false
        })
    })

    for await (const chunk of response.body!) {
        console.log(decoder.decode(chunk))
    }
}