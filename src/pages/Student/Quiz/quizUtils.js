export const formatTime = (
  seconds
) => {
  const safeSeconds =
    Math.max(
      0,
      Number(seconds) || 0
    );

  const mins =
    Math.floor(
      safeSeconds / 60
    )
      .toString()
      .padStart(
        2,
        "0"
      );

  const secs =
    (
      safeSeconds % 60
    )
      .toString()
      .padStart(
        2,
        "0"
      );

  return `${mins}:${secs}`;
};


// =====================================================
// NORMALIZE STARTED EXAM
// =====================================================

export const normalizeStartedExam = (
  rawExam
) => {
  /*
   * Handles:
   *
   * {
   *   status,
   *   data: {
   *     remainingSeconds,
   *     startedAt,
   *     exam: {...}
   *   }
   * }
   *
   * OR:
   *
   * {
   *   remainingSeconds,
   *   startedAt,
   *   exam: {...}
   * }
   */

  const dataLevel =
    rawExam?.data ??
    rawExam;

  const source =
    dataLevel?.exam ??
    dataLevel;


  return {
    ...source,

    duration:
      source?.duration ??
      dataLevel?.duration ??
      rawExam?.duration,

    remainingSeconds:
      dataLevel?.remainingSeconds ??
      rawExam?.remainingSeconds,

    startedAt:
      dataLevel?.startedAt ??
      rawExam?.startedAt,

    examType:
      source?.examType ??
      dataLevel?.examType ??
      rawExam?.examType ??
      "quiz",

    savedAnswers: Array.isArray(
      dataLevel?.savedAnswers
    )
      ? dataLevel.savedAnswers
      : Array.isArray(
          rawExam?.savedAnswers
        )
      ? rawExam.savedAnswers
      : Array.isArray(
          source?.savedAnswers
        )
      ? source.savedAnswers
      : [],

    questions: (
      source?.questions ||
      []
    ).map(
      (
        question,
        index
      ) => ({
        id:
          question?._id ||
          question?.id ||
          `q-${index}`,

        text:
          question?.question ||
          question?.text ||
          "",

        type: question?.type || "mcq",
        marks: question?.marks,
        choices: question?.type === "true_false" ? ["صح", "خطأ"] : (
          question?.options ||
          question?.choices ||
          []
        ).filter(
          (choice) =>
            choice &&
            String(
              choice
            ).trim() !==
              ""
        ),
      })
    ),
  };
};


// =====================================================
// GRADE RESPONSE CHECK
// =====================================================

/**
 * Check whether the API actually
 * returned a grade result rather
 * than an error.
 */
export const isGradeResponse = (
  response
) => {
  if (
    !response ||
    typeof response ===
      "string"
  ) {
    return false;
  }


  const payload =
    response?.data ||
    response;


  return (
    payload?.status === "pending_review" ||
    payload?.examId !==
      undefined ||
    payload?.passed !==
      undefined ||
    payload
      ?.achievedGrade !==
      undefined ||
    payload?.percentage !==
      undefined
  );
};


// =====================================================
// EXTRACT GRADE RESULT
// =====================================================

export const extractGradeResult = (
  response
) => {
  return (
    response?.data ||
    response
  );
};


// =====================================================
// INITIAL TIMER
// =====================================================

/**
 * Calculates the real remaining time.
 *
 * Prefer:
 * startedAt + duration
 *
 * This means refresh/reopen still has
 * authoritative remaining time.
 */
export const computeInitialSeconds = (
  exam
) => {
  const {
    startedAt,
    duration,
    remainingSeconds,
  } = exam || {};


  /*
   * الوقت المتبقي كما يحسبه الخادم: من لحظة فتح الطالبة للاختبار أول مرة،
   * ولا يتجاوز موعد انتهاء الاختبار، ولا يتأثر بساعة الجهاز.
   */
  if (
    typeof remainingSeconds ===
      "number" &&
    remainingSeconds >= 0
  ) {
    return Math.floor(
      remainingSeconds
    );
  }


  /*
   * المصدر الأساسي للوقت:
   *
   * startedAt + duration
   */
  if (
    startedAt &&
    typeof duration ===
      "number" &&
    duration > 0
  ) {
    const startMs =
      new Date(
        startedAt
      ).getTime();


    if (
      !Number.isNaN(
        startMs
      )
    ) {
      const endMs =
        startMs +
        duration *
          60 *
          1000;


      return Math.max(
        0,
        Math.floor(
          (
            endMs -
            Date.now()
          ) / 1000
        )
      );
    }
  }


  /*
   * fallback من الباك
   */
  if (
    typeof remainingSeconds ===
      "number" &&
    remainingSeconds > 0
  ) {
    return remainingSeconds;
  }


  return 0;
};


