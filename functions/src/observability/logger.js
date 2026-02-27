/**
 * Structured logging utility for AI generation Cloud Functions.
 *
 * Outputs JSON objects compatible with Google Cloud Logging structured fields.
 * All log entries include workspaceId, userId, and function name for correlation.
 *
 * Error categories:
 *   - AUTH        : authentication / authorization failures
 *   - VALIDATION  : bad request payload
 *   - PROVIDER    : upstream AI model errors (Gemini / Imagen)
 *   - STORAGE     : Firebase Storage upload failures
 *   - PARSE       : AI response parsing failures
 *   - UNKNOWN     : catch-all
 */

const ERROR_CATEGORY = {
    AUTH: 'AUTH',
    VALIDATION: 'VALIDATION',
    PROVIDER: 'PROVIDER',
    STORAGE: 'STORAGE',
    PARSE: 'PARSE',
    UNKNOWN: 'UNKNOWN',
};

/**
 * Builds a base context object reused across all log entries for a request.
 *
 * @param {string} functionName - e.g. 'generateAIContent'
 * @param {string} userId
 * @param {string} workspaceId
 * @param {string} [requestId]
 * @returns {object}
 */
function createRequestContext(functionName, userId, workspaceId, requestId) {
    return {
        fn: functionName,
        uid: userId,
        wid: workspaceId,
        rid: requestId || 'unknown',
        ts: new Date().toISOString(),
    };
}

/**
 * Logs a structured INFO entry.
 * @param {object} ctx - from createRequestContext
 * @param {string} event - short event name (e.g. 'request_start', 'generation_ok')
 * @param {object} [data] - additional structured fields
 */
function logInfo(ctx, event, data = {}) {
    console.log(JSON.stringify({
        severity: 'INFO',
        ...ctx,
        event,
        ...data,
    }));
}

/**
 * Logs a structured WARNING entry.
 * @param {object} ctx
 * @param {string} event
 * @param {object} [data]
 */
function logWarn(ctx, event, data = {}) {
    console.warn(JSON.stringify({
        severity: 'WARNING',
        ...ctx,
        event,
        ...data,
    }));
}

/**
 * Logs a structured ERROR entry with error categorization.
 * @param {object} ctx
 * @param {string} event
 * @param {Error|string} error
 * @param {string} [category] - one of ERROR_CATEGORY values
 */
function logError(ctx, event, error, category = ERROR_CATEGORY.UNKNOWN) {
    console.error(JSON.stringify({
        severity: 'ERROR',
        ...ctx,
        event,
        errorCategory: category,
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined,
    }));
}

module.exports = {
    ERROR_CATEGORY,
    createRequestContext,
    logInfo,
    logWarn,
    logError,
};
