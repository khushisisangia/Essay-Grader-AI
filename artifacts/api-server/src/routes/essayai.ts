import Anthropic from "@anthropic-ai/sdk";
import { Router, type Request, type Response } from "express";
import {
  GenerateClassInsightsBody,
  GenerateClassInsightsResponse,
  GradeEssayBody,
  GradeEssayResponse,
} from "@workspace/api-zod";

const router = Router();

const defaultRubric = `CBSE English Essay Rubric (10 marks):
Content and relevance: 3 marks for clear understanding of the topic, relevant ideas, and sufficient development.
Organization and structure: 2 marks for coherent paragraphing, logical flow, introduction, and conclusion.
Expression and vocabulary: 2 marks for precise, varied, and appropriate language.
Grammar and mechanics: 2 marks for sentence control, punctuation, spelling, and tense accuracy.
Originality and impact: 1 mark for voice, persuasive effect, and memorable examples.`;

const demoAssignment = {
  id: "demo-persuasive-writing",
  name: "Essay #97 — Persuasive Writing",
  classSection: "Class 9A",
  maxMarks: 10,
  rubric: "5 marks for argument structure, 3 for vocabulary and expression, 2 for conclusion and grammar accuracy.",
  createdAt: "2026-04-16T09:00:00.000Z",
  status: "Graded",
  classInsight: {
    top_insight: "Most students can state an opinion, but 60% need re-teaching on connecting evidence back to the thesis in the conclusion.",
    reteach_topics: ["Persuasive structure", "Evidence-to-claim links", "Concluding restatement"],
    praise_topics: ["Topic awareness"],
  },
  essays: [
    {
      studentId: "ananya-iyer",
      studentName: "Ananya Iyer",
      fileName: "Ananya_Iyer.txt",
      text: "School uniforms should remain compulsory because they create equality and discipline. When everyone wears the same dress, students are not judged by expensive brands. Uniforms also help the school look organized during assemblies and trips. Some students say uniforms reduce personal freedom, but freedom can be shown through ideas, kindness, and achievements. Therefore, uniforms support a fair learning environment while still allowing students to develop their identity through actions.",
      status: "reviewed",
      reviewed: true,
      result: {
        score: 9,
        overall_comment: "A strong persuasive response with a clear position, relevant reasons, and a balanced counterpoint. The conclusion links well to the main argument and the expression is controlled.",
        line_feedback: [
          {
            quote: "students are not judged by expensive brands",
            feedback: "This is a specific and convincing reason that directly supports your equality argument.",
            rubric_criterion: "Argument structure",
            severity: "strength",
          },
          {
            quote: "freedom can be shown through ideas, kindness, and achievements",
            feedback: "Strong rebuttal: you respond to the opposing view instead of ignoring it.",
            rubric_criterion: "Vocabulary and expression",
            severity: "strength",
          },
        ],
        what_good_looks_like: "You could add one brief real-life example, such as a school trip or assembly, to make the argument even more vivid.",
        concept_scores: {
          "Argument structure": 9,
          "Vocabulary and expression": 9,
          "Conclusion and grammar": 9,
        },
      },
    },
    {
      studentId: "rahul-sharma",
      studentName: "Rahul Sharma",
      fileName: "Rahul_Sharma.txt",
      text: "I think mobile phones should not be allowed in class. They can disturb students and they will play games. But phones are also useful for searching meanings and taking notes. The school can allow phones only when teacher says. This will help students use technology in good way. In conclusion, phones are useful but rules are needed.",
      status: "graded",
      reviewed: false,
      result: {
        score: 7,
        overall_comment: "The essay has a clear opinion and includes both advantages and limits. It needs stronger examples and smoother grammar to become more persuasive.",
        line_feedback: [
          {
            quote: "They can disturb students and they will play games",
            feedback: "Good reason, but add a specific classroom example to make it persuasive rather than general.",
            rubric_criterion: "Argument structure",
            severity: "improvement",
          },
          {
            quote: "use technology in good way",
            feedback: "Revise to: 'use technology in a responsible way' for more accurate expression.",
            rubric_criterion: "Vocabulary and expression",
            severity: "improvement",
          },
        ],
        what_good_looks_like: "For example: 'Phones should be used only for dictionary work or teacher-approved research, not for games or chatting.'",
        concept_scores: {
          "Argument structure": 7,
          "Vocabulary and expression": 6,
          "Conclusion and grammar": 7,
        },
      },
    },
    {
      studentId: "meera-nair",
      studentName: "Meera Nair",
      fileName: "Meera_Nair.txt",
      text: "Homework is important because practice makes us better. If we do maths and english daily we remember more. However too much homework makes children tired. Teachers should give useful homework not only long homework. Homework should be checked also because students need to know mistakes.",
      status: "graded",
      reviewed: false,
      result: {
        score: 6,
        overall_comment: "The response is relevant and balanced, but the ideas are listed quickly without enough development. Grammar and capitalization also need attention.",
        line_feedback: [
          {
            quote: "useful homework not only long homework",
            feedback: "This is a thoughtful idea; explain what 'useful' means with one example.",
            rubric_criterion: "Argument structure",
            severity: "improvement",
          },
          {
            quote: "maths and english daily",
            feedback: "Capitalize subject names when used as formal school subjects: 'Maths and English'.",
            rubric_criterion: "Conclusion and grammar",
            severity: "critical",
          },
        ],
        what_good_looks_like: "Add a developed example: 'A short grammar exercise is more useful than copying three pages because it helps students correct a specific skill.'",
        concept_scores: {
          "Argument structure": 6,
          "Vocabulary and expression": 6,
          "Conclusion and grammar": 5,
        },
      },
    },
    {
      studentId: "dev-patel",
      studentName: "Dev Patel",
      fileName: "Dev_Patel.txt",
      text: "Plastic is bad. People throw plastic everywhere and animals eat it. Government should stop plastic. We should use cloth bag. It is very harmful and pollution happens. So plastic is bad for world.",
      status: "graded",
      reviewed: false,
      result: {
        score: 4,
        overall_comment: "The essay has a relevant topic and a clear concern, but the argument is repetitive and underdeveloped. It needs paragraph structure, evidence, and more precise vocabulary.",
        line_feedback: [
          {
            quote: "Plastic is bad",
            feedback: "This repeats the same idea; replace it with a specific claim about why single-use plastic is harmful.",
            rubric_criterion: "Argument structure",
            severity: "critical",
          },
          {
            quote: "pollution happens",
            feedback: "This is too vague. Explain where pollution happens: streets, drains, rivers, or oceans.",
            rubric_criterion: "Vocabulary and expression",
            severity: "critical",
          },
        ],
        what_good_looks_like: "Try: 'Single-use plastic blocks drains during monsoon and harms animals when it enters food waste.'",
        concept_scores: {
          "Argument structure": 4,
          "Vocabulary and expression": 4,
          "Conclusion and grammar": 4,
        },
      },
    },
    {
      studentId: "sana-khan",
      studentName: "Sana Khan",
      fileName: "Sana_Khan.txt",
      text: "Sports good for students. It make body strong and mind fresh. Student should play because health. No sports then boring. My school have sports day and it is nice. So sports is good.",
      status: "graded",
      reviewed: false,
      result: {
        score: 3,
        overall_comment: "The response identifies the topic, but it is too short and has frequent grammar errors. It needs complete sentences, examples, and a clearer persuasive structure.",
        line_feedback: [
          {
            quote: "Sports good for students",
            feedback: "This needs a helping verb: 'Sports are good for students.'",
            rubric_criterion: "Conclusion and grammar",
            severity: "critical",
          },
          {
            quote: "Student should play because health",
            feedback: "This idea is incomplete. Explain the reason: 'because regular exercise improves health and concentration.'",
            rubric_criterion: "Argument structure",
            severity: "critical",
          },
        ],
        what_good_looks_like: "Write a full reason: 'Students should play sports because exercise keeps the body fit and helps the mind relax after studying.'",
        concept_scores: {
          "Argument structure": 3,
          "Vocabulary and expression": 3,
          "Conclusion and grammar": 2,
        },
      },
    },
  ],
};