// =====================================================
// BUILD SUBMISSION PAYLOAD
// =====================================================

export const buildSubmitPayload = (
  examQuestions,
  answers
) => {
  const answersArray = (
    examQuestions || []
  )
    .filter(
      (question) => {
        const answer =
          answers?.[
            question.id
          ];


        return (
          typeof answer ===
            "string" &&
          answer.trim() !==
            ""
        );
      }
    )
    .map(
      (question) => ({
        questionId:
          question.id,

        answer:
          answers[
            question.id
          ],
      })
    );


  return {
    answers:
      answersArray,
  };
};


// =====================================================
// DRAFT SYNC & RESTORE HELPERS
// =====================================================

export const serializeSubmitPayload = (
  examQuestions,
  answers
) =>
  JSON.stringify(
    buildSubmitPayload(
      examQuestions,
      answers
    )
  );

export const normalizeSavedAnswers = (
  savedAnswers,
  examQuestions
) => {
  const validIds = new Set(
    (examQuestions || []).map((q) =>
      String(q.id)
    )
  );
  const map = {};

  if (!Array.isArray(savedAnswers)) {
    return map;
  }

  for (const item of savedAnswers) {
    const rawId =
      typeof item?.questionId ===
      "object"
        ? item.questionId?._id ??
          item.questionId?.id
        : item?.questionId;
    if (rawId == null) continue;
    const id = String(rawId);
    if (!validIds.has(id)) continue;
    if (
      typeof item?.answer ===
        "string" &&
      item.answer.trim() !== ""
    ) {
      map[id] = item.answer;
    }
  }

  return map;
};

/**
 * Restore answers on exam open:
 * 1. Start from the server's savedAnswers.
 * 2. Overlay the local draft on top (newest on this device if a save failed).
 * 3. Keep only question IDs belonging to this exam.
 * Also reports whether the merged payload differs from what the server sent.
 */
export const mergeRestoredAnswers = (
  savedAnswers,
  localDraft,
  examQuestions
) => {
  const validIds = new Set(
    (examQuestions || []).map((q) =>
      String(q.id)
    )
  );
  const serverMap =
    normalizeSavedAnswers(
      savedAnswers,
      examQuestions
    );
  const merged = { ...serverMap };

  if (
    localDraft &&
    typeof localDraft === "object" &&
    !Array.isArray(localDraft)
  ) {
    for (const [rawId, value] of Object.entries(
      localDraft
    )) {
      const id = String(rawId);
      if (!validIds.has(id)) continue;
      if (typeof value === "string") {
        merged[id] = value;
      }
    }
  }

  const serverPayloadKey =
    serializeSubmitPayload(
      examQuestions,
      serverMap
    );
  const mergedPayloadKey =
    serializeSubmitPayload(
      examQuestions,
      merged
    );

  return {
    merged,
    differsFromServer:
      mergedPayloadKey !==
      serverPayloadKey,
    serverPayloadKey,
    mergedPayloadKey,
  };
};

export const isExamClosedSaveError = (
  response
) => {
  if (
    !response ||
    response.status !== false
  ) {
    return false;
  }
  if (response.statusCode !== 400) {
    return false;
  }
  const msg = String(
    response.message || ""
  );
  return (
    msg.includes("انتهى وقت الامتحان") ||
    msg.includes(
      "لقد أديت هذا الامتحان من قبل"
    )
  );
};

export const isRetryableSaveError = (
  response
) => {
  if (
    !response ||
    response.status !== false
  ) {
    return false;
  }
  const code = response.statusCode;
  return (
    code == null ||
    code >= 500 ||
    code === 408 ||
    code === 429
  );
};


// =====================================================
// EXAM TYPE LABEL
// =====================================================

export const getExamTypeLabel = (
  examType
) => {
  const type =
    String(
      examType || ""
    )
      .trim()
      .toLowerCase();


  switch (type) {
    case "final":
      return "الاختبار النهائي";

    case "assignment":
      return "الواجب";

    case "activity":
      return "النشاط";

    case "quiz":
      return "الاختبار القصير";

    default:
      return "الاختبار";
  }
};


// =====================================================
// RESULT TITLE
// =====================================================

export const getExamResultTitle = (
  examType
) => {
  const type =
    String(
      examType || ""
    )
      .trim()
      .toLowerCase();


  switch (type) {
    case "final":
      return "نتيجة الاختبار النهائي";

    case "assignment":
      return "نتيجة الواجب";

    case "activity":
      return "نتيجة النشاط";

    case "quiz":
      return "نتيجة الاختبار القصير";

    default:
      return "نتيجة الاختبار";
  }
};