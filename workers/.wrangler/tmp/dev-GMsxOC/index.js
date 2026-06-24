var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/utils/env.ts
var getMissingEnvKeys = /* @__PURE__ */ __name((env, keys) => keys.filter((key) => !env[key]).map(String), "getMissingEnvKeys");

// src/utils/response.ts
var createCorsHeaders = /* @__PURE__ */ __name(() => ({
  "Access-Control-Allow-Credentials": "true",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Internal-API-Key",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Origin": "*",
  "Content-Type": "application/json; charset=utf-8"
}), "createCorsHeaders");
var jsonSuccess = /* @__PURE__ */ __name((data, { requestId, status = 200 }) => new Response(
  JSON.stringify({
    data,
    error: null,
    requestId,
    success: true
  }),
  {
    headers: createCorsHeaders(),
    status
  }
), "jsonSuccess");
var jsonError = /* @__PURE__ */ __name((error, { requestId, status = 400 }) => new Response(
  JSON.stringify({
    data: null,
    error,
    requestId,
    success: false
  }),
  {
    headers: createCorsHeaders(),
    status
  }
), "jsonError");
var handleOptions = /* @__PURE__ */ __name(() => new Response(null, {
  headers: createCorsHeaders(),
  status: 204
}), "handleOptions");

// src/routes/auth.ts
var createSkeletonMessage = /* @__PURE__ */ __name((route) => `${route} is prepared in the Workers skeleton and will be implemented after Supabase and session migration.`, "createSkeletonMessage");
var handleAuthMe = /* @__PURE__ */ __name((requestId) => jsonError(
  {
    code: "UNAUTHORIZED",
    message: "Authentication is required."
  },
  {
    requestId,
    status: 401
  }
), "handleAuthMe");
var handleLiffLogin = /* @__PURE__ */ __name(async (request, env, requestId) => {
  const body = await request.json().catch(() => null);
  const missingKeys = getMissingEnvKeys(env, ["APP_SESSION_SECRET", "LINE_LOGIN_CHANNEL_ID"]);
  if (missingKeys.length > 0) {
    return jsonError(
      {
        code: "WORKERS_ENV_MISSING",
        message: `Missing required env keys: ${missingKeys.join(", ")}`
      },
      {
        requestId,
        status: 500
      }
    );
  }
  return jsonSuccess(
    {
      received: body,
      routeStatus: "skeleton_ready",
      summary: createSkeletonMessage("/api/v1/auth/liff/login")
    },
    {
      requestId,
      status: 202
    }
  );
}, "handleLiffLogin");
var handleLogout = /* @__PURE__ */ __name((requestId) => jsonSuccess(
  {
    loggedOut: true,
    routeStatus: "skeleton_ready",
    summary: createSkeletonMessage("/api/v1/auth/logout")
  },
  {
    requestId
  }
), "handleLogout");

// src/routes/check-ins.ts
var handleListCheckIns = /* @__PURE__ */ __name((requestId) => jsonSuccess(
  {
    items: [],
    routeStatus: "skeleton_ready",
    summary: "Check-in route is ready for Supabase integration."
  },
  {
    requestId,
    status: 200
  }
), "handleListCheckIns");

// src/routes/follows.ts
var handleListFollows = /* @__PURE__ */ __name((requestId) => jsonSuccess(
  {
    items: [],
    routeStatus: "skeleton_ready",
    summary: "Follow relationship route is ready for Supabase integration."
  },
  {
    requestId,
    status: 200
  }
), "handleListFollows");

// src/services/health-service.ts
var buildHealthPayload = /* @__PURE__ */ __name((env) => {
  const missingRequiredForAuth = getMissingEnvKeys(env, [
    "APP_SESSION_SECRET",
    "LINE_LOGIN_CHANNEL_ID"
  ]);
  const missingRequiredForSupabase = getMissingEnvKeys(env, [
    "SUPABASE_SERVICE_ROLE_KEY",
    "SUPABASE_URL"
  ]);
  return {
    mode: env.APP_ENV ?? "development",
    status: "ok",
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    workers: {
      authReady: missingRequiredForAuth.length === 0,
      missingRequiredForAuth,
      missingRequiredForSupabase,
      supabaseReady: missingRequiredForSupabase.length === 0
    }
  };
}, "buildHealthPayload");

