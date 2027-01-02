import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import CalendarEvent, { ICalendarEvent } from "@/models/CalendarEvent";
import { withAudit } from "@/lib/withAudit";
import { deleteEventFromGoogle, pushEventToGoogle } from "@/lib/googleCalendar";
import { deleteEventFromICloud, pushEventToICloud } from "@/lib/icloudCalendar";

// 1. 일정 조회 (본인 일정)
async function handleGet() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user?.email) {
    return NextResponse.json(
      { success: false, error: "인증되지 않은 사용자입니다." },
      { status: 401 },
    );
  }

  await dbConnect();
  const events = await CalendarEvent.find({ authorEmail: session.user.email }).sort({
    startDate: 1,
  });
  return NextResponse.json(events, { status: 200 });
}

// 2. 일정 생성 (단일 또는 다중 일괄 등록)
async function handlePost(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user?.email) {
    return NextResponse.json(
      { success: false, error: "인증되지 않은 사용자입니다." },
      { status: 401 },
    );
  }

  await dbConnect();
  const body = await req.json();

  if (Array.isArray(body)) {
    const items = body.map((item: Record<string, unknown>) => ({
      ...item,
      authorEmail: session.user.email,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    const newEvents = (await CalendarEvent.insertMany(items)) as unknown as ICalendarEvent[];
    for (const evt of newEvents) {
      let dirty = false;
      try {
        const synced = await pushEventToGoogle(session.user.email, evt);
        if (synced) {
          const syncedAt = synced.googleUpdatedAt || new Date();
          evt.googleEventId = synced.googleEventId;
          evt.googleCalendarId = synced.googleCalendarId;
          evt.googleEventType = evt.googleEventType || "default";
          evt.googleHtmlLink = synced.googleHtmlLink;
          evt.googleUpdatedAt = syncedAt;
          evt.updatedAt = syncedAt;
          dirty = true;
        }
      } catch (err) {
        console.warn("Google Calendar push warning (batch POST):", err);
      }
      if (evt.syncToICloud !== false) {
        try {
          const icSynced = await pushEventToICloud(session.user.email, evt);
          if (icSynced) {
            evt.icloudUid = icSynced.icloudUid;
            evt.icloudUrl = icSynced.icloudUrl;
            evt.icloudCalendarUrl = icSynced.icloudCalendarUrl;
            evt.icloudCalendarName = icSynced.icloudCalendarName;
            evt.icloudEtag = icSynced.icloudEtag;
            evt.icloudUpdatedAt = icSynced.icloudUpdatedAt;
            evt.icloudSequence = icSynced.icloudSequence;
            evt.updatedAt = icSynced.icloudUpdatedAt;
            dirty = true;
          }
        } catch (err) {
          console.warn("iCloud Calendar push warning (batch POST):", err);
        }
      }
      if (dirty) await evt.save();
    }
    return NextResponse.json({ success: true, data: newEvents }, { status: 201 });
  }

  const newEvent = await CalendarEvent.create({
    ...body,
    authorEmail: session.user.email,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  let newEventDirty = false;
  let icloudWarning: string | undefined;
  try {
    const synced = await pushEventToGoogle(session.user.email, newEvent);
    if (synced) {
      const syncedAt = synced.googleUpdatedAt || new Date();
      newEvent.googleEventId = synced.googleEventId;
      newEvent.googleCalendarId = synced.googleCalendarId;
      newEvent.googleEventType = newEvent.googleEventType || "default";
      newEvent.googleHtmlLink = synced.googleHtmlLink;
      newEvent.googleUpdatedAt = syncedAt;
      newEvent.updatedAt = syncedAt;
      newEventDirty = true;
    }
  } catch (err) {
    console.warn("Google Calendar push warning (POST):", err);
  }
  if (newEvent.syncToICloud !== false) {
    try {
      const icSynced = await pushEventToICloud(session.user.email, newEvent);
      if (icSynced) {
        newEvent.icloudUid = icSynced.icloudUid;
        newEvent.icloudUrl = icSynced.icloudUrl;
        newEvent.icloudCalendarUrl = icSynced.icloudCalendarUrl;
        newEvent.icloudCalendarName = icSynced.icloudCalendarName;
        newEvent.icloudEtag = icSynced.icloudEtag;
        newEvent.icloudUpdatedAt = icSynced.icloudUpdatedAt;
        newEvent.icloudSequence = icSynced.icloudSequence;
        newEvent.updatedAt = icSynced.icloudUpdatedAt;
        newEventDirty = true;
      }
    } catch (err) {
      icloudWarning = err instanceof Error ? err.message : "iCloud 일정 생성에 실패했습니다.";
      console.warn("iCloud Calendar push warning (POST):", err);
    }
  }
  if (newEventDirty) await newEvent.save();

  return NextResponse.json(
    { success: true, data: newEvent, ...(icloudWarning ? { icloudWarning } : {}) },
    { status: 201 },
  );
}

// 3. 일정 수정
async function handlePut(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user?.email) {
    return NextResponse.json(
      { success: false, error: "인증되지 않은 사용자입니다." },
      { status: 401 },
    );
  }

  await dbConnect();
  const body = await req.json();
  const { _id, ...updateData } = body;

  if (!_id) return NextResponse.json({ success: false, error: "ID is required" }, { status: 400 });

  const existing = await CalendarEvent.findById(_id);
  if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });

  // 작성자 본인 혹은 관리자만 수정 가능
  const isAdmin = session.user.role === "admin";
  const isAuthor = existing.authorEmail === session.user.email;
  if (!isAdmin && !isAuthor) {
    return NextResponse.json({ success: false, error: "권한이 없습니다." }, { status: 403 });
  }

  const toUpdate: Record<string, unknown> = {
    ...updateData,
    updatedAt: new Date(),
  };
  if (updateData.startDate) {
    toUpdate.startDate = new Date(updateData.startDate);
  }
  if (updateData.endDate) {
    toUpdate.endDate = new Date(updateData.endDate);
  }

  const updated = await CalendarEvent.findByIdAndUpdate(
    _id,
    toUpdate,
    { returnDocument: "after" },
  );

  let icloudWarning: string | undefined;
  if (updated) {
    let updatedDirty = false;
    if (updated.syncToGoogle !== false) {
      try {
        const synced = await pushEventToGoogle(session.user.email, updated);
        if (synced) {
          const syncedAt = synced.googleUpdatedAt || new Date();
          updated.googleEventId = synced.googleEventId;
          updated.googleCalendarId = synced.googleCalendarId;
          updated.googleEventType = updated.googleEventType || "default";
          updated.googleHtmlLink = synced.googleHtmlLink;
          updated.googleUpdatedAt = syncedAt;
          updated.updatedAt = syncedAt;
          updatedDirty = true;
        }
      } catch (err) {
        console.warn("Google Calendar push warning (PUT):", err);
      }
    }
    if (updated.syncToICloud !== false) {
      try {
        const icSynced = await pushEventToICloud(session.user.email, updated, {
          previousUrl: existing.icloudUrl,
          previousCalendarUrl: existing.icloudCalendarUrl,
          previousEtag: existing.icloudEtag,
        });
        if (icSynced) {
          updated.icloudUid = icSynced.icloudUid;
          updated.icloudUrl = icSynced.icloudUrl;
          updated.icloudCalendarUrl = icSynced.icloudCalendarUrl;
          updated.icloudCalendarName = icSynced.icloudCalendarName;
          updated.icloudEtag = icSynced.icloudEtag;
          updated.icloudUpdatedAt = icSynced.icloudUpdatedAt;
          updated.icloudSequence = icSynced.icloudSequence;
          updated.updatedAt = icSynced.icloudUpdatedAt;
          updatedDirty = true;
        }
      } catch (err) {
        icloudWarning = err instanceof Error ? err.message : "iCloud 일정 수정에 실패했습니다.";
        console.warn("iCloud Calendar push warning (PUT):", err);
      }
    }
    if (updatedDirty) await updated.save();
  }

  return NextResponse.json(
    { success: true, data: updated, ...(icloudWarning ? { icloudWarning } : {}) },
    { status: 200 },
  );
}

// 4. 일정 삭제
async function handleDelete(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user?.email) {
    return NextResponse.json(
      { success: false, error: "인증되지 않은 사용자입니다." },
      { status: 401 },
    );
  }

  await dbConnect();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) return NextResponse.json({ success: false, error: "ID is required" }, { status: 400 });

  const existing = await CalendarEvent.findById(id);
  if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });

  const isAdmin = session.user.role === "admin";
  const isAuthor = existing.authorEmail === session.user.email;
  if (!isAdmin && !isAuthor) {
    return NextResponse.json({ success: false, error: "삭제 권한이 없습니다." }, { status: 403 });
  }

  if (existing.googleEventId && existing.syncToGoogle !== false) {
    try {
      await deleteEventFromGoogle(
        session.user.email,
        existing.googleEventId,
        existing.googleCalendarId,
        existing.googleEventType,
      );
    } catch (err) {
      console.warn("Google Calendar delete warning (DELETE):", err);
    }
  }

  let icloudWarning: string | undefined;
  if (existing.icloudUid && existing.icloudUrl && existing.syncToICloud !== false) {
    try {
      await deleteEventFromICloud(session.user.email, existing);
    } catch (err) {
      icloudWarning = err instanceof Error ? err.message : "iCloud 일정 삭제에 실패했습니다.";
      console.warn("iCloud Calendar delete warning (DELETE):", err);
    }
  }

  await CalendarEvent.findByIdAndDelete(id);
  return NextResponse.json(
    { success: true, ...(icloudWarning ? { icloudWarning } : {}) },
    { status: 200 },
  );
}

export const GET = withAudit(handleGet, "캘린더 일정 조회");
export const POST = withAudit(handlePost, "캘린더 일정 생성");
export const PUT = withAudit(handlePut, "캘린더 일정 수정");
export const DELETE = withAudit(handleDelete, "캘린더 일정 삭제");
