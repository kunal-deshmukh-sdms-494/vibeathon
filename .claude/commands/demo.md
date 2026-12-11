---
description: Get the live demo ready. Reset data, start servers, show the LAN URL and QR code, and do a dry run of the click path.
---

Prepare the live demo for the judges. Keep it fast.

1. Stop any old dev servers you started, then run `npm run seed` (reset) and start `npm run dev` in the background. Wait until both the client and server answer.
2. Find the laptop's LAN IP (`hostname -I | awk '{print $1}'`). Print the URL a judge's phone should open, and a QR code if the app has one. Confirm the URL answers.
3. Do a dry run with the Playwright MCP of the exact click path from presentation/PITCH.md (or the README demo walkthrough). Report any step that fails, then reset the data again.
4. Check the agent's live mode works with one real agent run. If the API fails, confirm the fallback handles it, and tell the user which mode the demo is in.
5. Tell the user, in 5 lines or fewer: the URL, the click path, the fallback status, the backup video tip (Ubuntu: Ctrl+Shift+Alt+R to record), and "don't change code now".
