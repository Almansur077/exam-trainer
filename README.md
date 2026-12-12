# 📚 Exam Trainer — Software Engineering & FBIS

**▶ Live:** https://almansur077.github.io/exam-trainer/

An offline-first **PWA** I built to prepare for two KBTU finals: *Software Engineering* and *Fundamentals of Business Information Systems*. It works on a phone in the bus, with no internet needed after the first open.

## Features
- 📖 **Topic cards** with two explanations each: a simple one ("explain like I'm 10") and a technical one, plus the English term and how it is usually asked on the exam
- ❓ **Quiz mode** with several question types and instant feedback
- 📴 **Offline**: service worker + web app manifest, installable on the home screen
- 🧪 **Data validation pipeline** (`build.py`): checks every module's JSON (required fields, duplicate questions, broken term references), then bundles everything into one `data.js` and bumps the service-worker cache version

## Stack
Vanilla JavaScript · HTML/CSS · Service Worker (PWA) · Python build script · GitHub Pages

## Structure
```
index.html, app.js, style.css   UI
data/SE*.json, data/FB*.json    content modules
build.py                        validate + bundle → data.js
sw.js, manifest.json            offline / install
```
