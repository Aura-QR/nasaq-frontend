import { CheckCircleRounded, HourglassTopRounded, ReplayRounded } from "@mui/icons-material";

export const SUBMISSION_STATE = {
  submitted: { label: "تم التسليم، بانتظار المراجعة", color: "#4e8dcc", background: "#edf6ff", Icon: HourglassTopRounded },
  accepted: { label: "قُبل الواجب", color: "#2f9e6a", background: "#e9f7ef", Icon: CheckCircleRounded },
  returned: { label: "أُعيد للتعديل", color: "#d76760", background: "#fff0ef", Icon: ReplayRounded },
};
