import { Request, Response, NextFunction } from "express";
import { ZodSchema, ZodError } from "zod";

/**
 * Middleware to validate request body against a Zod schema
 * Returns 400 with validation errors if validation fails
 */
export const validateRequest = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          message: "Validation failed",
          errors: (error as any).issues.map((e: any) => ({
            path: e.path.join("."),
            message: e.message,
          })),
        });
      }
      return res.status(400).json({ message: "Invalid request data" });
    }
  };
};
