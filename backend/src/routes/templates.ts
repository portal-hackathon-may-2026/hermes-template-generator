import { Request, Response, NextFunction } from "express";
import { generateTemplate, analyseTemplate, fixTemplate } from "../services/ai.service";
import { Router } from "express";

export const templatesRouter = Router();

export interface GenerateRequest {
  prompt: string;
  format: "markdown" | "html" | "text" | "json";
}

templatesRouter.get("/generate/mock", (_req: Request, res: Response) => {
  res.json({
    template:
      "# {{project_name}} — Weekly Status Update\n\n**Date:** {{date}}\n**Author:** {{author}}\n\n## Summary\n\n{{summary}}\n\n## Completed this week\n\n- {{item_1}}\n- {{item_2}}\n\n## Blockers\n\n{{blockers}}\n\n## Next steps\n\n{{next_steps}}",
    variables: ["project_name", "date", "author", "summary", "item_1", "item_2", "blockers", "next_steps"],
    format: "markdown",
  });
});

templatesRouter.post("/generate", async (req: Request, res: Response, next: NextFunction) => {
  const { prompt, format } = req.body as GenerateRequest;

  if (!prompt || typeof prompt !== "string" || prompt.trim() === "") {
    res.status(400).json({ error: "prompt is required" });
    return;
  }

  const validFormats = ["markdown", "html", "text", "json"];
  if (format && !validFormats.includes(format)) {
    res.status(400).json({ error: `format must be one of: ${validFormats.join(", ")}` });
    return;
  }

  try {
    const result = await generateTemplate(prompt.trim(), format ?? "markdown");
    res.json(result);
  } catch (err) {
    next(err);
  }
});

templatesRouter.post("/analyse", async (req: Request, res: Response, next: NextFunction) => {
  const { template, criteria } = req.body as { template?: string; criteria?: unknown };

  if (!template || typeof template !== "string" || template.trim() === "") {
    res.status(400).json({ error: "template is required" });
    return;
  }

  if (!Array.isArray(criteria) || criteria.length === 0) {
    res.status(400).json({ error: "criteria must be a non-empty array of strings" });
    return;
  }

  const criteriaStrings = (criteria as unknown[]).filter((c): c is string => typeof c === "string");
  if (criteriaStrings.length === 0) {
    res.status(400).json({ error: "criteria must contain at least one string" });
    return;
  }

  try {
    const report = await analyseTemplate(template.trim(), criteriaStrings);
    res.json(report);
  } catch (err) {
    next(err);
  }
});

templatesRouter.post("/fix", async (req: Request, res: Response, next: NextFunction) => {
  const { template, criterion, notes } = req.body as {
    template?: string;
    criterion?: string;
    notes?: string;
  };

  if (!template || typeof template !== "string" || template.trim() === "") {
    res.status(400).json({ error: "template is required" });
    return;
  }
  if (!criterion || typeof criterion !== "string" || criterion.trim() === "") {
    res.status(400).json({ error: "criterion is required" });
    return;
  }

  try {
    const result = await fixTemplate(template.trim(), criterion.trim(), (notes ?? "").trim());
    res.json(result);
  } catch (err) {
    next(err);
  }
});
