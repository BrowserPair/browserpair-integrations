# Check verified supplier stock in Chrome with BrowserPair

Free n8n template for reading stock from an authorized supplier product page.
The documented workflow is derived from the published BrowserPair node 0.1.0.
The 20 executable nodes and their connections are unchanged; five sticky notes
and a compact layout make setup and behavior understandable.

- [Workflow JSON](workflow.json)
- [Actual n8n canvas](workflow.png)
- Requires self-hosted n8n with community nodes enabled (tested on n8n 2.50.6),
  an authorized online Chrome profile, and a scoped BrowserPair Agent Key.
- The example uses the public Books to Scrape sandbox. A real accepted run
  returned 22 available units and outcome_verified. Live stock can change.
- Follow the canvas setup notes. For a different supplier, change the target
  HTTPS URL, expected marker and quantity parser together. Use a new logical
  run ID for a new check. The template is manual and read-only; it does not
  connect a spreadsheet, ERP, or notification destination.
- n8n Cloud availability is subject to community node review.

![Actual n8n workflow canvas](workflow.png)