// src/routes/health.ts
var handleHealth = /* @__PURE__ */ __name((env, requestId) => jsonSuccess(buildHealthPayload(env), { requestId }), "handleHealth");

// src/middleware/internal-auth.ts
var verifyInternalApiKey = /* @__PURE__ */ __name((request, env) => {
  const providedKey = request.headers.get("X-Internal-API-Key");
  return Boolean(env.INTERNAL_API_KEY && providedKey && providedKey === env.INTERNAL_API_KEY);
}, "verifyInternalApiKey");

// src/clients/supabase.ts
var createSupabaseAdminHeaders = /* @__PURE__ */ __name((env) => ({
  apikey: env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`,
  "Content-Type": "application/json"
}), "createSupabaseAdminHeaders");
var getSupabaseRestBaseUrl = /* @__PURE__ */ __name((env) => {
  if (!env.SUPABASE_URL) {
    return null;
  }
  return `${env.SUPABASE_URL}/rest/v1`;
}, "getSupabaseRestBaseUrl");
var fetchFromSupabase = /* @__PURE__ */ __name(async (env, path, init) => {
  const baseUrl = getSupabaseRestBaseUrl(env);
  if (!baseUrl || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Supabase env is not configured.");
  }
  const response = await fetch(`${baseUrl}/${path}`, {
    ...init,
    headers: {
      ...createSupabaseAdminHeaders(env),
      ...init?.headers ?? {}
    }
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Supabase request failed: ${response.status} ${errorText}`);
  }
  return await response.json();
}, "fetchFromSupabase");

// src/services/providers/line-message-provider.ts
var LINE_PUSH_MESSAGE_URL = "https://api.line.me/v2/bot/message/push";
var buildLineTextMessage = /* @__PURE__ */ __name((payload) => `${payload.title}
${payload.body}`, "buildLineTextMessage");
var LineMessageProvider = class {
  constructor(env) {
    this.env = env;
  }
  static {
    __name(this, "LineMessageProvider");
  }
  mode = "line";
  providerName = "line";
  async send(payload) {
    if (!this.env.LINE_MESSAGING_ACCESS_TOKEN) {
      return {
        errorMessage: "LINE_MESSAGING_ACCESS_TOKEN is not configured.",
        provider: this.providerName,
        status: "failed"
      };
    }
    const response = await fetch(LINE_PUSH_MESSAGE_URL, {
      body: JSON.stringify({
        messages: [
          {
            text: buildLineTextMessage(payload),
            type: "text"
          }
        ],
        to: payload.recipientLineUserId
      }),
      headers: {
        Authorization: `Bearer ${this.env.LINE_MESSAGING_ACCESS_TOKEN}`,
        "Content-Type": "application/json"
      },
      method: "POST"
    });
    if (!response.ok) {
      const errorText = await response.text();
      return {
        errorMessage: `LINE push request failed: ${response.status} ${errorText || response.statusText}`,
        provider: this.providerName,
        status: "failed"
      };
    }
    return {
      provider: this.providerName,
      providerMessageId: response.headers.get("x-line-request-id") ?? void 0,
      status: "sent"
    };
  }
};

// src/services/providers/mock-message-provider.ts
var MockMessageProvider = class {
  static {
    __name(this, "MockMessageProvider");
  }
  mode = "mock";
  providerName = "mock";
  async send(payload) {
    return {
      provider: this.providerName,
      providerMessageId: `mock-${payload.deliveryType}-${Date.now()}`,
      status: "sent"
    };
  }
};
var SimulatedFailureMessageProvider = class {
  static {
    __name(this, "SimulatedFailureMessageProvider");
  }
  mode = "simulate_failure";
  providerName = "mock";
  async send() {
    return {
      errorMessage: "Simulated delivery failure.",
      provider: this.providerName,
      status: "failed"
    };
  }
};

