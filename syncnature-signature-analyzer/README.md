# SyncNature Signature Analyzer

A Flask and OpenCV experiment that turns a recorded signature video into a pen-motion trace. It explores frame processing, stroke tracking, spline interpolation, numerical derivatives, and root finding for low-speed points in the trace.

## Run locally

Install Python 3 and the packages listed in `requirements.txt`, then start the server:

```bash
python app.py
```

Open the local address printed by Flask and provide a short video through the interface. Assignment PDFs and personal submission documents are excluded; this folder contains the application source.
