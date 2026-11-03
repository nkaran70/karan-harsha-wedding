# Collecting the RSVPs into a guest list

Each "We'll be there" reply is added to a Google Sheet in the background. You can download that sheet as an Excel file whenever you like. One-time setup, about five minutes:

1. Create a new Google Sheet and name it "Karan & Harsha · Guest List".
2. In the sheet, open **Extensions > Apps Script**, delete what is there and paste the code below. Save.
3. Click **Deploy > New deployment**, choose type **Web app**. Set *Execute as*: **Me** and *Who has access*: **Anyone**. Deploy and allow access when asked.
4. Copy the **Web app URL** (it ends in `/exec`).
5. Open `rsvp.js` and paste that URL between the quotes of `RSVP_ENDPOINT`. Push the site.

## What you get

- **Guest List** tab: one row per guest with the time received (IST), name, Family or Couple, and the name on their personalised link (the `?to=` value). If the same name replies twice, their row is updated rather than repeated.
- **Summary** tab: replies so far, families and couples, which update by themselves.
- **Excel file:** in the sheet, choose **File > Download > Microsoft Excel (.xlsx)**.

```js
var LIST = 'Guest List';

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var d = JSON.parse(e.postData.contents);
    var name = String(d.name || '').trim().slice(0, 80);
    if (!name) return ContentService.createTextOutput('no name');
    var party = d.party === 'Couple' ? 'Couple' : 'Family';
    var invitedAs = String(d.invitedAs || '').slice(0, 60);
    var when = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM yyyy, hh:mm a');

    var ss = SpreadsheetApp.getActive();
    var sh = ss.getSheetByName(LIST) || ss.getSheets()[0].setName(LIST);
    if (sh.getLastRow() === 0) {
      sh.appendRow(['Received (IST)', 'Name', 'Party', 'Invited as']);
      sh.getRange('A1:D1').setFontWeight('bold').setBackground('#141414').setFontColor('#ffffff');
      sh.setFrozenRows(1);
      sh.setColumnWidths(1, 4, 190);
    }

    // one row per guest: a repeat reply updates their row
    var names = sh.getLastRow() > 1 ? sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues() : [];
    var row = 0;
    for (var i = 0; i < names.length; i++) {
      if (String(names[i][0]).trim().toLowerCase() === name.toLowerCase()) { row = i + 2; break; }
    }
    var values = [when, name, party, invitedAs];
    if (row) sh.getRange(row, 1, 1, 4).setValues([values]); else sh.appendRow(values);

    if (!ss.getSheetByName('Summary')) {
      var s = ss.insertSheet('Summary');
      s.getRange('A1:B3').setValues([
        ['Replies', "=COUNTA('" + LIST + "'!B2:B)"],
        ['Families', "=COUNTIF('" + LIST + "'!C2:C,\"Family\")"],
        ['Couples', "=COUNTIF('" + LIST + "'!C2:C,\"Couple\")"]
      ]);
      s.getRange('A1:A3').setFontWeight('bold');
      s.setColumnWidth(1, 140);
    }
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}
```

The web app URL ends up in the site's public code, so anyone who finds it could add rows. The form already ignores obvious bots. If you ever see junk rows, delete them in the sheet or re-deploy the script to get a new URL.
