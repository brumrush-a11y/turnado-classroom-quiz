TURNADO V0.4 — PWA TEST PACKAGE

This package is based on the confirmed Turnado V0.3 HTML application.
The visible homepage label is Version 0.4.

FILES
- index.html: Turnado application
- manifest.webmanifest: installable PWA metadata
- service-worker.js: app-shell caching and best-effort caching of js-aruco2
- icons/: app icons

IMPORTANT
A PWA must be served from HTTPS (or localhost). Opening index.html directly
from Downloads will not enable service workers or reliable camera access.
This package is intended for deployment to a static HTTPS host.

The current app still references js-aruco2 2.0.0 on jsDelivr. The service
worker attempts to cache those two scripts during installation. If that
cache attempt fails, marker scanning will require an internet connection
until the scripts can be fetched. This package has not yet been field-tested
on a phone; camera permissions, installation and offline scanning need testing.

DEPLOYMENT
Upload the CONTENTS of this folder (not the enclosing folder) to a static
HTTPS hosting service. The site root should contain index.html,
manifest.webmanifest and service-worker.js.
Then open the HTTPS URL in Chrome on Android and use Chrome's menu >
Install app / Add to Home screen.
