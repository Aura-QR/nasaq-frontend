import { useAuthUser } from "react-auth-kit";
import { getStoredUser } from "@/shared/auth/session";
import { toArabicDigits } from "@/utils/arabicDigits";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  AccessTime,
  ArrowBack,
  ArrowForward,
  CheckCircle,
  RadioButtonUnchecked,
} from "@mui/icons-material";

import Container from "@/components/Container/Container";
import Back from "@/components/Back/Back";

import {
  gradeStudentExam,
  saveStudentExamAnswers,
  startStudentExam,
} from "@/APIs/student";

import {
  toast,
} from "react-toastify";

import {
  acknowledgeDraft,
  buildSubmitPayload,
  computeInitialSeconds,
  extractGradeResult,
  formatTime,
  getExamTypeLabel,
  isExamClosedSaveError,
  isGradeResponse,
  isRetryableSaveError,
  mergeRestoredAnswers,
  normalizeStartedExam,
} from "./quizUtils";

const AUTOSAVE_DEBOUNCE_MS = 3000;
const AUTOSAVE_RETRY_MS = 10000;

const readLocalDraft = (storageKey) => {
  try {
    const parsed = storageKey ? JSON.parse(localStorage.getItem(storageKey)) : null;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};

const writeLocalDraft = (storageKey, draft) => {
  if (!storageKey) return;
  try {
    if (Object.keys(draft).length) {
      localStorage.setItem(storageKey, JSON.stringify(draft));
    } else {
      localStorage.removeItem(storageKey);
    }
  } catch {
    // Quiz submission remains available when browser storage is disabled.
  }
};

function ActiveQuizPage({ examId, legacyKey }) {
  const pendingKey = legacyKey && legacyKey + "_pending_v1";

  const navigate =
    useNavigate();

  const location =
    useLocation();


  const stateExamType =
    location.state?.examType ||
    location.state?.quiz
      ?.examType ||
    location.state?.exam
      ?.examType ||
    "quiz";


  const [
    loadingExam,
    setLoadingExam,
  ] = useState(true);


  const [
    startedExam,
    setStartedExam,
  ] = useState(null);


  const [
    remainingSeconds,
    setRemainingSeconds,
  ] = useState(0);


  const [
    currentIndex,
    setCurrentIndex,
  ] = useState(0);


  const [answers, setAnswers] = useState({});
  const [legacyDraft, setLegacyDraft] = useState({});
  const [saveStatus, setSaveStatus] = useState("idle");

  const [
    isSubmitting,
    setIsSubmitting,
  ] = useState(false);


  const [
    submitted,
    setSubmitted,
  ] = useState(false);


  // =========================================
  // Refs
  // =========================================

  const isSubmittingRef =
    useRef(false);

  const submittedRef =
    useRef(false);

  const examReadyRef = useRef(false);
  const examQuestionsRef = useRef([]);
  const answersRef = useRef({});
  const pendingRef = useRef({});
  const editSequenceRef = useRef(0);
  const [draftInstance] = useState(() => Math.random().toString(36).slice(2));
  const inFlightRef = useRef(false);
  const stoppedSavingRef = useRef(false);
  const debounceTimerRef = useRef(null);
  const retryTimerRef = useRef(null);
  const mountedRef = useRef(true);
  const examMetaRef = useRef({
    examTitle: "",
    examType: stateExamType,
  });
  const flushSaveRef = useRef(() => {});


  useEffect(() => {
    isSubmittingRef.current =
      isSubmitting;
  }, [isSubmitting]);


  useEffect(() => {
    submittedRef.current =
      submitted;
  }, [submitted]);

  const clearSaveTimers = () => {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (retryTimerRef.current) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  };

  const clearDrafts = () => {
    writeLocalDraft(pendingKey, {});
    writeLocalDraft(legacyKey, {});
  };

  const flushSave = async ({ keepalive = false } = {}) => {
    if (
      !examReadyRef.current ||
      submittedRef.current ||
      stoppedSavingRef.current ||
      isSubmittingRef.current
    ) {
      return;
    }

    const sent = pendingRef.current;
    if (inFlightRef.current || !Object.keys(sent).length) return;

    const payload = buildSubmitPayload(examQuestionsRef.current, answersRef.current);

    clearSaveTimers();
    inFlightRef.current = true;
    if (mountedRef.current) {
      setSaveStatus("saving");
    }

    const response = await saveStudentExamAnswers(examId, payload, {
      keepalive,
    });

    inFlightRef.current = false;

    if (submittedRef.current || stoppedSavingRef.current) {
      return;
    }

    if (response && response.status !== false) {
      pendingRef.current = acknowledgeDraft(pendingRef.current, sent);
      writeLocalDraft(pendingKey, acknowledgeDraft(readLocalDraft(pendingKey), sent));

      if (Object.keys(pendingRef.current).length) {
        flushSaveRef.current({
          keepalive:
            !mountedRef.current ||
            document.visibilityState === "hidden",
        });
      } else if (mountedRef.current) {
        setSaveStatus("saved");
      }
      return;
    }

    if (isExamClosedSaveError(response)) {
      stoppedSavingRef.current = true;
      submittedRef.current = true;
      clearSaveTimers();
      clearDrafts();

      if (mountedRef.current) {
        setSubmitted(true);
        toast.info(response.message, {
          toastId: `exam-closed-${examId}`,
        });

        const gradePath = location.pathname.replace(
          /\/[^/]+$/,
          "/grade"
        );
        navigate(gradePath, {
          replace: true,
          state: {
            isTimeUp: String(response.message || "").includes(
              "انتهى وقت الامتحان"
            ),
            questions: examQuestionsRef.current,
            answers: answersRef.current,
            examTitle: examMetaRef.current.examTitle,
            examType: examMetaRef.current.examType,
          },
        });
      }
      return;
    }

    if (mountedRef.current) {
      setSaveStatus("failed");
    }

    if (mountedRef.current && isRetryableSaveError(response)) {
      if (!retryTimerRef.current) {
        retryTimerRef.current = window.setTimeout(() => {
          retryTimerRef.current = null;
          flushSaveRef.current();
        }, AUTOSAVE_RETRY_MS);
      }
    }
  };

  flushSaveRef.current = flushSave;

  const scheduleDebouncedSave = () => {
    if (
      !examReadyRef.current ||
      submittedRef.current ||
      stoppedSavingRef.current ||
      isSubmittingRef.current
    ) {
      return;
    }
    clearSaveTimers();
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      flushSaveRef.current();
    }, AUTOSAVE_DEBOUNCE_MS);
  };

  const handleAnswerChange = (questionId, value) => {
    if (
      !questionId ||
      submittedRef.current ||
      stoppedSavingRef.current
    ) {
      return;
    }
    const next = {
      ...answersRef.current,
      [questionId]: value,
    };
    const edit = { value, revision: draftInstance + ":" + ++editSequenceRef.current };
    pendingRef.current = { ...pendingRef.current, [questionId]: edit };
    writeLocalDraft(pendingKey, { ...readLocalDraft(pendingKey), [questionId]: edit });
    answersRef.current = next;
    setAnswers(next);
    setSaveStatus(navigator.onLine ? "pending" : "failed");
    scheduleDebouncedSave();
  };


  // =========================================
  // Start / Resume Exam
  // =========================================

  useEffect(() => {
    let cancelled = false;
    examReadyRef.current = false;
    stoppedSavingRef.current = false;
    inFlightRef.current = false;
    clearSaveTimers();
    setSaveStatus("idle");

    const initExam = async () => {
      setLoadingExam(true);


      const response =
        await startStudentExam(
          examId
        );

      if (cancelled) return;


      if (
        !response ||
        response.status === false ||
        typeof response ===
          "string"
      ) {
        toast.error(
          typeof response ===
            "string"
            ? response
            : response?.message ||
              "حدث خطأ أثناء تحميل الاختبار"
        );


        navigate(
          location.pathname.replace(
            /\/active$/,
            ""
          ),
          {
            replace: true,
          }
        );

        return;
      }


      const normalized =
        normalizeStartedExam(
          response
        );


      if (
        !normalized.questions
          ?.length
      ) {
        toast.error(
          "لم يتم تحميل أسئلة الاختبار. حاول مجدداً."
        );


        navigate(
          location.pathname.replace(
            /\/active$/,
            ""
          ),
          {
            replace: true,
          }
        );

        return;
      }


      const localDraft = readLocalDraft(pendingKey);
      const { merged, pending } = mergeRestoredAnswers(
        normalized.savedAnswers,
        localDraft,
        normalized.questions
      );
      const settled = Object.fromEntries(Object.entries(localDraft).filter(([id]) => !pending[id]));
      writeLocalDraft(pendingKey, acknowledgeDraft(readLocalDraft(pendingKey), settled));
      setLegacyDraft(readLocalDraft(legacyKey));
      examQuestionsRef.current = normalized.questions;
      answersRef.current = merged;
      pendingRef.current = pending;
      const resolvedType = normalized.examType || stateExamType;
      examMetaRef.current = {
        examType: resolvedType,
        examTitle:
          location.state?.examTitle ||
          (resolvedType === "final"
            ? "الاختبار النهائي"
            : resolvedType === "assignment"
            ? "الواجب"
            : "الكويز"),
      };
      examReadyRef.current = true;

      setAnswers(merged);

      setStartedExam(
        normalized
      );


      setRemainingSeconds(
        computeInitialSeconds(
          normalized
        )
      );


      setLoadingExam(false);

      flushSaveRef.current();
    };


    initExam();

    return () => {
      cancelled = true;
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examId]);


  // =========================================
  // Save on tab hide, reconnect, and unmount
  // =========================================
  useEffect(() => {
    mountedRef.current = true;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushSaveRef.current({ keepalive: true });
      }
    };

    const handleOnline = () => {
      flushSaveRef.current();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("online", handleOnline);

    return () => {
      mountedRef.current = false;
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
      window.removeEventListener("online", handleOnline);
      clearSaveTimers();

      flushSaveRef.current({ keepalive: true });
    };
  }, []);

  // =========================================
  // Exam Metadata
  // =========================================

  const examType =
    startedExam?.examType ||
    stateExamType;


  const examLabel =
    getExamTypeLabel(
      examType
    );


  const examTitle =
    location.state?.examTitle ||
    (
      examType === "final"
        ? "الاختبار النهائي"
        : examType ===
            "assignment"
        ? "الواجب"
        : "الكويز"
    );

  examMetaRef.current = {
    examTitle,
    examType,
  };


  // =========================================
  // Questions
  // =========================================

  const examQuestions =
    useMemo(
      () =>
        startedExam?.questions ||
        [],
      [startedExam]
    );


  const totalQuestions =
    examQuestions.length;


  const currentQuestion =
    examQuestions[
      currentIndex
    ];


  // =========================================
  // Timer
  // =========================================

  useEffect(() => {
    if (
      loadingExam ||
      submitted ||
      remainingSeconds <= 0
    ) {
      return;
    }


    const interval =
      window.setInterval(
        () => {
          setRemainingSeconds(
            (previous) =>
              previous <= 1
                ? 0
                : previous - 1
          );
        },
        1000
      );


    return () =>
      window.clearInterval(
        interval
      );

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    loadingExam,
    submitted,
  ]);


  // =========================================
  // Submit
  // =========================================

  const triggerSubmit =
    async (
      isTimeUp = false
    ) => {

      if (
        isSubmittingRef.current ||
        submittedRef.current
      ) {
        return;
      }


      isSubmittingRef.current =
        true;

      setIsSubmitting(true);
      clearSaveTimers();


      const payload =
        buildSubmitPayload(
          examQuestions,
          answers
        );


      const response =
        await gradeStudentExam(
          examId,
          payload
        );


      console.log(
        "gradeExam response:",
        response
      );


      if (
        isGradeResponse(
          response
        )
      ) {
        const gradeResult =
          extractGradeResult(
            response
          );


        stoppedSavingRef.current =
          true;

        submittedRef.current =
          true;

        setSubmitted(true);
        clearSaveTimers();
        clearDrafts();


        const gradePath =
          location.pathname.replace(
            /\/[^/]+$/,
            "/grade"
          );


        navigate(
          gradePath,
          {
            replace: true,

            state: {
              gradeResult,

              isTimeUp,

              questions:
                examQuestions,

              answers,

              examTitle,

              examType,
            },
          }
        );

      } else {

        toast.error(
          typeof response ===
            "string"
            ? response
            : response?.message ||
              "حدث خطأ أثناء تسليم الاختبار"
        );


        isSubmittingRef.current =
          false;

        setIsSubmitting(false);

        if (Object.keys(pendingRef.current).length) {
          scheduleDebouncedSave();
        }
      }
    };


  // =========================================
  // Auto Submit
  // =========================================

  useEffect(() => {
    if (
      remainingSeconds === 0 &&
      !loadingExam &&
      !submittedRef.current
    ) {
      triggerSubmit(true);
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    remainingSeconds,
  ]);


  // =========================================
  // UI Data
  // =========================================

  const timerColorClass =
    useMemo(() => {

      if (
        remainingSeconds <= 60
      ) {
        return "text-red-600 bg-red-50 border-red-200";
      }


      if (
        remainingSeconds <= 180
      ) {
        return "text-amber-600 bg-amber-50 border-amber-200";
      }


      return "text-[#318dce] bg-[#EEF5FF] border-[#BCD7FF]";

    }, [
      remainingSeconds,
    ]);


  const answeredCount =
    examQuestions.filter((question) => {
      const answer = answers[question.id];
      return (
        typeof answer === "string" &&
        answer.trim() !== ""
      );
    }).length;


  const progressPercent =
    totalQuestions
      ? Math.round(
          (
            answeredCount /
            totalQuestions
          ) * 100
        )
      : 0;


  // =========================================
  // Loading
  // =========================================

  if (loadingExam) {
    return (
      <Container noSidebar={true}>
        <Back
          title={
            examTitle
          }
        />


        <div className="mt-6 min-h-[calc(100vh-200px)] flex items-center justify-center">

          <div className="text-center">

            <div className="inline-block w-10 h-10 rounded-full border-4 border-[#318dce] border-t-transparent animate-spin mb-4" />

            <p className="text-sm text-gray-500">
              جاري تحميل {examLabel}...
            </p>

          </div>

        </div>

      </Container>
    );
  }


  // =========================================
  // Render
  // =========================================

  return (
    <Container noSidebar={true}>

      <Back
        title={
          examTitle
        }
      />


      <div className="mt-6 min-h-[calc(100vh-200px)] flex flex-col gap-5">

        {/* Progress */}

        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-4 sm:p-5 flex flex-col gap-4">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div>

              <p className="text-xs text-gray-500 mb-1">

                تقدم {examLabel}

              </p>


              <p className="text-sm font-bold text-[#1E293B]">

                السؤال{" "}
                {currentIndex + 1}{" "}
                من{" "}
                {totalQuestions}

              </p>

            </div>


            <div className="flex flex-wrap items-center gap-3">

              {saveStatus !== "idle" && (
                <span
                  role="status"
                  aria-live="polite"
                  className={`text-xs ${
                    saveStatus === "failed"
                      ? "text-amber-600 font-medium"
                      : "text-gray-500"
                  }`}
                >
                  {saveStatus === "saving"
                    ? "جارٍ الحفظ…"
                    : saveStatus === "pending"
                    ? "تغييرات بانتظار الحفظ"
                    : saveStatus === "saved"
                    ? "تم حفظ الإجابات"
                    : "لم تُحفظ الإجابات بعد، وستُعاد المحاولة تلقائيًا"}
                </span>
              )}

              <span
                className={`
                  inline-flex
                  items-center
                  gap-2
                  rounded-full
                  px-3
                  py-1.5
                  text-sm
                  font-bold
                  border
                  ${timerColorClass}
                `}
              >

                <AccessTime className="text-base" />

                {formatTime(
                  remainingSeconds
                )}

              </span>

            </div>

          </div>


          <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">

            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width:
                  `${progressPercent}%`,

                backgroundColor:
                  "#318dce",
              }}
            />

          </div>


          <p className="text-xs text-gray-500">

            {answeredCount} إجابة من أصل{" "}
            {totalQuestions}

          </p>

        </div>


        {/* Question */}

        <div className="rounded-3xl border border-gray-200 bg-white shadow-sm p-5 sm:p-7">

          <h3 className="text-lg sm:text-xl font-extrabold text-[#1E293B] leading-relaxed mb-5">

            {toArabicDigits(currentQuestion?.text || "")}
            {currentQuestion?.marks != null && <span className="text-sm font-normal"> ({currentQuestion.marks} درجات)</span>}

          </h3>


          {typeof legacyDraft[currentQuestion?.id] === "string" &&
            legacyDraft[currentQuestion.id] !== (answers[currentQuestion.id] ?? "") && (
              <div className="mb-3 rounded-xl border p-3">
                <p className="whitespace-pre-wrap break-words">
                  نسخة محلية سابقة: {legacyDraft[currentQuestion.id] || "إجابة فارغة"}
                </p>
                <button type="button" className="underline" onClick={() => {
                  const id = currentQuestion.id;
                  handleAnswerChange(id, legacyDraft[id]);
                  const remaining = { ...legacyDraft };
                  delete remaining[id];
                  setLegacyDraft(remaining);
                  writeLocalDraft(legacyKey, remaining);
                }}>
                  استخدام النسخة المحلية
                </button>
              </div>
            )}
          {currentQuestion?.type === "essay" && <div><textarea className="w-full border rounded-xl p-3" rows={6} maxLength={5000} value={answers[currentQuestion.id] || ""} onChange={e => handleAnswerChange(currentQuestion.id, e.target.value)} /><p>{(answers[currentQuestion.id] || "").length} / 5000</p></div>}
          <div className="grid grid-cols-1 gap-3">

            {(
              currentQuestion
                ?.choices || []
            ).map(
              (choice) => {

                const isSelected =
                  answers[
                    currentQuestion
                      ?.id
                  ] === choice;


                return (
                  <button
                    key={choice}
                    type="button"

                    onClick={() =>
                      handleAnswerChange(
                        currentQuestion
                          ?.id,
                        choice
                      )
                    }

                    className={`
                      w-full
                      text-right
                      rounded-2xl
                      border
                      px-4
                      py-3.5
                      transition-all
                      duration-200
                      flex
                      items-center
                      gap-3

                      ${
                        isSelected
                          ? "border-[#BCD7FF] bg-[#EEF5FF]"
                          : "border-gray-200 bg-white hover:bg-gray-50"
                      }
                    `}
                  >

                    {isSelected ? (

                      <CheckCircle className="text-[#318dce]" />

                    ) : (

                      <RadioButtonUnchecked className="text-gray-300" />

                    )}


                    <span
                      className={`
                        text-sm
                        font-semibold

                        ${
                          isSelected
                            ? "text-[#1E293B]"
                            : "text-gray-600"
                        }
                      `}
                    >

                      {toArabicDigits(choice)}

                    </span>

                  </button>
                );
              }
            )}

          </div>

        </div>


        {/* Navigation */}

        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">

          <button
            type="button"

            onClick={() =>
              setCurrentIndex(
                (previous) =>
                  Math.max(
                    previous - 1,
                    0
                  )
              )
            }

            disabled={
              currentIndex === 0
            }

            className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-all duration-200"
          >

            <ArrowForward className="text-base" />

            السابق

          </button>


          <div className="flex items-center gap-2">

            {currentIndex <
            totalQuestions - 1 ? (

              <button
                type="button"

                onClick={() =>
                  setCurrentIndex(
                    (previous) =>
                      Math.min(
                        previous +
                          1,

                        totalQuestions -
                          1
                      )
                  )
                }

                className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-sm font-bold text-white shadow-sm hover:opacity-95 transition-all duration-200"

                style={{
                  backgroundColor:
                    "#318dce",
                }}
              >

                التالي

                <ArrowBack className="text-base" />

              </button>

            ) : (

              <button
                type="button"

                onClick={() => { const empty = examQuestions.filter(q=>q.type === "essay" && !String(answers[q.id] ?? "").trim()).length; if (!empty || window.confirm(`لم تُجب عن ${empty} سؤال مقالي، وستُحسب درجته صفرًا. هل تريد المتابعة؟`)) triggerSubmit(false); }}

                disabled={
                  isSubmitting
                }

                className="rounded-xl px-4 py-2 text-sm font-bold text-white shadow-sm hover:opacity-95 transition-all duration-200 disabled:opacity-60"

                style={{
                  backgroundColor:
                    "#318dce",
                }}
              >

                {isSubmitting
                  ? "جاري التسليم..."
                  : `تسليم ${examLabel}`}

              </button>

            )}

          </div>

        </div>

      </div>

    </Container>
  );
}


const extractStudentId = (session) => {
  const user = session?.user ?? session;
  const student = user?.student || user?.profile || user?.user ||
    user?.data?.student || user?.data?.user || user;
  return student?._id || student?.id || student?.studentId || null;
};

export default function ActiveQuizRoute() {
  const { examId } = useParams();
  const authUser = useAuthUser();
  const studentId = extractStudentId(authUser()) || extractStudentId(getStoredUser());
  const legacyKey = studentId ? "quiz_answers_" + studentId + "_" + examId : null;

  return <ActiveQuizPage key={legacyKey ?? examId} examId={examId} legacyKey={legacyKey} />;
}