// src/services/providers/message-provider-factory.ts
var resolveProviderMode = /* @__PURE__ */ __name((env) => {
  if (env.LINE_MESSAGE_PROVIDER_MODE === "line") {
    return "line";
  }
  if (env.LINE_MESSAGE_PROVIDER_MODE === "simulate_failure") {
    return "simulate_failure";
  }
  return "mock";
}, "resolveProviderMode");
var createMessageProvider = /* @__PURE__ */ __name((env) => {
  const mode = resolveProviderMode(env);
  if (mode === "line") {
    return new LineMessageProvider(env);
  }
  if (mode === "simulate_failure") {
    return new SimulatedFailureMessageProvider();
  }
  return new MockMessageProvider();
}, "createMessageProvider");

// src/services/message-delivery-service.ts
var buildDeliveryPayload = /* @__PURE__ */ __name(({
  deliveryType,
  recipientLineUserId,
  subjectName
}) => {
  if (deliveryType === "daily_check_in") {
    return {
      body: `${subjectName}\u3055\u3093\u3001\u4ECA\u65E5\u306E\u5B89\u5426\u78BA\u8A8D\u3067\u3059\u3002LINE \u30DF\u30CB\u30A2\u30D7\u30EA\u3067\u300C\u7121\u4E8B\u3067\u3059\u300D\u307E\u305F\u306F\u300C\u52A9\u3051\u304C\u5FC5\u8981\u3067\u3059\u300D\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002`,
      deliveryType,
      recipientLineUserId,
      title: "\u4ECA\u65E5\u306E\u5B89\u5426\u78BA\u8A8D"
    };
  }
  if (deliveryType === "reminder") {
    return {
      body: `${subjectName}\u3055\u3093\u3001\u307E\u3060\u8FD4\u4FE1\u304C\u78BA\u8A8D\u3067\u304D\u3066\u3044\u307E\u305B\u3093\u3002\u304A\u624B\u3059\u304D\u306E\u969B\u306B\u5B89\u5426\u78BA\u8A8D\u3078\u8FD4\u4FE1\u3057\u3066\u304F\u3060\u3055\u3044\u3002`,
      deliveryType,
      recipientLineUserId,
      title: "\u672A\u8FD4\u4FE1\u30EA\u30DE\u30A4\u30F3\u30C9"
    };
  }
  return {
    body: `${subjectName}\u3055\u3093\u3078\u306E\u8FD4\u4FE1\u304C\u4E00\u5B9A\u6642\u9593\u78BA\u8A8D\u3067\u304D\u307E\u305B\u3093\u3002\u78BA\u8A8D\u8005\u306B\u3088\u308B\u8FFD\u52A0\u30D5\u30A9\u30ED\u30FC\u304C\u5FC5\u8981\u3067\u3059\u3002`,
    deliveryType,
    recipientLineUserId,
    title: "\u672A\u8FD4\u4FE1\u8D85\u904E\u901A\u77E5"
  };
}, "buildDeliveryPayload");
var sendAndRecordDelivery = /* @__PURE__ */ __name(async ({
  checkInJobId,
  env,
  payload
}) => {
  const provider = createMessageProvider(env);
  let result;
  try {
    result = await provider.send(payload);
  } catch (error) {
    result = {
      errorMessage: error instanceof Error ? error.message : "Unknown provider error.",
      provider: provider.providerName,
      status: "failed"
    };
  }
  await fetchFromSupabase(
    env,
    "message_deliveries?select=check_in_job_id,delivery_type,delivery_status,provider,provider_message_id,error_message,recipient_line_user_id",
    {
      body: JSON.stringify({
        check_in_job_id: checkInJobId,
        delivered_at: result.status === "sent" ? (/* @__PURE__ */ new Date()).toISOString() : null,
        delivery_status: result.status,
        delivery_type: payload.deliveryType,
        error_message: result.errorMessage ?? null,
        provider: result.provider,
        provider_message_id: result.providerMessageId ?? null,
        recipient_line_user_id: payload.recipientLineUserId
      }),
      headers: {
        Prefer: "return=representation"
      },
      method: "POST"
    }
  );
  return result;
}, "sendAndRecordDelivery");

