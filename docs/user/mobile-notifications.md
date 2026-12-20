# Mobile notifications

Get push alerts, Live Activities, and home-screen widgets on iOS and Android when agents finish, fail, or need your approval or input.

## Android (this fork)

- Pair your phone with an environment and enable **Device Notifications** in **Settings → Notifications**. Choose alerts for completed tasks, failures, approval requests, and agent questions. Completion alerts include a preview of the assistant's answer. Tap an alert to open its thread.
- Your environment needs Firebase push delivery configured by its operator. Android push works through direct, Tailscale, and relay connections without signing in to T3 Connect. Once registered, the phone does not need to keep a connection to the environment open; the environment needs Internet access to Firebase.
- Enable **Ongoing Agent Activity** to follow work without opening the app. Each environment has its own card, showing up to five threads. Finished results stay visible for up to 15 minutes. Dismissing a card hides it for that run without disabling alerts.
- Android 7.0 or newer and Google Play services are required. Android 16 and newer can promote ongoing activity to a Live Update, subject to system settings and device support. If Live Updates don't appear, check **Android Live Update settings** in T3 Code's **Settings → Notifications**.

## iOS prerequisites

- Sign in to **T3 Connect** on both your phone and host machine (direct/Tailscale connections alone do not deliver background push notifications on iOS).
- Enable **Publish agent activity** in **Settings → Sharing & access** on the host.
- Enable **Device Notifications** in **Settings → Notifications** on mobile.

## Live updates and widgets

- **Live progress**: Enable **Live Activity Updates** (iOS) or **Ongoing Agent Activity** (Android). Finished results stay visible for up to 15 minutes.
- **Silent live updates (Android 8+)**: Keep **Ongoing agent activity** on and disable **Agent alerts** in Android system notification settings.
- **iOS widget**: Add the **Agent Activity** widget to your Home Screen or Lock Screen (refreshes when you open T3; marks unfinished work stale after 10 minutes).

## Notes

- Ordinary alerts are muted while the mobile app is in the foreground, though viewing a thread on another device does not silence your phone.
- Force-stopping T3 Code in Android system Settings pauses push delivery until you reopen the app.
