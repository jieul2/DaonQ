import { NextRequest } from "next/server";
import { chatEmitter } from "@/lib/chatEmitter";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const groupId = searchParams.get("groupId") || "global";
  const channel = searchParams.get("channel") || "";

  const responseStream = new TransformStream();
  const writer = responseStream.writable.getWriter();
  const encoder = new TextEncoder();

  let isClosed = false;

  const safeWrite = async (text: string) => {
    if (isClosed) return;
    try {
      await writer.write(encoder.encode(text));
    } catch {
      isClosed = true;
      cleanup();
    }
  };

  // 1. 초기 연결 수립 핑
  safeWrite(": connected\n\n");

  const matchesRoom = (payload: { groupId?: string; channelName?: string }) =>
    payload.groupId === groupId && (!channel || payload.channelName === channel);

  // 2. 실시간 새 메시지 / 수정(리액션) / 삭제 이벤트 리스너
  const onNewMessage = (msg: { groupId?: string; channelName?: string; [key: string]: unknown }) => {
    if (isClosed || !matchesRoom(msg)) return;
    safeWrite(`data: ${JSON.stringify(msg)}\n\n`);
  };

  const onUpdateMessage = (msg: { groupId?: string; channelName?: string; [key: string]: unknown }) => {
    if (isClosed || !matchesRoom(msg)) return;
    safeWrite(`data: ${JSON.stringify({ type: "update_message", message: msg })}\n\n`);
  };

  const onDeleteMessage = (payload: { _id: string; groupId?: string; channelName?: string }) => {
    if (isClosed || !matchesRoom(payload)) return;
    safeWrite(
      `data: ${JSON.stringify({
        type: "delete_message",
        messageId: payload._id,
        groupId: payload.groupId,
        channelName: payload.channelName,
      })}\n\n`
    );
  };

  chatEmitter.on("new_message", onNewMessage);
  chatEmitter.on("update_message", onUpdateMessage);
  chatEmitter.on("delete_message", onDeleteMessage);

  // 3. 15초 주기 하트비트 (Keep-alive 프록시 타임아웃 차단)
  const heartbeat = setInterval(() => {
    safeWrite(": ping\n\n");
  }, 15000);

  const cleanup = () => {
    if (isClosed) return;
    isClosed = true;
    clearInterval(heartbeat);
    chatEmitter.off("new_message", onNewMessage);
    chatEmitter.off("update_message", onUpdateMessage);
    chatEmitter.off("delete_message", onDeleteMessage);
    try {
      writer.close();
    } catch {}
  };

  req.signal.addEventListener("abort", cleanup);

  return new Response(responseStream.readable, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
