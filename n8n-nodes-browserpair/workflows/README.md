# Three example workflows

These inactive, credential-free templates use the BrowserPair REST node and
standard n8n nodes. Import into your own isolated n8n instance. Choose the
BrowserPair API credential in each BrowserPair node, replace the browser ID,
and review the configured HTTPS test URL and marker. The examples deliberately
use public synthetic sites; adapt to your own authorized supplier/portal only
after validating the extraction rules. Use a new logical run ID for each new
task. Do not retry action nodes after an uncertain effect.

- supplier-stock.json: read available quantity from a synthetic product page.
- back-office-export.json: extract a synthetic product code, net price and
  available quantity into a record suitable for a downstream CRM or spreadsheet.
- portal-monitor.json: compare a configured previous marker status with the
  observed current status on the public Quotes to Scrape sandbox. A separate
  stable page marker is required; the server must verify presence or absence
  of the monitored marker. Persist the prior successful status and connect an
  approved notification destination before enabling a schedule.

No template sends a message, uploads data, or modifies a website. The final
node emits only the parsed record after the server verifies the completed
task. Bounded polling reads state; it never retries a browser action. If a
human approval, offline browser, failure or uncertain effect is encountered,
inspect the task in BrowserPair instead of bypassing or duplicating it.

All three examples passed live n8n 2.50.6 import and real-browser acceptance.
The portal example was accepted with the expected marker present; marker
absence is covered by regression tests and requires independent server evidence.
These examples are manual, read-only workflows, not active integrations with
external destinations.
