/**
 * Google Sheets Integration Utility
 * 
 * Implements native Google Sheets API interaction using Client-side OAuth tokens.
 * This file contains helpers for creating Google Spreadsheets and writing cell values.
 */

/**
 * Creates a blank Google Spreadsheet in the user's Google Drive.
 * @param token Google OAuth2 Access Token
 * @param title Title of the Spreadsheet
 * @returns The unique ID of the newly created spreadsheet
 */
export const createGoogleSpreadsheet = async (token: string, title: string): Promise<string> => {
  const res = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: {
        title: title
      }
    })
  });
  
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Failed to create spreadsheet: ${res.statusText}`);
  }
  const data = await res.json();
  return data.spreadsheetId;
};

/**
 * Writes raw row values into specified range of a Google Spreadsheet.
 * @param token Google OAuth2 Access Token
 * @param spreadsheetId ID of the spreadsheet
 * @param range A1-notation range (e.g., 'Sheet1!A1')
 * @param values Two-dimensional array of row data
 */
export const writeSheetValues = async (token: string, spreadsheetId: string, range: string, values: any[][]) => {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      values: values
    })
  });
  
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Failed to write values: ${res.statusText}`);
  }
  return await res.json();
};

/**
 * High-level orchestration function to export any customized dataset directly to Google Sheets.
 * @param token Google OAuth2 Access Token
 * @param title Spreadsheet title
 * @param headers Array of header columns
 * @param rows 2D array of data content
 * @returns The edit URL of the generated Google Sheet
 */
export const exportCollectionToSheets = async (token: string, title: string, headers: string[], rows: any[][]): Promise<string> => {
  const spreadsheetId = await createGoogleSpreadsheet(token, title);
  const allValues = [headers, ...rows];
  
  try {
    // Try Sheet1 as a default, standard sheet container name
    await writeSheetValues(token, spreadsheetId, 'Sheet1!A1', allValues);
  } catch (err) {
    // Fallback: fetch metadata to see the default tab's actual name
    const metaRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (metaRes.ok) {
      const meta = await metaRes.json();
      const firstTabName = meta.sheets?.[0]?.properties?.title || 'Sheet1';
      await writeSheetValues(token, spreadsheetId, `${firstTabName}!A1`, allValues);
    } else {
      throw err;
    }
  }
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
};

/**
 * Legacy Apps Script Web App sync trigger (retained for backward compatibility)
 */
export const syncToSheets = async (data: any) => {
  const url = (import.meta as any).env.VITE_SHEETS_WEBAPP_URL;
  if (!url) {
    console.warn("VITE_SHEETS_WEBAPP_URL not set. Skipping legacy Google Sheets sync.");
    return;
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    return response;
  } catch (error) {
    console.error("Error syncing to Google Sheets via Web App AppScript:", error);
  }
};
