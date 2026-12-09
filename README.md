# Photo Journal

Photo Journal is a cross-platform Expo and React Native app for saving photographs as personal discoveries. It includes Firebase account authentication, a Firestore-backed discovery list, optional GPS coordinates, and local photo storage.

## Features

- Create an email/password account or sign in
- Capture a photo with the device camera or choose one from the photo library
- Add a title and description to each discovery
- Optionally save the current GPS coordinates
- View discoveries in a two-column grid, ordered by date
- Open a discovery to view or edit its title and description
- Delete a discovery and its local photo file
- Use the app on Android, iOS, or in a web browser

## Technology

- Expo SDK 58
- React 19.3
- React Native 0.88
- Expo Router
- Firebase Authentication
- Cloud Firestore
- Expo Image Picker
- Expo Location
- Expo File System
- TypeScript and JavaScript

## Project Structure

```text
photo-journal/
├── app.json                 Expo app configuration and native permissions
├── assets/                  App images and tab icons
├── package.json             Dependencies and npm scripts
├── src/
│   ├── app/
│   │   ├── _layout.tsx      Root navigation and authentication guard
│   │   ├── index.jsx        Main discoveries screen and journal UI
│   │   └── auth/
│   │       ├── login.tsx    Sign-in screen
│   │       └── register.tsx Account registration screen
│   ├── components/          Reusable UI components
│   ├── constants/           Shared theme values
│   ├── hooks/
│   │   └── useAuth.ts       Firebase authentication state listener
│   ├── services/
│   │   ├── auth.ts          Register, login, and logout functions
│   │   ├── discoveries.ts   Firestore create/read/update/delete functions
│   │   └── firebase.ts      Firebase initialization
│   └── global.css           Global web styles
└── scripts/
    └── reset-project.js     Expo starter reset utility
```

## How the App Works

### Authentication

The root layout listens to Firebase Authentication with `onAuthStateChanged`:

- Signed-out users are redirected to `/auth/login`
- Signed-in users are redirected away from authentication screens to the main discoveries screen
- Registration requires a name, email, and password of at least six characters
- Login and registration use Firebase Email/Password authentication

The registration screen currently collects a display name, but it does not yet save that name to the Firebase user profile. Until display-name support is added, the header uses the part of the email address before `@`.

### Discoveries

Discovery records are stored separately for each Firebase user in:

```text
users/{userId}/discoveries/{discoveryId}
```

Each record contains:

| Field | Type | Description |
| --- | --- | --- |
| `title` | string | Discovery title |
| `description` | string | Optional description |
| `image` | string | Local URI for the saved photo file |
| `coordinates` | object or null | Latitude and longitude, when location was enabled |
| `date` | string | ISO timestamp used for display and ordering |
| `userId` | string | UID of the signed-in owner |

Photos are copied into the app document directory under `journal-photos`. The Firestore record stores the local photo URI; it does not upload the image to Firebase Storage.

> Because photo files are stored locally, reinstalling or clearing the app's data can remove access to the files. Cloud syncing of photo files would require Firebase Storage or another image service.

### Adding and Managing Entries

- Tap **Add** in the bottom navigation
- Choose **Camera** or **Library**
- Optionally enable **Add GPS Location**
- Enter a title and optional description
- Tap **Save**
- Tap a card to view details
- Tap **Edit** to change the title or description
- Tap **Delete Discovery** or long-press a card to delete it

Deleting an entry removes both the Firestore document and the local photo file when that file is available.

## Prerequisites

Before starting, install:

- Node.js LTS
- npm
- A supported Expo development environment
- Android Studio and an emulator, Xcode and an iOS simulator, or a modern browser
- A Firebase project with Authentication and Cloud Firestore enabled

Expo Go can be used for development, though device features such as the camera and location depend on platform permissions and Expo Go support.

## Installation

From the project directory, install dependencies:

```powershell
npm install
```

The repository includes `package-lock.json`, so npm is the recommended package manager.

## Firebase Setup

The app's Firebase web configuration is in [src/services/firebase.ts](src/services/firebase.ts). A project-specific configuration is already present, but the app will only work if its services are enabled for that Firebase project.

### 1. Enable Authentication

In Firebase Console:

1. Open **Authentication**
2. Select **Sign-in method**
3. Enable **Email/Password**

### 2. Create Firestore

In Firebase Console:

1. Open **Firestore Database**
2. Create a database
3. Select an appropriate region and mode
4. Add security rules for user-owned discovery records

Recommended development rules:

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/discoveries/{discoveryId} {
      allow read, write: if request.auth != null
                         && request.auth.uid == userId;
    }
  }
}
```

These rules allow a signed-in user to read and change only records under their own UID.

### 3. Use a Different Firebase Project

To connect the app to another Firebase project, replace the `firebaseConfig` values in [src/services/firebase.ts](src/services/firebase.ts) with the web app configuration generated in Firebase project settings.

Firebase web configuration values identify a project and are not private passwords. Still, configure authorized domains, API restrictions, Authentication providers, and Firestore rules appropriately.

## Run the App

Start the Expo development server:

```powershell
npm start
```

or:

```powershell
npx expo start
```

From the Expo terminal menu, choose:

- `a` to open Android
- `i` to open iOS
- `w` to open the web app
- Scan the QR code with Expo Go on a physical device

Direct platform commands are also available:

```powershell
npm run android
npm run ios
npm run web
```

On iOS and Android, grant the following permissions when prompted:

- Camera access
- Photo library access
- Foreground location access

On web, camera and location support depends on the browser and a secure context such as `localhost` or HTTPS. The web build is configured with server output in `app.json`.

## Available Commands

| Command | Purpose |
| --- | --- |
| `npm start` | Start the Expo development server |
| `npm run android` | Start and open the Android target |
| `npm run ios` | Start and open the iOS target |
| `npm run web` | Start and open the web target |
| `npm run lint` | Run Expo/ESLint checks |
| `npx tsc --noEmit` | Run TypeScript type checking |
| `npm run reset-project` | Run the included Expo starter reset script |

## Configuration

[app.json](app.json) defines:

- App name and slug
- Portrait orientation
- App scheme: `photojournal`
- Automatic light/dark interface behavior
- Camera permission text
- Photo library permission text
- Foreground location permission text
- Expo Router and React Compiler experiments

The app does not require native `android/` or `ios/` directories for normal Expo development. Native directories are generated only when needed for native builds.

## Troubleshooting

### Firebase permission denied

- Confirm the user is signed in
- Enable Email/Password Authentication
- Confirm Firestore exists
- Check that the Firestore rules use the same `users/{userId}/discoveries/{discoveryId}` structure

### Cannot load or save discoveries

- Confirm the device or browser has internet access
- Verify the Firebase project configuration
- Open the Expo terminal or browser console for the underlying Firebase error

### Camera or photo library is unavailable

- Recheck the app permission in the device or browser settings
- Use a simulator/device with camera support
- On web, try a secure HTTPS or `localhost` URL

### Location is unavailable

- Enable foreground location permission
- Enable device location services
- If location remains unavailable in a simulator, set a test location in the emulator/simulator

### Dependencies fail to install

```powershell
rm -Recurse -Force node_modules
Remove-Item package-lock.json
npm install
```

Only remove `package-lock.json` if dependency versions need to be resolved from scratch. For a normal clean install, keep the lock file and run `npm install`.
