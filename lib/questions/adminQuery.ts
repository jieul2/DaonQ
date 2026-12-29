import Question from "@/models/Question";
import CommunityPost from "@/models/CommunityPost";

export interface AdminQuestionsQueryParams {
  pageParam: string;
  limitParam: string | null;
  subject: string | null;
  examType: string | null;
  search: string | undefined;
  sortBy: string;
}

export async function fetchPaginatedAdminQuestions(params: AdminQuestionsQueryParams) {
  const page = Math.max(1, parseInt(params.pageParam, 10) || 1);
  const limit = Math.max(1, parseInt(params.limitParam || "20", 10));
  const { subject, examType, search, sortBy } = params;

  const filter: Record<string, unknown> = { scope: { $ne: "personal" } };

  if (subject && subject !== "All") {
    filter.subject = subject;
  }
  if (examType && examType !== "All") {
    filter.examType = examType;
  }
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { subject: { $regex: search, $options: "i" } },
      { examType: { $regex: search, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;

  const questionsPromise =
    sortBy === "attempts-desc" || sortBy === "attempts-asc"
      ? Question.aggregate([
          { $match: filter },
          { $addFields: { historyCount: { $size: { $ifNull: ["$history", []] } } } },
          { $sort: { historyCount: sortBy === "attempts-desc" ? -1 : 1, questionNumber: 1 } },
          { $skip: skip },
          { $limit: limit },
        ])
      : Question.find(filter)
          .sort({ subject: 1, examType: 1, questionNumber: 1 })
          .skip(skip)
          .limit(limit)
          .lean();

  const [total, questions, subjectsAgg, examTypesAgg, examTypes] = await Promise.all([
    Question.countDocuments(filter),
    questionsPromise,
    Question.aggregate([
      {
        $group: {
          _id: "$subject",
          total: { $sum: 1 },
          activeCount: { $sum: { $cond: [{ $ne: ["$isActive", false] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Question.aggregate([
      {
        $group: {
          _id: "$examType",
          total: { $sum: 1 },
          activeCount: { $sum: { $cond: [{ $ne: ["$isActive", false] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Question.distinct("examType", subject && subject !== "All" ? { subject } : {}),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  const subjects = subjectsAgg
    .filter((s) => s._id)
    .map((s) => ({
      name: s._id as string,
      total: s.total as number,
      activeCount: s.activeCount as number,
      isActive: (s.activeCount as number) > 0,
      isAllActive: s.activeCount === s.total,
    }));

  const examTypeStats = examTypesAgg
    .filter((e) => e._id)
    .map((e) => ({
      name: e._id as string,
      total: e.total as number,
      activeCount: e.activeCount as number,
      isActive: (e.activeCount as number) > 0,
      isAllActive: e.activeCount === e.total,
    }));

  return {
    questions,
    total,
    page,
    limit,
    totalPages,
    subjects,
    examTypes,
    examTypeStats,
  };
}

export async function publishQuestionRevisionNotice({
  subject,
  examType,
  questionNumber,
  summary,
  reason,
  authorEmail,
  authorName,
}: {
  subject?: string;
  examType?: string;
  questionNumber?: number;
  summary: string;
  reason: string;
  authorEmail: string;
  authorName: string;
}) {
  const subj = subject || "공통 과목";
  const exam = examType || "기출";
  const num = questionNumber ? `#${questionNumber}번` : "";
  const formattedTime = new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });

  await CommunityPost.create({
    authorEmail,
    authorName,
    category: "공지",
    title: `[문항 수정 공지] ${subj} ${exam} ${num}`.replace(/\s+/g, " ").trim(),
    content: [
      `■ 대상 문항: ${subj} · ${exam} ${num}`.trim(),
      `■ 수정 일시: ${formattedTime}`,
      "",
      `[수정 내용]`,
      summary || "문항 지문·보기·해설 내용 수정",
      "",
      `[수정 이유]`,
      reason || "문항 정확성 및 학습 품질 개선을 위해 정정되었습니다.",
    ].join("\n"),
    tags: ["문항수정", "공지", subj].filter(Boolean),
    views: 0,
    likes: [],
    comments: [],
  });
}
