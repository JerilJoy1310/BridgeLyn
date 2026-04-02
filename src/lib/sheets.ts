/**
 * Google Sheets & Email Integration Utility
 * 
 * To use this, you need to set up a Google Apps Script as a web app.
 * 1. Open your Google Sheet: https://docs.google.com/spreadsheets/d/1MR_-UibH6Cszv55Pca7Yrg2XC6ciHE2ZkhCE9wLj4Bo/edit
 * 2. Go to Extensions > Apps Script
 * 3. Paste the following code:
 * 
 * ```javascript
 * function doPost(e) {
 *   var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
 *   var data = JSON.parse(e.postData.contents);
 *   
 *   // Append to sheet
 *   sheet.appendRow([
 *     new Date(), 
 *     data.type || 'Application',
 *     data.name, 
 *     data.email || '', 
 *     data.college || '', 
 *     data.degree || '', 
 *     data.year || '', 
 *     data.portfolio || '', 
 *     data.whyBridgelyn || '',
 *     data.score || ''
 *   ]);
 *   
 *   // Send Email Notification
 *   if (data.type === 'Application') {
 *     MailApp.sendEmail({
 *       to: "jeriljoyjoseph2000@gmail.com, vuegenixtech@gmail.com",
 *       subject: "New Bridgelyn Application: " + data.name,
 *       body: "A new application has been submitted.\n\n" +
 *             "Name: " + data.name + "\n" +
 *             "College: " + data.college + "\n" +
 *             "Degree: " + data.degree + "\n" +
 *             "Year: " + data.year + "\n" +
 *             "Portfolio: " + data.portfolio + "\n" +
 *             "Score: " + data.score + "\n\n" +
 *             "Check the dashboard for details."
 *     });
 *   }
 *   
 *   return ContentService.createTextOutput(JSON.stringify({ status: "success" }))
 *     .setMimeType(ContentService.MimeType.JSON);
 * }
 * ```
 * 
 * 4. Click 'Deploy' > 'New Deployment'
 * 5. Select 'Web App'
 * 6. Set 'Execute as' to 'Me'
 * 7. Set 'Who has access' to 'Anyone'
 * 8. Copy the Web App URL and set it as VITE_SHEETS_WEBAPP_URL in your Vercel environment variables.
 */

export const syncToSheets = async (data: any) => {
  const url = (import.meta as any).env.VITE_SHEETS_WEBAPP_URL;
  if (!url) {
    console.warn("VITE_SHEETS_WEBAPP_URL not set. Skipping Google Sheets sync.");
    return;
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      mode: 'no-cors', // Apps Script requires no-cors for simple POSTs
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return response;
  } catch (error) {
    console.error("Error syncing to Google Sheets:", error);
  }
};
