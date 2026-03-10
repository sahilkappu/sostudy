class ApiResponse {
  constructor(res) {
    this.res = res;
  }

  // Success Response
  success(data, message = "Success", statusCode = 200) {
    return this.res.status(statusCode).json({
      status: statusCode,
      success: true,
      message,
      data,
    });
  }

  // Error Response
  error(errors, statusCode = 500, type) {
    if (type) {
      return this.res.status(statusCode).json({
        status: statusCode,
        success: false,
        errors: [errors].flat(),
        type,
      });
    }
    return this.res.status(statusCode).json({
      status: statusCode,
      success: false,
      errors: [errors].flat(),
    });
  }

  // Not Found Response
  notFound(errors = "Resource not found") {
    return this.error(errors, 404);
  }

  // Forbidden Response
  forbidden(errors = "Resource not found") {
    return this.error(errors, 403);
  }

  // Conflict Response (e.g., for already exists)
  conflict(errors = "Resource already exists") {
    return this.error(errors, 409);
  }

  // Bad Request Response
  badRequest(errors = "Bad request", type) {
    if (type) {
      return this.error(errors, 400, type);
    }
    return this.error(errors, 400);
  }

  // Unauthorized Response
  unauthorized(errors = "Unauthorized access") {
    return this.error(errors, 401);
  }
  streamInit() {
    this.res.setHeader("Content-Type", "text/event-stream");
    this.res.setHeader("Cache-Control", "no-cache");
    this.res.setHeader("Connection", "keep-alive");
    this.res.flushHeaders?.();
  }

  streamData(data, event = "message") {
    const payload = typeof data === "string" ? data : JSON.stringify(data);
    this.res.write(`event: ${event}\ndata: ${payload}\n\n`);
  }

  streamError(message) {
    this.res.write(`event: error\ndata: ${message}\n\n`);
  }

  streamEnd() {
    this.res.write(`event: end\ndata: Stream closed\n\n`);
    this.res.end();
  }
  // Custom Response
  custom(status, message, data = null, statusCode = 200) {
    return this.res.status(statusCode).json({
      status,
      message,
      data,
    });
  }
}

export default ApiResponse;
