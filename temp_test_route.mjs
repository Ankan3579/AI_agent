import { POST } from './src/app/api/agents/email/route.ts';
const body = {
  companyName: 'TestCo',
  candidateEmail: 'test@example.com',
  candidateName: 'Test',
  position: 'Engineer',
  interviewDate: '2026-07-10',
  interviewTime: '16:00',
  interviewMode: 'Video call',
  additionalNotes: 'Bring your portfolio.',
};
const request = new Request('http://localhost/api/agents/email', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});
POST(request).then(async res => {
  console.log('status', res.status);
  console.log(await res.text());
}).catch(err => {
  console.error(err);
});
