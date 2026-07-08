import { POST } from './src/app/api/agents/email/route.ts';

process.env.DATABASE_URL = 'postgresql://agentmemory_zdkh_user:v7MtQd8oTIhGyL9z6srHQxxRT7U31w8s@dpg-d95j03ojs32c73fu60r0-a.oregon-postgres.render.com/agentmemory_zdkh';

const request = new Request('http://localhost/api/agents/email', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    companyName: 'TestCo',
    candidateEmail: 'test@example.com',
    candidateName: 'Test Candidate',
    position: 'Engineer',
    interviewDate: '2026-07-10',
    interviewTime: '16:00',
    interviewMode: 'Video call',
    additionalNotes: 'Bring your portfolio.',
  }),
});

POST(request)
  .then(async (res) => {
    console.log('status', res.status);
    console.log(await res.text());
  })
  .catch((err) => {
    console.error('error', err);
  });
