# Visionaidai

Act as an experienced Android app developer and accessibility-focused UX designer.

Context

Background it needs

I am building VisionAid AI, an assistive prototype for blind and visually impaired people. It uses an Android phone camera for object detection and spoken guidance. It is intended to work with an Arduino UNO R3 and HC-SR04 ultrasonic sensor over USB OTG for obstacle-distance readings.

Task

Exactly what to build

Build an accessible app that identifies recognized objects and describes their dominant colour, approximate size (small/medium/large), and horizontal position (left/centre/right). Give concise spoken guidance, track objects across frames, use repeated distance readings to help identify approaching obstacles, and provide a hands-free online voice assistant activated by “Hey VisionAid”.

Constraints

Limits

Keep the interface simple, high-contrast, and usable with spoken feedback. Avoid unsupported guesses for unfamiliar objects; describe visible features cautiously. Do not claim sensor readings are live when the Arduino is disconnected. Handle permissions, network loss, and model errors clearly. Do not store sensitive data unnecessarily.

Format

Shape of output

Create a working Android prototype with a home/camera screen, live guidance screen, and voice-assistant screen. Explain the files changed and provide step-by-step build and test instructions.

Examples

What it should feel like

If a chair is recognized, say something like: “A medium brown object, likely a chair, is in front and slightly to your left.” If recognition is uncertain, say: “An unfamiliar object is ahead; it appears small and dark.” Keep messages short and avoid claiming certainty the model does not have.                                                                                                                                 creen 1 · Home / Camera

A simple home screen with a clear Start Camera control, camera preview, and status for object detection. The user can begin a live scene check without navigating through complicated menus.

Screen 2 · Live Vision Guidance

Shows detected objects and gives concise spoken descriptions: object name when confidently recognized, dominant colour, approximate size (small/medium/large), and position (left/centre/right). If an object is unfamiliar, describe visible characteristics cautiously instead of guessing its identity. Displays obstacle-distance/status information when the Arduino ultrasonic sensor is connected.

Screen 3 · Voice Assistant

Hands-free assistant activated by the wake phrase “Hey VisionAid”. It listens for a request, responds with spoken information, and can answer general searches through an online service when internet access is available. Show listening/processing/response status clearly.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://visionaidai.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6dd3ba86-1242-4d37-8c79-71fb4a56da1c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
