# RSVP replies

Every reply from the invitation's RSVP pop-up goes to the couple's Google Form, *Karan and Harsha Wedding RSVP*. Guests never see the form itself.

## Getting the replies as Excel

Open the form in Google Forms and go to **Responses**:

- **Download responses (.csv)** gives a file that opens directly in Excel.
- Or **Link to Sheets**, then in the sheet **File > Download > Microsoft Excel (.xlsx)**. The sheet then updates by itself as replies arrive.

## What each reply contains

| Form question | From the invitation |
|---|---|
| Name | the guest's name |
| Can you attend? | "Yes, I'll be there" or "Sorry, can't make it" |
| Family or Couple | Family, Couple, or "Not attending" |
| Comments and/or questions | anything the guest wrote (optional) |

## Keep these form settings

In the form's **Settings > Responses**:

- **Limit to 1 response:** off. With it on, Google asks every guest to sign in and refuses replies sent from the invitation.
- **Collect email addresses:** Do not collect.
- Keep the form **accepting responses** until RSVPs close.

You can reword the questions freely. If you delete a question and add a new one, or change the wording of the two attend choices, the invitation needs updating (`rsvp.js`), because the form gives the new question a new ID.

If a guest has no signal when they reply, their reply waits on their phone and is sent the next time they open the invitation.
