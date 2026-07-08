import { NextResponse } from "next/server";
import Groq from "groq-sdk";
import nodemailer from "nodemailer";
import { getPool } from "../../../../lib/db";
import { randomUUID } from "crypto";

export const runtime = "nodejs";

const smtpHost = process.env.SMTP_HOST;
const smtpPort = Number(process.env.SMTP_PORT || "0");
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const smtpFrom = process.env.SMTP_FROM || smtpUser;
const groqApiKey = process.env.GROQ_API_KEY;

const groqClient = groqApiKey ? new Groq({ apiKey: groqApiKey }) : null;

async function createTransporter() {
  if (smtpHost && smtpPort && smtpUser && smtpPass) {
    return {
      transporter: nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      }),
      fromAddress: smtpFrom || smtpUser || "no-reply@example.com",
      isTestAccount: false,
    };
  }

  const etherealAccount = await nodemailer.createTestAccount();
  return {
    transporter: nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: {
        user: etherealAccount.user,
        pass: etherealAccount.pass,
      },
    }),
    fromAddress: smtpFrom || etherealAccount.user,
    isTestAccount: true,
  };
}

function applyTemplate(template: string, vars: Record<string, string>) {
  return template.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, (_, key) => vars[key] ?? "");
}

function formatDateForICS(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    d.getUTCFullYear().toString() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    "T" +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    "Z"
  );
}

function parseJsonFromResponse(text: string) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("Could not find JSON in Groq response.");
  }
  const jsonText = text.slice(start, end + 1);
  return JSON.parse(jsonText);
}

