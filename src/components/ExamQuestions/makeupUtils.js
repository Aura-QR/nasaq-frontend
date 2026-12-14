
export const makeupId = x => typeof x === 'object' && x ? x._id || x.id : x;
export const isMakeup = x => Boolean(x?.isMakeup || x?.originalExamId || x?.originalExam);
