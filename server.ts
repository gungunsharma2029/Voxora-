import express, { Request, Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '10mb' }));

// Initialize Google GenAI SDK (User-Agent header required by AI Studio guidelines)
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;

if (apiKey) {
  aiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    backend: 'Voxora Express Server',
    geminiConfigured: Boolean(apiKey),
    timestamp: new Date().toISOString(),
  });
});

// AI Analysis endpoint
app.post('/api/ai/analyze-submission', async (req: Request, res: Response) => {
  try {
    const { submission, existingSubmissions = [] } = req.body;

    if (!submission || !submission.title || !submission.description) {
      res.status(400).json({
        error: 'Invalid request: submission title and description are required.',
      });
      return;
    }

    if (!aiClient) {
      res.status(503).json({
        error: 'AI backend credentials not configured. Please ensure GEMINI_API_KEY is set in server environment.',
        details: 'GEMINI_API_KEY environment variable is missing on server.',
      });
      return;
    }

    const existingContext = existingSubmissions
      .filter((s: { id: string }) => s.id !== submission.id)
      .slice(0, 25)
      .map((s: { id: string; title: string; description: string; category?: string; type?: string }) => ({
        id: s.id,
        title: s.title,
        description: s.description.slice(0, 160),
        category: s.category,
        type: s.type,
      }));

    const prompt = `You are the Voxora Institutional AI Intelligence Engine for GL Bajaj Group.
Analyze this student/faculty ticket submission and produce an institutional triage evaluation.

--- CURRENT TICKET ---
ID: ${submission.id || 'NEW'}
Type: ${submission.type} (Issue/Grievance or Campus Suggestion)
User Stated Category: ${submission.category || 'Unspecified'}
Title: ${submission.title}
Description: ${submission.description}

--- RECENT CAMPUS TICKETS FOR DUPLICATE DETECTION (Compare for duplicate/similar issues) ---
${JSON.stringify(existingContext, null, 2)}

--- INSTRUCTIONS ---
1. Predict Category: Choose strictly from:
   ["Infrastructure", "IT", "HR", "Maintenance", "Security", "Cafeteria", "Academic", "Administration"]
2. Sentiment: Choose from ["Positive", "Neutral", "Negative", "Critical"].
   - Assign sentimentScore from -1.0 (extremely negative/frustrated) to 1.0 (very positive/constructive).
3. Suggested Priority: Choose from ["Low", "Medium", "High", "Urgent"].
   - Urgent: Safety hazard, major campus blackout, exam disruptions, security breaches.
   - High: Laboratory/projector breakdown in active classes, water supply failure, Wi-Fi down across campus.
   - Medium: Routine maintenance, feature suggestions, minor repairs.
   - Low: Cosmetic suggestions, long-term non-critical proposals.
4. Suggested Department: Choose strictly from:
   ["Infrastructure & Campus Facilities", "IT & Technical Services", "Human Resources", "Maintenance & Sanitation", "Campus Security & Safety", "Cafeteria & Dining Services", "Academic & Examination Cell", "General Administration"]
5. Duplicate Detection:
   - Check if this submission addresses the exact same problem/suggestion as any ticket in the recent list.
   - Set isDuplicate to true/false.
   - If true, specify duplicateTicketId and duplicateReason. If false, duplicateTicketId should be null and duplicateReason "No matching duplicates detected".
6. Executive Summary: 1-2 clear, professional sentences explaining the core request and immediate impact.
7. Actionable Recommendations: 2-3 concise operational steps for the assigned department.`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            predictedCategory: {
              type: Type.STRING,
              description: 'One of Infrastructure, IT, HR, Maintenance, Security, Cafeteria, Academic, Administration',
            },
            sentiment: {
              type: Type.STRING,
              description: 'One of Positive, Neutral, Negative, Critical',
            },
            sentimentScore: {
              type: Type.NUMBER,
              description: 'Float between -1.0 and 1.0',
            },
            suggestedPriority: {
              type: Type.STRING,
              description: 'One of Low, Medium, High, Urgent',
            },
            suggestedDepartment: {
              type: Type.STRING,
              description: 'One of the institutional department names',
            },
            isDuplicate: {
              type: Type.BOOLEAN,
              description: 'Whether this ticket is a duplicate of an existing submission',
            },
            duplicateTicketId: {
              type: Type.STRING,
              description: 'ID of the duplicate ticket or empty string if none',
            },
            duplicateReason: {
              type: Type.STRING,
              description: 'Explanation for duplicate detection',
            },
            executiveSummary: {
              type: Type.STRING,
              description: '1-2 sentence executive summary for administrators',
            },
            actionableRecommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 3 actionable next steps for the department',
            },
          },
          required: [
            'predictedCategory',
            'sentiment',
            'sentimentScore',
            'suggestedPriority',
            'suggestedDepartment',
            'isDuplicate',
            'executiveSummary',
            'actionableRecommendations',
          ],
        },
      },
    });

    const responseText = response.text || '{}';
    const parsedData = JSON.parse(responseText);

    const result = {
      predictedCategory: parsedData.predictedCategory || 'Infrastructure',
      sentiment: parsedData.sentiment || 'Neutral',
      sentimentScore: typeof parsedData.sentimentScore === 'number' ? parsedData.sentimentScore : 0,
      suggestedPriority: parsedData.suggestedPriority || 'Medium',
      suggestedDepartment: parsedData.suggestedDepartment || 'Infrastructure & Campus Facilities',
      isDuplicate: Boolean(parsedData.isDuplicate),
      duplicateTicketId: parsedData.duplicateTicketId || null,
      duplicateReason: parsedData.duplicateReason || (parsedData.isDuplicate ? 'Matches existing report' : 'No duplicate detected'),
      executiveSummary: parsedData.executiveSummary || 'Ticket submitted for departmental evaluation.',
      actionableRecommendations: Array.isArray(parsedData.actionableRecommendations)
        ? parsedData.actionableRecommendations
        : ['Review ticket details with relevant department', 'Assign operational staff to investigate'],
      analyzedAt: new Date().toISOString(),
    };

    res.json({
      success: true,
      analysis: result,
    });
  } catch (error) {
    console.error('AI Analysis failed:', error);
    res.status(500).json({
      error: 'Failed to run AI analysis',
      message: error instanceof Error ? error.message : String(error),
    });
  }
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, host: HOST, port: PORT },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Voxora Server listening at http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