function getAnthropic() {
  const baseURL = process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL;
  const apiKey = process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY;

  if (!baseURL || !apiKey) {
    throw new Error("Anthropic AI integration is not configured");
  }

  return new Anthropic({ apiKey, baseURL });
}

function extractText(content: Anthropic.Message["content"]) {
  return content
    .map((block) => (block.type === "text" ? block.text : ""))
    .join("\n")
    .trim();
}

function parseJsonOnly(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error("AI response did not contain JSON");
    }
    return JSON.parse(match[0]);
  }
}

async function gradeEssayWithClaude(input: { studentName: string; essayText: string; rubric?: string; maxMarks: number }) {
  const anthropic = getAnthropic();
  const rubric = input.rubric?.trim() || defaultRubric;
  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8192,
    messages: [
      {
        role: "user",
        content: `You are an expert CBSE English teacher's assistant.

Rubric:
${rubric}

Student Essay:
${input.essayText}

Max Marks: ${input.maxMarks}

Grade this essay. Return ONLY valid JSON with this exact structure:
{
  "score": <number>,
  "overall_comment": "<2-3 sentence summary>",
  "line_feedback": [
    {
      "quote": "<exact short excerpt from student text>",
      "feedback": "<specific, actionable comment>",
      "rubric_criterion": "<which rubric point this maps to>",
      "severity": "strength" | "improvement" | "critical"
    }
  ],
  "what_good_looks_like": "<one specific example of how to improve the weakest area>",
  "concept_scores": {
    "<criterion_name>": <score_out_of_10>
  }
}`,
      },
    ],
  });

  const parsed = parseJsonOnly(extractText(message.content));
  const result = GradeEssayResponse.parse(parsed);
  return {
    ...result,
    score: Math.max(0, Math.min(input.maxMarks, result.score)),
  };
}

