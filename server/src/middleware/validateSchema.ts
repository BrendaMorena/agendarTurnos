import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

export interface ValidationDetail {
  field: string | null;
  message: string;
}

export class SchemaValidationError extends Error {
  public readonly details: ValidationDetail[];

  constructor(message: string, details: ValidationDetail[]) {
    super(message);
    this.name = 'SchemaValidationError';
    this.details = details;
  }
}

type ValidationSource = 'body' | 'query' | 'params';

const formatZodIssues = (error: z.ZodError): ValidationDetail[] =>
  error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.map(String).join('.') : null,
    message: issue.message,
  }));

const createValidator =
  (source: ValidationSource) =>
  (schema: z.ZodType, fallbackMessage?: string) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const rawData: unknown = req[source] ?? {};
    const parsed = schema.safeParse(rawData);

    if (!parsed.success) {
      const details = formatZodIssues(parsed.error);
      const primaryMessage =
        details[0]?.message ??
        fallbackMessage ??
        `Los datos enviados en ${source} son inválidos`;
      next(new SchemaValidationError(primaryMessage, details));
      return;
    }

    if (source === 'body') {
      req.body = parsed.data;
    }

    next();
  };

export const validateBody = createValidator('body');
export const validateQuery = createValidator('query');
export const validateParams = createValidator('params');
