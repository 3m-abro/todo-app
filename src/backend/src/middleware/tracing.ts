import { Request, Response, NextFunction } from 'express';
import { trace, context, SpanStatusCode, SpanKind } from '@opentelemetry/api';
import { SemanticAttributes } from '@opentelemetry/semantic-conventions';

// Create tracer
const tracer = trace.getTracer('todo-app-backend', '1.0.0');

export const tracingMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const span = tracer.startSpan(`${req.method} ${req.path}`, {
    kind: SpanKind.SERVER,
    attributes: {
      [SemanticAttributes.HTTP_METHOD]: req.method,
      [SemanticAttributes.HTTP_URL]: req.url,
      [SemanticAttributes.HTTP_USER_AGENT]: req.get('User-Agent') || 'unknown',
      [SemanticAttributes.HTTP_REQUEST_CONTENT_LENGTH]: req.get('Content-Length') || 0,
    },
  });

  // Add request ID to context
  const requestId = req.get('X-Request-ID') || generateRequestId();
  req.requestId = requestId;
  
  span.setAttributes({
    'request.id': requestId,
    'request.ip': req.ip,
    'request.host': req.get('Host'),
  });

  // Store span in request for later use
  req.span = span;

  // Wrap response methods to capture status and duration
  const originalSend = res.send;
  const originalJson = res.json;
  const originalEnd = res.end;

  res.send = function(body: any) {
    span.setAttributes({
      [SemanticAttributes.HTTP_STATUS_CODE]: res.statusCode,
      [SemanticAttributes.HTTP_RESPONSE_CONTENT_LENGTH]: res.get('Content-Length') || 0,
    });

    if (res.statusCode >= 400) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: `HTTP ${res.statusCode}` });
      span.recordException(new Error(`HTTP ${res.statusCode}`));
    } else {
      span.setStatus({ code: SpanStatusCode.OK });
    }

    span.end();
    return originalSend.call(this, body);
  };

  res.json = function(obj: any) {
    span.setAttributes({
      [SemanticAttributes.HTTP_STATUS_CODE]: res.statusCode,
      [SemanticAttributes.HTTP_RESPONSE_CONTENT_LENGTH]: JSON.stringify(obj).length,
    });

    if (res.statusCode >= 400) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: `HTTP ${res.statusCode}` });
      span.recordException(new Error(`HTTP ${res.statusCode}`));
    } else {
      span.setStatus({ code: SpanStatusCode.OK });
    }

    span.end();
    return originalJson.call(this, obj);
  };

  res.end = function(chunk?: any, encoding?: any) {
    span.setAttributes({
      [SemanticAttributes.HTTP_STATUS_CODE]: res.statusCode,
    });

    if (res.statusCode >= 400) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: `HTTP ${res.statusCode}` });
      span.recordException(new Error(`HTTP ${res.statusCode}`));
    } else {
      span.setStatus({ code: SpanStatusCode.OK });
    }

    span.end();
    return originalEnd.call(this, chunk, encoding);
  };

  // Handle errors
  req.on('error', (error: Error) => {
    span.recordException(error);
    span.setStatus({ code: SpanStatusCode.ERROR, message: error.message });
    span.end();
  });

  next();
};

export const createChildSpan = (name: string, parentSpan?: any) => {
  const span = tracer.startSpan(name, {
    kind: SpanKind.INTERNAL,
  });

  if (parentSpan) {
    span.setAttributes({
      'parent.span_id': parentSpan.spanContext().spanId,
      'parent.trace_id': parentSpan.spanContext().traceId,
    });
  }

  return span;
};

export const addSpanAttributes = (span: any, attributes: Record<string, any>) => {
  span.setAttributes(attributes);
};

export const recordSpanEvent = (span: any, name: string, attributes?: Record<string, any>) => {
  span.addEvent(name, attributes);
};

export const setSpanError = (span: any, error: Error) => {
  span.recordException(error);
  span.setStatus({ code: SpanStatusCode.ERROR, message: error.message });
};

export const generateRequestId = (): string => {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Database tracing
export const traceDatabaseQuery = async <T>(
  queryName: string,
  queryFn: () => Promise<T>,
  parentSpan?: any
): Promise<T> => {
  const span = tracer.startSpan(`db.${queryName}`, {
    kind: SpanKind.CLIENT,
    attributes: {
      'db.operation': queryName,
      'db.system': 'postgresql',
    },
  });

  if (parentSpan) {
    span.setAttributes({
      'parent.span_id': parentSpan.spanContext().spanId,
      'parent.trace_id': parentSpan.spanContext().traceId,
    });
  }

  try {
    const result = await queryFn();
    span.setStatus({ code: SpanStatusCode.OK });
    return result;
  } catch (error) {
    span.recordException(error as Error);
    span.setStatus({ code: SpanStatusCode.ERROR, message: (error as Error).message });
    throw error;
  } finally {
    span.end();
  }
};

// External API tracing
export const traceExternalApi = async <T>(
  apiName: string,
  apiFn: () => Promise<T>,
  parentSpan?: any
): Promise<T> => {
  const span = tracer.startSpan(`external.${apiName}`, {
    kind: SpanKind.CLIENT,
    attributes: {
      'http.method': 'GET',
      'http.url': apiName,
    },
  });

  if (parentSpan) {
    span.setAttributes({
      'parent.span_id': parentSpan.spanContext().spanId,
      'parent.trace_id': parentSpan.spanContext().traceId,
    });
  }

  try {
    const result = await apiFn();
    span.setStatus({ code: SpanStatusCode.OK });
    return result;
  } catch (error) {
    span.recordException(error as Error);
    span.setStatus({ code: SpanStatusCode.ERROR, message: (error as Error).message });
    throw error;
  } finally {
    span.end();
  }
};

// Service tracing
export const traceService = async <T>(
  serviceName: string,
  serviceFn: () => Promise<T>,
  parentSpan?: any
): Promise<T> => {
  const span = tracer.startSpan(`service.${serviceName}`, {
    kind: SpanKind.INTERNAL,
    attributes: {
      'service.name': serviceName,
    },
  });

  if (parentSpan) {
    span.setAttributes({
      'parent.span_id': parentSpan.spanContext().spanId,
      'parent.trace_id': parentSpan.spanContext().traceId,
    });
  }

  try {
    const result = await serviceFn();
    span.setStatus({ code: SpanStatusCode.OK });
    return result;
  } catch (error) {
    span.recordException(error as Error);
    span.setStatus({ code: SpanStatusCode.ERROR, message: (error as Error).message });
    throw error;
  } finally {
    span.end();
  }
};

// Extend Request interface
declare global {
  namespace Express {
    interface Request {
      span?: any;
      requestId?: string;
    }
  }
}