// src/services/daily-check-in-job-service.ts
var DAILY_JOB_WINDOW_MINUTES = 10;
var getTodayDateKey = /* @__PURE__ */ __name(() => {
  const now = /* @__PURE__ */ new Date();
  const year = now.getFullYear();
  const month = `${now.getMonth() + 1}`.padStart(2, "0");
  const day = `${now.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}, "getTodayDateKey");
var parseDailyTimeToToday = /* @__PURE__ */ __name((dailyCheckTime) => {
  const [hour = "20", minute = "00"] = dailyCheckTime.split(":");
  const now = /* @__PURE__ */ new Date();
  const date = new Date(now);
  date.setHours(Number(hour), Number(minute), 0, 0);
  return date;
}, "parseDailyTimeToToday");
var minutesBetween = /* @__PURE__ */ __name((target, base) => Math.abs(Math.floor((target.getTime() - base.getTime()) / (1e3 * 60))), "minutesBetween");
var runDailyCheckInJob = /* @__PURE__ */ __name(async (env, options) => {
  const relationships = await fetchFromSupabase(
    env,
    "follow_relationships?status=eq.active&select=id,daily_check_time,target_user:users!follow_relationships_target_user_id_fkey(display_name,line_user_id)"
  );
  if (relationships.length === 0) {
    return {
      createdCount: 0,
      eligibleCount: 0,
      skippedCount: 0
    };
  }
  const todayDateKey = getTodayDateKey();
  const existingJobs = await fetchFromSupabase(
    env,
    `check_in_jobs?scheduled_at=gte.${todayDateKey}T00:00:00&scheduled_at=lt.${todayDateKey}T23:59:59.999&source=eq.daily&select=id,follow_relationship_id,scheduled_at,source`
  );
  const existingRelationshipIds = new Set(existingJobs.map((job) => job.follow_relationship_id));
  const now = /* @__PURE__ */ new Date();
  const force = options?.force === true;
  let eligibleCount = 0;
  let createdCount = 0;
  for (const relationship of relationships) {
    const scheduledToday = parseDailyTimeToToday(relationship.daily_check_time);
    if (!force && minutesBetween(scheduledToday, now) > DAILY_JOB_WINDOW_MINUTES) {
      continue;
    }
    eligibleCount += 1;
    if (existingRelationshipIds.has(relationship.id)) {
      continue;
    }
    const createdJobs = await fetchFromSupabase(
      env,
      "check_in_jobs?select=id,follow_relationship_id,scheduled_at,source",
      {
        body: JSON.stringify({
          follow_relationship_id: relationship.id,
          scheduled_at: scheduledToday.toISOString(),
          source: "daily",
          status: "sent"
        }),
        headers: {
          Prefer: "return=representation"
        },
        method: "POST"
      }
    );
    const createdJob = createdJobs[0];
    if (createdJob && relationship.target_user?.line_user_id) {
      await sendAndRecordDelivery({
        checkInJobId: createdJob.id,
        env,
        payload: buildDeliveryPayload({
          deliveryType: "daily_check_in",
          recipientLineUserId: relationship.target_user.line_user_id,
          subjectName: relationship.target_user.display_name
        })
      });
    }
    createdCount += 1;
  }
  return {
    createdCount,
    eligibleCount,
    forceApplied: force,
    skippedCount: Math.max(0, eligibleCount - createdCount)
  };
}, "runDailyCheckInJob");

// src/services/reminder-job-service.ts
var DEFAULT_REMINDER_DELAY_MINUTES = 30;
var REMINDER_GRACE_MINUTES = 120;
var minutesSince = /* @__PURE__ */ __name((value) => {
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) {
    return 0;
  }
  return Math.max(0, Math.floor((Date.now() - timestamp) / (1e3 * 60)));
}, "minutesSince");
var updateCheckInJobStatus = /* @__PURE__ */ __name(async ({
  env,
  jobId,
  status
}) => {
  await fetchFromSupabase(env, `check_in_jobs?id=eq.${jobId}&select=id`, {
    body: JSON.stringify({
      status
    }),
    headers: {
      Prefer: "return=representation"
    },
    method: "PATCH"
  });
}, "updateCheckInJobStatus");
var runReminderJobScan = /* @__PURE__ */ __name(async (env) => {
  const relationships = await fetchFromSupabase(
    env,
    "follow_relationships?select=id,reminder_delay_minutes,follower_user:users!follow_relationships_follower_user_id_fkey(line_user_id),target_user:users!follow_relationships_target_user_id_fkey(display_name,line_user_id)"
  );
  if (relationships.length === 0) {
    return {
      escalatedCount: 0,
      remindedCount: 0,
      scannedCount: 0
    };
  }
  const reminderDelayByRelationshipId = new Map(
    relationships.map((row) => [row.id, row.reminder_delay_minutes])
  );
  const relationshipFilter = relationships.map((row) => `"${row.id}"`).join(",");
  const jobs = await fetchFromSupabase(
    env,
    `check_in_jobs?follow_relationship_id=in.(${relationshipFilter})&status=in.(sent,reminded)&select=id,follow_relationship_id,scheduled_at,sent_at,status&order=scheduled_at.desc`
  );
  if (jobs.length === 0) {
    return {
      escalatedCount: 0,
      remindedCount: 0,
      scannedCount: 0
    };
  }
  const jobFilter = jobs.map((job) => `"${job.id}"`).join(",");
  const responses = await fetchFromSupabase(
    env,
    `check_in_responses?check_in_job_id=in.(${jobFilter})&select=check_in_job_id`
  );
  const deliveries = await fetchFromSupabase(
    env,
    `message_deliveries?check_in_job_id=in.(${jobFilter})&delivery_type=in.(reminder,overdue_alert)&select=check_in_job_id,delivery_type,delivery_status`
  );
  const respondedJobIds = new Set(responses.map((row) => row.check_in_job_id));
  const relationshipById = new Map(relationships.map((row) => [row.id, row]));
  const reminderDeliveryJobIds = new Set(
    deliveries.filter((row) => row.delivery_type === "reminder" && row.delivery_status === "sent").map((row) => row.check_in_job_id ?? "")
  );
  const overdueDeliveryJobIds = new Set(
    deliveries.filter((row) => row.delivery_type === "overdue_alert" && row.delivery_status === "sent").map((row) => row.check_in_job_id ?? "")
  );
  let remindedCount = 0;
  let escalatedCount = 0;
  for (const job of jobs) {
    if (respondedJobIds.has(job.id)) {
      continue;
    }
    const reminderDelayMinutes = reminderDelayByRelationshipId.get(job.follow_relationship_id) ?? DEFAULT_REMINDER_DELAY_MINUTES;
    const relationship = relationshipById.get(job.follow_relationship_id);
    const elapsedMinutes = minutesSince(job.sent_at ?? job.scheduled_at);
    if (job.status === "sent" && elapsedMinutes >= reminderDelayMinutes) {
      if (!reminderDeliveryJobIds.has(job.id)) {
        const recipientLineUserId = relationship?.target_user?.line_user_id;
        const subjectName = relationship?.target_user?.display_name ?? "\u3054\u5BB6\u65CF";
        if (recipientLineUserId) {
          const result = await sendAndRecordDelivery({
            checkInJobId: job.id,
            env,
            payload: buildDeliveryPayload({
              deliveryType: "reminder",
              recipientLineUserId,
              subjectName
            })
          });
          if (result.status !== "sent") {
            continue;
          }
        } else {
          continue;
        }
      }
      await updateCheckInJobStatus({
        env,
        jobId: job.id,
        status: "reminded"
      });
      remindedCount += 1;
      continue;
    }
    if (job.status === "reminded" && elapsedMinutes >= reminderDelayMinutes + REMINDER_GRACE_MINUTES) {
      if (!overdueDeliveryJobIds.has(job.id)) {
        const recipientLineUserId = relationship?.follower_user?.line_user_id;
        const subjectName = relationship?.target_user?.display_name ?? "\u3054\u5BB6\u65CF";
        if (recipientLineUserId) {
          const result = await sendAndRecordDelivery({
            checkInJobId: job.id,
            env,
            payload: buildDeliveryPayload({
              deliveryType: "overdue_alert",
              recipientLineUserId,
              subjectName
            })
          });
          if (result.status !== "sent") {
            continue;
          }
        } else {
          continue;
        }
      }
      await updateCheckInJobStatus({
        env,
        jobId: job.id,
        status: "overdue"
      });
      escalatedCount += 1;
      continue;
    }
    if (job.status === "sent" || job.status === "reminded") {
      continue;
    }
  }
  return {
    escalatedCount,
    remindedCount,
    scannedCount: jobs.length
  };
}, "runReminderJobScan");

// src/routes/internal-jobs.ts
var handleDailyCheckInJob = /* @__PURE__ */ __name(async (request, env, requestId) => {
  if (!verifyInternalApiKey(request, env)) {
    return jsonError(
      {
        code: "FORBIDDEN",
        message: "A valid internal API key is required."
      },
      {
        requestId,
        status: 403
      }
    );
  }
  try {
    const body = await request.json().catch(() => ({}));
    const result = await runDailyCheckInJob(env, {
      force: body.force === true
    });
    return jsonSuccess(
      {
        accepted: true,
        routeStatus: "executed",
        summary: "Daily check-in job completed.",
        ...result
      },
      {
        requestId,
        status: 202
      }
    );
  } catch (error) {
    return jsonError(
      {
        code: "DAILY_CHECK_IN_JOB_FAILED",
        message: error instanceof Error ? error.message : "Daily check-in job failed."
      },
      {
        requestId,
        status: 500
      }
    );
  }
}, "handleDailyCheckInJob");
var handleReminderJob = /* @__PURE__ */ __name(async (request, env, requestId) => {
  if (!verifyInternalApiKey(request, env)) {
    return jsonError(
      {
        code: "FORBIDDEN",
        message: "A valid internal API key is required."
      },
      {
        requestId,
        status: 403
      }
    );
  }
  try {
    const result = await runReminderJobScan(env);
    return jsonSuccess(
      {
        accepted: true,
        routeStatus: "executed",
        summary: "Reminder job scan completed.",
        ...result
      },
      {
        requestId,
        status: 202
      }
    );
  } catch (error) {
    return jsonError(
      {
        code: "REMINDER_JOB_FAILED",
        message: error instanceof Error ? error.message : "Reminder job failed."
      },
      {
        requestId,
        status: 500
      }
    );
  }
}, "handleReminderJob");

// src/utils/request-id.ts
var createRequestId = /* @__PURE__ */ __name(() => crypto.randomUUID(), "createRequestId");

// src/index.ts
var notFound = /* @__PURE__ */ __name((requestId) => jsonError(
  {
    code: "NOT_FOUND",
    message: "The requested Workers route was not found."
  },
  {
    requestId,
    status: 404
  }
), "notFound");
var src_default = {
  async fetch(request, env) {
    const requestId = createRequestId();
    const { method } = request;
    const url = new URL(request.url);
    const { pathname } = url;
    if (method === "OPTIONS") {
      return handleOptions();
    }
    if (method === "GET" && pathname === "/health") {
      return handleHealth(env, requestId);
    }
    if (method === "POST" && pathname === "/api/v1/auth/liff/login") {
      return handleLiffLogin(request, env, requestId);
    }
    if (method === "GET" && pathname === "/api/v1/auth/me") {
      return handleAuthMe(requestId);
    }
    if (method === "POST" && pathname === "/api/v1/auth/logout") {
      return handleLogout(requestId);
    }
    if (method === "GET" && pathname === "/api/v1/follows") {
      return handleListFollows(requestId);
    }
    if (method === "GET" && pathname === "/api/v1/check-ins") {
      return handleListCheckIns(requestId);
    }
    if (method === "POST" && pathname === "/internal/jobs/check-ins/daily") {
      return handleDailyCheckInJob(request, env, requestId);
    }
    if (method === "POST" && pathname === "/internal/jobs/check-ins/reminder") {
      return handleReminderJob(request, env, requestId);
    }
    return notFound(requestId);
  }
};

// node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    return Response.json(error, {
      status: 500,
      headers: { "MF-Experimental-Error-Stack": "true" }
    });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError2;

// .wrangler/tmp/bundle-pdorqA/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-pdorqA/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
