# BugReplay AI | Local review studio

From a short screen recording to a testable bug report. This first version focuses on a single-item shopping cart. The app runs without a paid key. All media and OCR stay in the browser. English text only. There is no external AI API, telemetry or automatic report upload.

## Quick start
In a terminal in this folder run `py start.py` on Windows or `python3 start.py` on macOS and Linux. The app opens on Windows automatically. On other systems open the printed local URL. No packages are required for the preview. Stop with Ctrl+C. If using a separate static web server, serve the **dist** directory and ensure .mjs files use a JavaScript MIME type.

For the short, standalone version, open **dist/manual.html** and select **dist/cart.mp4**. The practice version only plays and captures frames. It does not run OCR.

## Try the full app

1. Play the 15-second clip. Pause around 00:11 and choose **Capture screenshot** to preview and download an original-resolution PNG of the frame without the player controls. In Notes, write the steps, expected result and actual result before you select **Analyze clip**.
2. Compare your notes with the machine reading. Tap a time to inspect the matching frame. Times are samples, not necessarily the exact click times.
3. Select **Test**, then **Original** and **Fixed**. The same check runs against two versions of a tiny working cart. The recording itself stays unchanged. You can also try the plus/minus buttons manually.
4. Save a Markdown report or JSON before reloading or choosing another recording. Only share reports after reviewing the extracted text for personal information.

## Optional: persistent storage on Windows with FastAPI and SQLite

Extract the ZIP. Open the folder containing api.py in VS Code. In Terminal > New Terminal (PowerShell):

    py -3.11 -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    .\.venv\Scripts\python.exe api.py

Use py -3.12 instead if you have Python 3.12. Open http://127.0.0.1:8000/ in Chrome or Edge. Ctrl+C stops the server. The local version includes a **Save to SQLite** button in Report. Only click it to store the report text on your own computer. The video is never saved to the database.

For the frontend alone, no install: py -m http.server 8000 --bind 127.0.0.1 --directory dist
With the static server the database and API docs are not available. Serve the full app over HTTP. Only manual.html is designed to open directly.

## Where to start reading the code

- dist/index.html, style.css and app.js: the video player, notes, timeline, comparison, exports and test controls. This version uses plain ES modules, not React.
- dist/capture.mjs: freezes the current frame, draws it to a canvas, and exports PNG data locally. No screenshot is sent to the database.
- dist/video.mjs: video decoding, five samples and Tesseract.js English LSTM recognition in a Web Worker. It recognizes the sample layout from the product artwork and crops the label/value rows. It still reads the digits from the video. Other layouts get whole-frame OCR.
- dist/analysis.mjs: parses OCR rows, performs the money calculation in cents, groups repeated states and builds the report. No matching cart? Show timestamped text and possible errors, ask the reviewer for missing intent. No inferred clicks or invented selectors for unknown apps.
- dist/cart.html and fixture.mjs: independent interactive example that reproduces the defect. There is no real store or payment.
- api.py: optional local FastAPI + SQLite. Open http://127.0.0.1:8000/docs to create, list, inspect or delete reports. POST /api/reports accepts title and markdown only; GET /api/reports lists 100 most recent; GET and DELETE /api/reports/{id} act on one. No accounts. Keep this local, do not expose on a network. The hosted build uses local processing and file downloads, not this database.
- For your first change, try making the sample cart bill the full quantity in both modes. Which test should you update? Keep the example bug in a separate branch if you want to demo both versions.

## Tests

    .\.venv\Scripts\python.exe -m unittest test_api
    node --test test-analysis.mjs test-capture.mjs

The browser also runs the Original / Fixed check without Node. To run the optional Playwright test with Node installed and api.py running, use a separate terminal in this folder:

    npm install --save-dev @playwright/test
    npx playwright install chromium
    npx playwright test cart.spec.mjs
    $env:FIXED='1'
    npx playwright test cart.spec.mjs
    Remove-Item Env:FIXED

The first run SHOULD fail ($160 shown for three $80 items); the corrected version should pass ($240). The same script is available in the built-in sample's Test tab. See https://playwright.dev/docs/test-assertions and https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md.

## Limits

Choose a browser-playable MP4 or WebM up to 100 MB and two minutes. Use no private data. Short-lived events can fall between frames. Recognition can misread digits, noisy backgrounds and small fonts. The cart rule expects English labels Unit price, Quantity and Total, a single currency and no taxes, fees or discounts. A mismatch is a prompt for review, not a confirmed cause. Other recordings get a text timeline and a suggested manual check, not an automated reproduction. Don't run downloaded code on a live store.

Dependencies: the app includes Tesseract.js 6.0.1 and tesseract.js-core 6.0.0 (Apache-2.0), tessdata_fast English (Apache-2.0), and DM Sans (OFL); see dist/lib/licenses.txt and the adjacent notices. The sample and headphones were created for this project.

