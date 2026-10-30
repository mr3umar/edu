// Central catalog for every error code a ServiceResult can carry — the
// generic ones (UnknownError/ParamMissingError/InvalidParamError/ServerError/
// Locked) plus each service's own ErrorCodes (NotFound, NOT_FOUND,
// INCORRECT_CREDENTIAL, NoChanges, ...). Add a service-specific code here as
// soon as it shows up in domain.d.ts so it gets a real message instead of
// falling back to whatever the backend put in `description`.
const MESSAGES: Partial<Record<string, { ar: string; en: string }>> = {
  UnknownError: { ar: 'حدث خطأ غير متوقع', en: 'Something went wrong' },
  ParamMissingError: { ar: 'توجد بيانات ناقصة في الطلب', en: 'Missing required information' },
  InvalidParamError: { ar: 'بيانات غير صالحة', en: 'Invalid information provided' },
  ServerError: { ar: 'خطأ في الخادم، حاول مرة أخرى لاحقاً', en: 'Server error — please try again' },
  Locked: { ar: 'الحساب مقفل مؤقتاً', en: 'This account is temporarily locked' },
  // analyzePage: the page is already being analysed (locked a few minutes).
  LOCKED: { ar: 'يجري تحليل هذه الصفحة الآن، حاول مرة أخرى بعد بضع دقائق', en: 'This page is already being analysed. Try again in a few minutes.' },
  MISSING_TOKEN: { ar: 'وصول غير مصرح به، الرجاء تسجيل الدخول مرة أخرى', en: 'Unauthorized access — please sign in again' },
  NotFound: { ar: 'العنصر المطلوب غير موجود', en: 'Not found' },
  NOT_FOUND: { ar: 'لا يوجد حساب بهذا البريد الإلكتروني', en: 'No account found with that email' },
  INCORRECT_CREDENTIAL: { ar: 'كلمة المرور غير صحيحة', en: 'Incorrect password' },
  ALREADY_REGISTERED: { ar: 'يوجد حساب مسجّل بهذا البريد الإلكتروني بالفعل', en: 'An account with this email already exists' },
  UNAUTHORIZED: { ar: 'ليس لديك صلاحية لتنفيذ هذا الإجراء', en: 'You are not allowed to do this' },
  NoChanges: { ar: 'لا توجد تغييرات لحفظها', en: 'Nothing changed' },
  // Practice (api/practice.ts). Its LOCKED (not on the plan, or out of
  // energy) gets its own words where a session is started.
  NoItems: { ar: 'لا يوجد ما تتدرّب عليه هنا بعد', en: 'Nothing to practise here yet' },
  InvalidScope: { ar: 'نطاق التدريب غير صالح', en: 'That practice range isn’t valid' },
  SessionFinished: { ar: 'انتهت جلسة التدريب هذه', en: 'This practice session has ended' },
  AlreadyAnswered: { ar: 'تمت الإجابة عن هذا السؤال', en: 'This question is already answered' },
  InvalidAnswer: { ar: 'تعذّر قبول هذه الإجابة', en: 'That answer couldn’t be accepted' },
  // The app's own: a session still preparing after a while (waitForPractice).
  PreparingTimeout: { ar: 'تأخّر تجهيز التدريب، حاول مرة أخرى', en: 'Practice is taking too long to get ready. Try again.' },
  NoResult: { ar: 'لم تصل نتيجة إجابتك، حاول مرة أخرى', en: 'Your answer’s result didn’t come back. Try again.' },
  GenerationFailed: { ar: 'تعذّر تجهيز التدريب، حاول مرة أخرى', en: 'Practice couldn’t be prepared. Try again.' },
  // The app's own: no answer within API_TIMEOUT_MS (http.ts).
  Timeout: { ar: 'استغرق الخادم وقتًا طويلًا في الرد، حاول مرة أخرى', en: 'The server took too long to answer. Try again.' },
  NetworkError: { ar: 'تعذّر الاتصال بالخادم', en: 'Could not reach the server' },
  HTTPError: { ar: 'حدث خطأ أثناء الاتصال بالخادم', en: 'A server communication error occurred' },
};

export function messageForCode(code: string, lang: 'ar' | 'en', fallback?: string): string {
  return MESSAGES[code]?.[lang] ?? fallback ?? code;
}

// Every non-2xx response from this backend is a ServiceResult:
// { app, service, data, warnings, error: { code, description }, instanceId }.
// ApiError carries that `code` through (rather than collapsing it to a
// generic "request failed") so callers can branch on it or just show the
// localized message.
export class ApiError extends Error {
  code: string;
  httpStatus?: number;
  missingParams?: string[];

  constructor(code: string, description?: string, httpStatus?: number, missingParams?: string[]) {
    super(description || code);
    this.name = 'ApiError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.missingParams = missingParams;
  }

  messageFor(lang: 'ar' | 'en'): string {
    return messageForCode(this.code, lang, this.message);
  }
}

export function errorMessage(err: unknown, lang: 'ar' | 'en'): string {
  if (err instanceof ApiError) return err.messageFor(lang);
  if (err instanceof Error) return err.message;
  return String(err);
}
