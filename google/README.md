# Feedback sheet

`feedback.gs` runs in the Google account of the author, inside a Google Sheet. The app sends the
feedback to it. The script adds a row, saves the picture and the state of the app to Drive and sends
an e-mail. The app reads the states of the items and the answers from the same sheet.

The address of the script and the code are never in this repository. They are only in the link that
connects a device, and the script puts that link together in the sheet.

## Setting up

1. Create an empty Google Sheet and open Extensions, Apps Script.
2. Replace the content of `Code.gs` with `feedback.gs` and save it.
3. Choose the function `setup`, run it and allow the access it asks for.
4. Deploy, New deployment, type Web app. Execute as: Me. Who has access: Anyone.
5. Copy the address of the web app into cell B1 of the sheet `Nastavenie`.
6. Open the link from cell B2 once on every device, in the browser where the app is used.

To try a preview of a pull request, put its address into B3, open the link and put the address back.
A preview keeps its own connection.

## Working with the sheet

- `Schválené`: `áno` or `nie`.
- `Stav`: empty, `Pracuje sa na tom` or `Hotovo`.
- `Pripomienka`: can be changed in the app until `Schválené` or `Stav` is filled in. `Upravené` tells
  when it was changed, the e-mail has both the old and the new text.
- `Vaša odpoveď`: shown in the app. When it is changed after a reply came, it is a new message.

Rows can be sorted and deleted, a deleted row disappears from the app too. The titles of the columns
and the hidden columns have to stay.

## Opening the app as it was

Every item comes with the state of the app: the open project with the place in the knitting, all the
saved projects and swatches, the settings, the screen and what was open or written on it. It is a
`.json` file in the folder `KnitDraft pripomienky` on Drive with the same name as the picture, its
address is in the hidden column `Podrobnosti`. `e2e/open-state.mts` opens the app in that state.
The files belong to the user, never put them into this repository.

## Changing the script

Paste the new version, then Deploy, Manage deployments, Edit, New version. The address stays the
same. To stop an old link from working, write another code of at least 20 letters and digits into B4.