async function classInsightsWithClaude(conceptScores: Record<string, Record<string, number>>) {
  const anthropic = getAnthropic();
  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8192,
    messages: [
      {
        role: "user",
        content: `You are analyzing grading data for a class of students.

Here are the concept scores for each student:
${JSON.stringify(conceptScores, null, 2)}

Return ONLY valid JSON:
{
  "top_insight": "<one sentence highlighting the most critical pattern>",
  "reteach_topics": ["<topic1>", "<topic2>"],
  "praise_topics": ["<topic1>"]
}`,
      },
    ],
  });

  return GenerateClassInsightsResponse.parse(parseJsonOnly(extractText(message.content)));
}

function asyncHandler(fn: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response) => {
    fn(req, res).catch((err: unknown) => {
      req.log.error({ err }, "EssayAI route failed");
      res.status(500).json({ error: err instanceof Error ? err.message : "Unexpected server error" });
    });
  };
}

router.get("/essayai/default-rubric", (_req, res) => {
  res.json({ rubric: defaultRubric });
});

router.get("/essayai/demo-assignment", (_req, res) => {
  res.json(demoAssignment);
});

router.post(
  "/essayai/grade-essay",
  asyncHandler(async (req, res) => {
    const parsed = GradeEssayBody.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: "Invalid grading request" });
      return;
    }

    const result = await gradeEssayWithClaude(parsed.data);
    res.json(result);
  }),
);

router.post(
  "/essayai/class-insights",
  asyncHandler(async (req, res) => {
    const parsed = GenerateClassInsightsBody.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: "Invalid class insight request" });
      return;
    }

    const result = await classInsightsWithClaude(parsed.data.conceptScores);
    res.json(result);
  }),
);

export default router;
