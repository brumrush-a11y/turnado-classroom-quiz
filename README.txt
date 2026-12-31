Turnado! V0.6 PWA package

Upload the contents of this folder to the root of your existing GitHub Pages repository, replacing the previous app files. Keep the folder structure, including icons/ and sounds/. GitHub Pages will publish the update at the same address.

V0.6 changes:
- More tolerant CSV import, including Blooket-style title rows, multiline/optional answer headings, and blank template rows.
- Clearer CSV validation; incomplete rows and rows without a valid correct answer are skipped.
- Fixed the unused/undefined time variable in CSV conversion.
- Imported quizzes can be saved to My Quizzes from the Ready to Play prompt, with a shortcut to My Quizzes after saving.
- Scan Again clears an unconfirmed detection and lets the teacher rescan.
- Finishing a quiz stops scanning and replaces the question/camera interface with a prominent final results screen.

Saved quizzes and working quiz data remain in local browser storage on the device/browser where they were saved. They are not synchronised between devices.

The original three-question sample quiz remains available from the Import Quiz screen. Six optional demo quiz rounds (CSV and JSON) are supplied separately in Turnado_v0.6_Demo_Quizzes.zip.

The ArUco detector scripts still load from jsDelivr; offline camera scanning is not guaranteed by this release.

TEAM CARDS
Open TEAM CARDS from the home screen. Print pages 1-2 for four teams, or all four pages for up to eight teams. Print double-sided at 100% / Actual Size, flipping on the long edge. Check alignment before laminating.
