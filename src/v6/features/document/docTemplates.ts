export interface DocTemplateDef {
  id: string;
  name: string;
  html: string;
}

export const DOCUMENT_TEMPLATES: DocTemplateDef[] = [
  {
    id: 'general',
    name: 'General Document',
    html: `<h1>Untitled Document</h1><p>Start writing directly on this page. Use the toolbar above for headings, formatting, lists, links, and tables.</p><h2>Key Notes</h2><ul><li>Import existing <strong>.docx</strong> or <strong>.txt</strong> files locally.</li><li>Export your work back to <strong>DOCX</strong>, <strong>TXT</strong>, or print-ready <strong>PDF</strong>.</li></ul>`,
  },
  {
    id: 'letter',
    name: 'Formal Letter',
    html: `<p style="text-align: right">December 29, 2026</p><p><strong>Recipient Name</strong><br>Organization / Company<br>City, Country</p><p><strong>Subject: Proposal for Creative Collaboration</strong></p><p>Dear Recipient,</p><p>I am writing to share an overview of how we can work together on the upcoming project. Over the past months, our focus has been on crafting clear visual systems and lightweight web experiences that perform well on every device.</p><p>Please let me know a convenient time to review scope, timeline, and deliverables in detail.</p><p>Sincerely,</p><p><strong>Your Name</strong><br>Role / Studio</p>`,
  },
  {
    id: 'report',
    name: 'Report',
    html: `<h1>Quarterly Project Report</h1><p><em>Period: Q4 2026 · Prepared by: Studio Team</em></p><h2>1. Executive Summary</h2><p>This report summarizes progress across completed deliverables, performance benchmarks, and recommended actions for the next quarter.</p><h2>2. Key Deliverables</h2><table><tbody><tr><th><p>Workstream</p></th><th><p>Status</p></th><th><p>Notes</p></th></tr><tr><td><p>Photo Processing</p></td><td><p>Completed</p></td><td><p>Web Worker pipeline running locally</p></td></tr><tr><td><p>Design Studio</p></td><td><p>Completed</p></td><td><p>Templates, layers, and PDF export</p></td></tr><tr><td><p>Video Stabilizer</p></td><td><p>Experimental</p></td><td><p>Limited to short clips in browser memory</p></td></tr></tbody></table><h2>3. Next Steps</h2><ol><li>Gather user feedback from initial studio testing.</li><li>Optimize large image resampling memory usage.</li></ol>`,
  },
  {
    id: 'proposal',
    name: 'Proposal',
    html: `<h1>Project Proposal</h1><p><strong>Client:</strong> Client Name<br><strong>Prepared by:</strong> Your Studio<br><strong>Date:</strong> December 2026</p><h2>Objective</h2><p>Outline the goals, creative direction, and implementation plan required to launch a clean, responsive digital product.</p><h2>Scope &amp; Timeline</h2><table><tbody><tr><th><p>Phase</p></th><th><p>Duration</p></th><th><p>Outcome</p></th></tr><tr><td><p>Discovery</p></td><td><p>1 week</p></td><td><p>Requirements &amp; wireframe direction</p></td></tr><tr><td><p>Production</p></td><td><p>3 weeks</p></td><td><p>Responsive UI &amp; working features</p></td></tr><tr><td><p>Review &amp; Launch</p></td><td><p>1 week</p></td><td><p>Testing, fixes, and handoff</p></td></tr></tbody></table><h2>Investment</h2><p>Add itemized costs, payment milestones, and validity terms here.</p>`,
  },
  {
    id: 'meeting',
    name: 'Meeting Notes',
    html: `<h1>Meeting Notes</h1><p><strong>Date:</strong> December 29, 2026 · <strong>Attendees:</strong> Add names here</p><h2>Agenda</h2><ul><li>Review current sprint milestones</li><li>Confirm release checklist</li><li>Assign open follow-ups</li></ul><h2>Decisions Made</h2><p>Summarize the key decisions agreed upon during the session.</p><h2>Action Items</h2><table><tbody><tr><th><p>Task</p></th><th><p>Owner</p></th><th><p>Due</p></th></tr><tr><td><p>Finalize copy review</p></td><td><p>Name</p></td><td><p>Friday</p></td></tr><tr><td><p>Export final deck PDF</p></td><td><p>Name</p></td><td><p>Next Monday</p></td></tr></tbody></table>`,
  },
];