async function generateEmailWithGroq(vars: Record<string, string>) {
  if (!groqClient) {
    throw new Error("Groq API key not configured.");
  }

  const systemMessage = `You are a friendly hiring assistant. Generate an interview invitation email subject, plain text body, and HTML body in valid JSON. Use only the JSON object as the response.`;
  const userMessage = `Create a warm interview invitation email for ${vars.candidateName} applying to ${vars.companyName} for the ${vars.position} role. The interview is scheduled for ${vars.date} at ${vars.time}. Use ${vars.mode || "the format provided"}. Include the following notes if present: ${vars.notes || "none"}. Respond with JSON containing keys subject, plainTextBody, and htmlBody.`;

  const response = await groqClient.chat.completions.create({
    model: "openai/gpt-oss-20b",
    messages: [
      { role: "system", content: systemMessage },
      { role: "user", content: userMessage },
    ],
    temperature: 0.35,
  });

  const content = response.choices?.[0]?.message?.content;
  if (!content || typeof content !== "string") {
    throw new Error("Empty response from Groq.");
  }

  const parsed = parseJsonFromResponse(content);
  return {
    subject: parsed.subject ?? `Interview Invitation from ${vars.companyName}`,
    text: parsed.plainTextBody ?? parsed.text ?? "",
    html: parsed.htmlBody ?? parsed.html ?? parsed.plainTextBody ?? "",
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const companyName = typeof body?.companyName === "string" ? body.companyName.trim() : "";
    const candidateEmail = typeof body?.candidateEmail === "string" ? body.candidateEmail.trim() : "";
    const candidateName = typeof body?.candidateName === "string" ? body.candidateName.trim() : "Candidate";
    const interviewDate = typeof body?.interviewDate === "string" ? body.interviewDate.trim() : "";
    const interviewTime = typeof body?.interviewTime === "string" ? body.interviewTime.trim() : "";
    const interviewMode = typeof body?.interviewMode === "string" ? body.interviewMode.trim() : "";
    const emailTone = typeof body?.tone === "string" ? body.tone.trim() : "";
    const additionalNotes = typeof body?.additionalNotes === "string" ? body.additionalNotes.trim() : "";
    const template = typeof body?.template === "string" ? body.template : null;
    const interviewDurationMinutes = Number(body?.durationMinutes || 30);

    if (!companyName) {
      return NextResponse.json({ error: "Company name is required." }, { status: 400 });
    }
    if (!candidateEmail) {
      return NextResponse.json({ error: "Candidate email is required." }, { status: 400 });
    }
    if (!interviewDate || !interviewTime) {
      return NextResponse.json({ error: "Interview date and time are required." }, { status: 400 });
    }

    const vars = {
      companyName,
      candidateName,
      position: body?.position ? String(body.position).trim() : "",
      date: interviewDate,
      time: interviewTime,
      mode: interviewMode || "Not specified",
      tone: emailTone || "friendly",
      notes: additionalNotes || "",
    };

    let subject = `Interview Invitation from ${companyName}`;
    let text = template
      ? applyTemplate(template, vars)
      : `Hello ${candidateName},\n\nCongratulations! You have been selected for an interview with ${companyName}.\n\nInterview details:\n- Date: ${interviewDate}\n- Time: ${interviewTime}\n- Mode: ${vars.mode}\n- Tone: ${vars.tone || "friendly"}\n\n${additionalNotes ? `Notes: ${additionalNotes}\n\n` : ""}Please reply to this email if you have any questions.\n\nBest regards,\n${companyName} Hiring Team`;
    let html = template
      ? applyTemplate(template, vars)
      : `<!DOCTYPE html><html><body><p>Hello ${candidateName},</p><p>Congratulations! You have been selected for an interview with <strong>${companyName}</strong>.</p><p><strong>Interview details:</strong></p><ul><li><strong>Date:</strong> ${interviewDate}</li><li><strong>Time:</strong> ${interviewTime}</li><li><strong>Mode:</strong> ${vars.mode}</li><li><strong>Tone:</strong> ${vars.tone || "friendly"}</li></ul>${additionalNotes ? `<p><strong>Notes:</strong><br/>${additionalNotes}</p>` : ""}<p>Please reply to this email if you have any questions.</p><p>Best regards,<br/>${companyName} Hiring Team</p></body></html>`;

    if (!template && groqClient) {
      try {
        const generated = await generateEmailWithGroq(vars);
        subject = generated.subject;
        text = generated.text;
        html = generated.html;
      } catch (groqError) {
        // fallback to template-based email when Groq generation fails
        console.warn("Groq email generation failed:", groqError);
      }
    }

    // Optionally create an ICS calendar invite
    let ics: string | null = null;
    try {
      const startsAt = new Date(`${interviewDate}T${interviewTime}`);
      const endsAt = new Date(startsAt.getTime() + interviewDurationMinutes * 60000);
      const dtstamp = formatDateForICS(new Date());
      const dtstart = formatDateForICS(startsAt);
      const dtend = formatDateForICS(endsAt);
      const uid = `${randomUUID()}@${new URL(process.env.DATABASE_URL || "http://localhost").hostname}`;
      ics = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Your Company//Interview Invite//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:REQUEST",
        "BEGIN:VTIMEZONE",
        "TZID:UTC",
        "END:VTIMEZONE",
        "BEGIN:VEVENT",
        `UID:${uid}`,
        `DTSTAMP:${dtstamp}`,
        `DTSTART:${dtstart}`,
        `DTEND:${dtend}`,
        `SUMMARY:${subject}`,
        `DESCRIPTION:${subject} -- ${additionalNotes.replace(/\n/g, "\\n")}`,
        `ATTENDEE:MAILTO:${candidateEmail}`,
        `ORGANIZER:MAILTO:${smtpFrom || smtpUser}`,
        "END:VEVENT",
        "END:VCALENDAR",
      ].join("\r\n");
    } catch (e) {
      // If date parsing fails, skip ICS generation but proceed with email
      ics = null;
    }

    const { transporter, fromAddress, isTestAccount } = await createTransporter();
    const mailOptions: any = {
      from: `"${companyName} Hiring Team" <${fromAddress}>`,
      to: candidateEmail,
      subject,
      text,
      html,
    };
    if (ics) {
      mailOptions.attachments = [
        {
          filename: "invite.ics",
          content: ics,
          contentType: "text/calendar; method=REQUEST",
        },
      ];
    }

    const emailResult = await transporter.sendMail(mailOptions);
    const previewUrl = isTestAccount ? nodemailer.getTestMessageUrl(emailResult) : undefined;

    // Persist sent email record into Postgres when available
    const pool = getPool();
    if (pool) {
      try {
        const id = randomUUID();
        const createTableSql = `
          CREATE TABLE IF NOT EXISTS "SentEmail" (
            id TEXT PRIMARY KEY,
            "companyName" TEXT,
            "candidateEmail" TEXT,
            "candidateName" TEXT,
            subject TEXT,
            body TEXT,
            html TEXT,
            sentAt TIMESTAMPTZ DEFAULT now()
          )`;
        await pool.query(createTableSql);

        const insertSql = `INSERT INTO "SentEmail" (id, "companyName", "candidateEmail", "candidateName", subject, body, html) VALUES ($1,$2,$3,$4,$5,$6,$7)`;
        await pool.query(insertSql, [id, companyName, candidateEmail, candidateName, subject, text, html]);
      } catch (dbError) {
        console.warn("Could not persist sent email record:", dbError);
      }
    }

    return NextResponse.json({ success: true, message: "Interview email sent.", previewUrl: isTestAccount ? previewUrl : undefined });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
